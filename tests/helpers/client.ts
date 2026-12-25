import { AsyncLocalStorage } from "async_hooks";
import { NextRequest } from "next/server";

const BASE_URL = "http://localhost:3000";

interface CookieJar {
  get: (name: string) => { name: string; value: string } | undefined;
  has: (name: string) => boolean;
  set: (name: string, value: string) => void;
  delete: (name: string) => void;
}

interface RequestContext {
  jar: CookieJar;
  headers: Headers;
}

const context = new AsyncLocalStorage<RequestContext>();

function requireContext(): RequestContext {
  const current = context.getStore();
  if (!current) throw new Error("Route appelée hors d'un client de test.");
  return current;
}

export const currentCookies = (): CookieJar => requireContext().jar;
export const currentHeaders = (): Headers => requireContext().headers;

function createJar(): CookieJar {
  const values = new Map<string, string>();
  return {
    get: (name) => (values.has(name) ? { name, value: values.get(name)! } : undefined),
    has: (name) => values.has(name),
    set: (name, value) => void values.set(name, value),
    delete: (name) => void values.delete(name),
  };
}

export interface CallOptions<P> {
  body?: unknown;
  params?: P;
  query?: Record<string, string>;
  headers?: Record<string, string>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- le contenu dépend de chaque route
export type ApiResult = { status: number; data: any; error?: string; details?: any };

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- accepte les gestionnaires avec ou sans paramètres
type RouteHandler = (request: any, context: any) => Promise<Response>;

let nextIp = 1;

/** Un navigateur : ses cookies et son adresse IP (les limites de fréquence en dépendent). */
export class TestClient {
  readonly jar = createJar();
  private readonly ip = `10.0.${nextIp >> 8}.${nextIp++ & 255}`;

  async call<P>(handler: RouteHandler, options: CallOptions<P> = {}): Promise<ApiResult> {
    const { body, params, query, headers: extra } = options;
    const headers = new Headers({ "x-forwarded-for": this.ip, ...extra });
    const isRaw = body instanceof Uint8Array;
    if (body !== undefined && !isRaw) headers.set("content-type", "application/json");
    const url = `${BASE_URL}/?${new URLSearchParams(query)}`;
    // La méthode ne sert pas au gestionnaire, déjà choisi ; POST autorise un corps
    const request = new NextRequest(url, {
      method: "POST",
      headers,
      body: isRaw ? (body as BodyInit) : body === undefined ? undefined : JSON.stringify(body),
    });

    const response = await context.run({ jar: this.jar, headers }, () =>
      handler(request, { params: Promise.resolve(params ?? {}) })
    );
    const text = await response.text();
    const json = text ? JSON.parse(text) : {};
    return { status: response.status, data: json.data, error: json.error, details: json.details };
  }
}
