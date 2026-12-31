import {
  S3Client,
  PutObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  type PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { copy as blobCopy, del as blobDelete, issueSignedToken, presignUrl, put as blobPut } from "@vercel/blob";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { serviceUnavailable } from "@/lib/response";

// ─── Client ───────────────────────────────────────────────────────────────────
// Compatible AWS S3 et Cloudflare R2 (même API S3).
// STORAGE_ENDPOINT = https://<accountId>.r2.cloudflarestorage.com pour R2

function createS3Client() {
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID ?? "";
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY ?? "";

  if (!accessKeyId || !secretAccessKey) {
    // En développement sans R2, le client est créé mais les appels échoueront.
    // Les routes presign retournent une erreur explicite dans ce cas.
    if (process.env.NODE_ENV === "development") {
      console.warn("[Storage] STORAGE_ACCESS_KEY_ID / STORAGE_SECRET_ACCESS_KEY non définis — upload désactivé.");
    }
  }

  return new S3Client({
    region: process.env.STORAGE_REGION ?? "auto",
    endpoint: process.env.STORAGE_ENDPOINT,   // undefined = AWS S3 standard
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: !!process.env.STORAGE_ENDPOINT, // requis pour R2
  });
}

const s3 = createS3Client();
const BUCKET = process.env.STORAGE_BUCKET ?? "afromix";
const CDN_BASE = process.env.STORAGE_CDN_URL ?? "";

// ─── Storage disponible ? ─────────────────────────────────────────────────────

export function isS3Configured(): boolean {
  return !!(
    process.env.STORAGE_ACCESS_KEY_ID &&
    process.env.STORAGE_SECRET_ACCESS_KEY &&
    process.env.STORAGE_BUCKET
  );
}

/**
 * En ligne (Vercel), le disque est en lecture seule et non persistant : sans R2/S3,
 * aucun fichier ne peut être reçu. Les routes d'envoi renvoient alors ce 503 explicite
 * plutôt qu'une URL locale vouée à l'échec.
 */
export function storageUnavailable(): Response | null {
  if (isRemoteStorageConfigured() || !process.env.VERCEL) return null;
  return serviceUnavailable(
    "Le stockage des fichiers n'est pas encore configuré sur le serveur. Réessayez plus tard."
  );
}

/** Vercel Blob : BLOB_READ_WRITE_TOKEN est posé par Vercel quand le store est relié au projet. */
export function isBlobConfigured(): boolean {
  return !isS3Configured() && !!process.env.BLOB_READ_WRITE_TOKEN;
}

export function isRemoteStorageConfigured(): boolean {
  return isS3Configured() || isBlobConfigured();
}

export function isStorageConfigured(): boolean {
  // Toujours true car en développement local sans S3, les fichiers sont sauvegardés dans public/uploads/
  return true;
}

// ─── Dossiers ─────────────────────────────────────────────────────────────────

export type StorageFolder =
  | "mixes"
  | "tracks"
  | "covers"
  | "avatars"
  | "banners"
  | "events";

// ─── Limites ──────────────────────────────────────────────────────────────────

export const MAX_AUDIO_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;  // 10 MB

// TTL presigned URL : plus long pour audio (upload peut être lent)
export const PRESIGN_TTL_AUDIO = 60 * 60;  // 1 heure
export const PRESIGN_TTL_IMAGE = 60 * 15;  // 15 minutes

// ─── MIME types autorisés ─────────────────────────────────────────────────────

export const ALLOWED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/aiff",
  "audio/x-aiff",
  "audio/flac",
  "audio/ogg",
] as const;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedAudioType = (typeof ALLOWED_AUDIO_TYPES)[number];
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export function isAudioType(ct: string): ct is AllowedAudioType {
  return (ALLOWED_AUDIO_TYPES as readonly string[]).includes(ct);
}

export function isImageType(ct: string): ct is AllowedImageType {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(ct);
}

