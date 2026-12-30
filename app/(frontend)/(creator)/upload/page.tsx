"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/app/(frontend)/components/auth/require-auth";
import { EmptyState } from "@/app/(frontend)/components/ui/empty-state";
import { PageHeader } from "@/app/(frontend)/components/ui/page-header";
import { StepAudio } from "@/app/(frontend)/components/upload/step-audio";
import { StepCover } from "@/app/(frontend)/components/upload/step-cover";
import { StepDetails, type MixDraft } from "@/app/(frontend)/components/upload/step-details";
import { StepPublish } from "@/app/(frontend)/components/upload/step-publish";
import { StepList } from "@/app/(frontend)/components/upload/step-shell";
import { StepTracklist, type TracklistDraftItem } from "@/app/(frontend)/components/upload/step-tracklist";
import { useAudioUpload } from "@/app/(frontend)/components/upload/use-audio-upload";
import { useAuth } from "@/app/(frontend)/providers/auth-provider";
import { useI18n } from "@/app/(frontend)/providers/i18n-provider";

function UploadWizard() {
  const { user } = useAuth();
  const { tr } = useI18n();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<MixDraft | null>(null);
  const [tracklist, setTracklist] = useState<readonly TracklistDraftItem[]>([]);
  const audio = useAudioUpload();
  const contentRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);

  // Au changement d'étape, le clavier et l'écran repartent du début de la nouvelle étape
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    contentRef.current?.focus({ preventScroll: true });
    document.getElementById("contenu")?.scrollTo({ top: 0 });
  }, [step]);

  const back = () => setStep((s) => s - 1);
  const next = () => setStep((s) => s + 1);
  const artistName = user?.artistProfile?.stageName ?? user?.profile?.displayName ?? "DJ";
  const steps = [tr("Présentation", "Details"), "Audio", tr("Pochette", "Artwork"), "Tracklist", tr("Publication", "Publish")];

  return (
    <div className="page">
      <PageHeader title={tr("Publier un mix", "Publish a mix")} />
      <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,44rem)] lg:gap-16">
        <StepList steps={steps} current={step} />
        <div ref={contentRef} key={step} tabIndex={-1} className="min-w-0 animate-fade-in outline-none">
          {step === 0 && <StepDetails draft={draft} onDone={(saved) => { setDraft(saved); next(); }} />}
          {step === 1 && draft && <StepAudio mixId={draft.id} audio={audio} onBack={back} onNext={next} />}
          {step === 2 && draft && <StepCover draft={draft} artistName={artistName} onBack={back} onSkip={next} onNext={next} />}
          {step === 3 && draft && (
            <StepTracklist mixId={draft.id} items={tracklist} onAdd={(item) => setTracklist((prev) => [...prev, item])} onBack={back} onNext={next} />
          )}
          {step === 4 && draft && <StepPublish draft={draft} artistName={artistName} duration={audio.duration} trackCount={tracklist.length} onBack={back} />}
        </div>
      </div>
    </div>
  );
}

export default function UploadPage() {
  const router = useRouter();
  const { user, isArtist } = useAuth();
  const { tr } = useI18n();

  if (user && !isArtist) {
    return (
      <RequireAuth>
        <div className="page">
          <PageHeader title={tr("Publier un mix", "Publish a mix")} />
          <EmptyState
            title={tr("Il vous faut un profil DJ", "You need a DJ profile")}
            description={tr("Votre compte actuel permet d'écouter, pas de publier.", "Your current account lets you listen, not publish.")}
            action={{ label: tr("Voir mon profil", "View my profile"), onClick: () => router.push("/profile") }}
          />
        </div>
      </RequireAuth>
    );
  }
  return <RequireAuth role="ARTIST"><UploadWizard /></RequireAuth>;
}