// Extension canonique à partir du MIME type
export function extFromMime(contentType: string): string {
  const map: Record<string, string> = {
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/aiff": "aiff",
    "audio/x-aiff": "aiff",
    "audio/flac": "flac",
    "audio/ogg": "ogg",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  return map[contentType] ?? "bin";
}

/** Extensions acceptées en stockage : jamais .html/.svg/.js, qui seraient servis tels quels. */
export const SAFE_EXTENSIONS = ["mp3", "wav", "aiff", "flac", "ogg", "jpg", "jpeg", "png", "webp"] as const;

// ─── Génération de clé ────────────────────────────────────────────────────────

/**
 * Génère une clé S3/R2 unique et non-devinable.
 * Format : <folder>/<year>/<month>/<16hexbytes>.<ext>
 * Ex : mixes/2026/09/3f8a1c2d4e5b6a7f.mp3
 */
export function generateKey(
  folder: StorageFolder,
  originalNameOrMime: string,
  useMimeForExt = false
): string {
  const fromName = originalNameOrMime.split(".").pop()?.toLowerCase() ?? "";
  // L'extension vient du type MIME, ou d'une liste fermée : un nom « x.html » donne « .bin »
  const ext = useMimeForExt
    ? extFromMime(originalNameOrMime)
    : (SAFE_EXTENSIONS as readonly string[]).includes(fromName) ? fromName : "bin";
  const id = crypto.randomBytes(16).toString("hex");
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${folder}/${year}/${month}/${id}.${ext}`;
}

/**
 * Adresse publique d'un store Vercel Blob : son identifiant fait partie du jeton
 * (vercel_blob_rw_<storeId>_<secret>). L'URL d'un fichier est ainsi connue avant son envoi.
 */
function blobBaseUrl(): string {
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3];
  if (!storeId) throw new Error("BLOB_READ_WRITE_TOKEN invalide.");
  return `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com`;
}

/** URL publique Vercel Blob d'une clé stockée. */
function blobUrl(key: string): string {
  return `${blobBaseUrl()}/${key}`;
}

/**
 * Retourne l'URL CDN publique pour une clé stockée.
 */
export function cdnUrl(key: string): string {
  if (isS3Configured()) {
    // Sans URL publique, le fichier serait bien sur R2/S3 mais enregistré avec une adresse
    // /uploads/… inexistante : mieux vaut échouer clairement.
    if (!CDN_BASE) throw new Error("STORAGE_CDN_URL manquant : URL publique du bucket requise.");
    return `${CDN_BASE.replace(/\/$/, "")}/${key}`;
  }
  if (isBlobConfigured()) return blobUrl(key);
  return `/uploads/${key}`;
}

// ─── Upload direct (serveur) ──────────────────────────────────────────────────

export interface UploadOptions {
  contentType: string;
  metadata?: Record<string, string>;
  cacheControl?: string;
}

/**
 * Upload un Buffer directement depuis le serveur.
 * Réservé aux petits fichiers (thumbnails, etc.).
 * Pour l'audio, utiliser createPresignedUploadUrl.
 */
export async function uploadObject(
  key: string,
  body: Buffer | Uint8Array,
  options: UploadOptions
): Promise<void> {
  if (isBlobConfigured()) {
    await blobPut(key, Buffer.from(body), { access: "public", contentType: options.contentType, addRandomSuffix: false });
    return;
  }
  if (!isS3Configured()) {
    const cleanKey = path.normalize(key).replace(/^(\.\.[\/\\])+/, "");
    const filePath = path.join(process.cwd(), "public", "uploads", cleanKey);
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, body);
    return;
  }
  const input: PutObjectCommandInput = {
    Bucket: BUCKET,
    Key: key,
    Body: body,
    ContentType: options.contentType,
    CacheControl: options.cacheControl ?? "public, max-age=31536000, immutable",
    Metadata: options.metadata,
  };
  await s3.send(new PutObjectCommand(input));
}

/**
 * URL présignée Vercel Blob : un PUT unique, limité à cette clé, ce type et cette taille.
 * Le navigateur envoie le fichier directement, sans passer par une fonction serverless.
 */
async function createBlobUploadUrl(key: string, contentType: string, ttlSeconds: number, maxBytes: number) {
  const validUntil = Date.now() + ttlSeconds * 1000;
  const signed = await issueSignedToken({
    pathname: key,
    operations: ["put"],
    validUntil,
    allowedContentTypes: [contentType],
    maximumSizeInBytes: maxBytes,
  });
  const { presignedUrl } = await presignUrl(signed, {
    operation: "put",
    access: "public",
    pathname: key,
    validUntil,
    allowedContentTypes: [contentType],
    maximumSizeInBytes: maxBytes,
    addRandomSuffix: false,
    allowOverwrite: false,
    cacheControlMaxAge: 31536000,
  });
  return presignedUrl;
}

// ─── URL presignée ────────────────────────────────────────────────────────────

export interface PresignedUploadResult {
  uploadUrl: string;  // PUT vers cette URL depuis le client
  key: string;        // à renvoyer au serveur après upload pour confirm
  cdnUrl: string;     // URL publique finale (disponible après upload)
  expiresIn: number;  // secondes
  maxBytes: number;   // limite indicative à afficher côté client
}

/**
 * Génère une URL presignée pour upload direct client → R2/S3.
 *
 * Flux :
 *  1. Client POST /api/v1/mixes/[id]/audio  → reçoit { uploadUrl, key }
 *  2. Client PUT <uploadUrl> avec le fichier audio (header Content-Type obligatoire)
 *  3. Client POST /api/v1/mixes/[id]/audio/confirm { key } → persiste audioUrl
 */
export async function createPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn = PRESIGN_TTL_IMAGE
): Promise<PresignedUploadResult> {
  const isAudio = isAudioType(contentType);
  const ttl = isAudio ? PRESIGN_TTL_AUDIO : expiresIn;
  const maxBytes = isAudio ? MAX_AUDIO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;

  if (isBlobConfigured()) {
    const uploadUrl = await createBlobUploadUrl(key, contentType, ttl, maxBytes);
    return { uploadUrl, key, cdnUrl: cdnUrl(key), expiresIn: ttl, maxBytes };
  }

  if (!isS3Configured()) {
    // Mode développement local : upload direct vers l'endpoint local
    const uploadUrl = `/api/v1/upload/local?key=${encodeURIComponent(key)}`;
    return { uploadUrl, key, cdnUrl: cdnUrl(key), expiresIn: ttl, maxBytes };
  }

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: ttl });

  return { uploadUrl, key, cdnUrl: cdnUrl(key), expiresIn: ttl, maxBytes };
}

// ─── Suppression ──────────────────────────────────────────────────────────────

/**
 * Supprime un objet du stockage.
 * Ne lève pas d'erreur si l'objet n'existe pas.
 */
export async function deleteObject(key: string): Promise<void> {
  if (isBlobConfigured()) {
    try {
      await blobDelete(blobUrl(key));
    } catch (err) {
      // Un fichier absent ne lève pas d'erreur : ici, il est peut-être encore en ligne
      console.error("[storage] suppression impossible", err);
    }
    return;
  }
  if (!isS3Configured()) {
    try {
      const cleanKey = path.normalize(key).replace(/^(\.\.[\/\\])+/, "");
      const filePath = path.join(process.cwd(), "public", "uploads", cleanKey);
      await fs.unlink(filePath);
    } catch {
      // Ignore si le fichier n'existe pas
    }
    return;
  }
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
  } catch (err) {
    console.error("[storage] suppression impossible", err);
  }
}

/** Forme exacte des clés de generateKey() : ni « ./ », ni « ?x », qui désigneraient un autre fichier. */
const GENERATED_KEY = /^[a-z]+\/\d{4}\/\d{2}\/[a-f0-9]{32}\.[a-z0-9]+$/;

/** Début des adresses publiques de nos fichiers. */
function publicBase(): string {
  if (isS3Configured()) return CDN_BASE.replace(/\/$/, "");
  return isBlobConfigured() ? blobBaseUrl() : "/uploads";
}

/** Clé d'un fichier hébergé chez nous, ou null pour une image externe (données de démo…). */
function keyFromUrl(url: string): string | null {
  const base = publicBase();
  if (!url.startsWith(`${base}/`)) return null;
  const key = url.slice(base.length + 1);
  return GENERATED_KEY.test(key) ? key : null;
}

/**
 * Situe une adresse. « invalid » : elle mène à notre stockage sous une forme déguisée
 * (« ?x », « /./ », majuscules…), qui échapperait au contrôle et à la suppression.
 */
export function locateStoredFile(url: string): { key: string } | "external" | "invalid" {
  const key = keyFromUrl(url);
  if (key) return { key };
  const localOrigin = "http://afromix.local"; // complète les adresses locales « /uploads/… »
  const base = new URL(`${publicBase()}/`, localOrigin);
  const target = new URL(url, localOrigin);
  return target.hostname === base.hostname && target.pathname.startsWith(base.pathname) ? "invalid" : "external";
}

/** Supprime le fichier derrière une URL enregistrée, s'il nous appartient. Évite de remplir le quota. */
export async function deleteStoredUrl(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const key = keyFromUrl(url);
  if (key) await deleteObject(key);
}

// ─── Changement d'adresse ─────────────────────────────────────────────────────

async function copyObject(from: string, to: string): Promise<void> {
  if (isBlobConfigured()) {
    await blobCopy(blobUrl(from), to, { access: "public", addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    return;
  }
  if (!isS3Configured()) {
    const localPath = (key: string) => path.join(process.cwd(), "public", "uploads", key);
    await fs.mkdir(path.dirname(localPath(to)), { recursive: true });
    await fs.copyFile(localPath(from), localPath(to));
    return;
  }
  await s3.send(new CopyObjectCommand({ Bucket: BUCKET, CopySource: `${BUCKET}/${from}`, Key: to }));
}

/**
 * Copie un fichier hébergé chez nous vers une nouvelle adresse aléatoire.
 * Renvoie null pour une adresse externe. L'original reste en place.
 */
export async function copyToNewAddress(url: string): Promise<{ key: string; url: string } | null> {
  const from = keyFromUrl(url);
  if (!from) return null;
  const to = generateKey(from.split("/")[0] as StorageFolder, from);
  await copyObject(from, to);
  return { key: to, url: cdnUrl(to) };
}

// ─── Lecture du début d'un fichier ────────────────────────────────────────────

/** Lit au plus `maxBytes` octets, puis coupe la réception : un serveur peut ignorer « Range ». */
async function readAtMost(response: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();
  let bytes = Buffer.alloc(0);
  while (bytes.length < maxBytes) {
    const { done, value } = await reader.read();
    if (done) return bytes;
    bytes = Buffer.concat([bytes, value]);
  }
  await reader.cancel();
  return bytes.subarray(0, maxBytes);
}

async function readBlobStart(key: string, maxBytes: number): Promise<Uint8Array | null> {
  const response = await fetch(blobUrl(key), { headers: { Range: `bytes=0-${maxBytes - 1}` }, cache: "no-store" });
  if (response.status === 404) return null;
  if (response.status === 416) return new Uint8Array(); // fichier vide
  if (!response.ok) throw new Error(`Lecture du fichier impossible (${response.status}).`);
  return readAtMost(response, maxBytes);
}

async function readLocalStart(key: string, maxBytes: number): Promise<Uint8Array | null> {
  try {
    const file = await fs.open(path.join(process.cwd(), "public", "uploads", key));
    try {
      const { buffer, bytesRead } = await file.read(Buffer.alloc(maxBytes), 0, maxBytes, 0);
      return buffer.subarray(0, bytesRead);
    } finally {
      await file.close();
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

async function readS3Start(key: string, maxBytes: number): Promise<Uint8Array | null> {
  try {
    const range = `bytes=0-${maxBytes - 1}`;
    const { Body } = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key, Range: range }));
    return Body ? await Body.transformToByteArray() : new Uint8Array();
  } catch (err) {
    const { name } = err as Error;
    if (name === "NoSuchKey") return null;
    if (name === "InvalidRange") return new Uint8Array(); // fichier vide
    throw err;
  }
}

/** Premiers octets d'un fichier stocké, ou null s'il n'existe pas. */
export async function readObjectStart(key: string, maxBytes: number): Promise<Uint8Array | null> {
  if (isBlobConfigured()) return readBlobStart(key, maxBytes);
  return isS3Configured() ? readS3Start(key, maxBytes) : readLocalStart(key, maxBytes);
}
