"use client";

import { useActionState, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  uploadCandidateCvAction,
  type CvUploadState,
} from "@/modules/matching/cv-upload-actions";

const initialState: CvUploadState = {};
const MAX_PDF_BYTES = 2 * 1024 * 1024;
const fieldClass = "rounded-lg border border-line bg-surface px-3 py-2 text-sm";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

export default function CvUploadForm({ hasExistingProfile }: { hasExistingProfile: boolean }) {
  const [state, action, pending] = useActionState(uploadCandidateCvAction, initialState);
  const [file, setFile] = useState<File | null>(null);
  const [clientError, setClientError] = useState("");
  const [hideResult, setHideResult] = useState(false);
  const [submittedFile, setSubmittedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function chooseFile(nextFile: File | null) {
    setHideResult(true);
    setClientError("");
    if (!nextFile) {
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (nextFile.size === 0) {
      setFile(null);
      setClientError("Le fichier PDF est vide.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (!nextFile.name.toLocaleLowerCase().endsWith(".pdf") ||
      (nextFile.type && nextFile.type !== "application/pdf")) {
      setFile(null);
      setClientError("Sélectionnez un fichier PDF.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (nextFile.size > MAX_PDF_BYTES) {
      setFile(null);
      setClientError("Le PDF ne doit pas dépasser 2 Mo.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setFile(nextFile);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const droppedFile = event.dataTransfer.files[0] ?? null;
    if (droppedFile && inputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(droppedFile);
      inputRef.current.files = transfer.files;
    }
    chooseFile(droppedFile);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!file) {
      event.preventDefault();
      setClientError("Choisissez un CV PDF avant de lancer l’analyse.");
      return;
    }
    setSubmittedFile(file);
    setHideResult(false);
  }

  const processed = Boolean(state.ok && submittedFile && submittedFile === file);
  const visibleFile = file;
  const statusMessage = hideResult || pending ? "" : state.message;

  return (
    <section
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6"
      aria-busy={pending}
    >
      <div>
        <h2 className="text-xl font-semibold">Importer mon CV PDF</h2>
        <p className="mt-1 text-sm text-muted">
          Importez votre CV, nous remplissons votre profil automatiquement. Vous pourrez tout vérifier et corriger.
          Le PDF reste privé.
        </p>
      </div>

      <form action={action} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div
          onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={handleDrop}
          className={`flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-5 text-center transition ${
            dragging ? "border-brand bg-brand-soft" : "border-line bg-page"
          }`}
        >
          <input
            ref={inputRef}
            id="candidate-cv-file"
            type="file"
            name="cv"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => chooseFile(event.currentTarget.files?.[0] ?? null)}
            aria-describedby="cv-file-help"
          />
          {visibleFile ? (
            <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-between">
              <div className="min-w-0 text-left">
                <p className="max-w-full truncate text-sm font-medium">{visibleFile.name}</p>
                <p className="text-xs text-muted">{formatFileSize(visibleFile.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => chooseFile(null)}
                className={`${fieldClass} min-h-11 text-muted transition hover:text-ink focus-visible:outline`}
              >
                Retirer
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted">Glissez votre CV ici (PDF, 2 Mo maximum)</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className={`${fieldClass} min-h-11 font-medium text-brand transition hover:border-brand`}
              >
                Choisir un fichier
              </button>
            </>
          )}
          <p id="cv-file-help" className="text-xs text-muted">Format PDF uniquement · 2 Mo maximum</p>
        </div>

        {hasExistingProfile && (
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="replaceExisting"
              value="true"
              className="h-4 w-4 accent-brand focus-visible:outline"
            />
            Remplacer les informations déjà saisies
          </label>
        )}

        {clientError && (
          <p role="alert" aria-live="polite" className="text-sm text-red-600">{clientError}</p>
        )}

        {statusMessage && (
          <div
            role={state.ok ? "status" : "alert"}
            aria-live="polite"
            className={`rounded-xl border p-4 text-sm ${
              state.ok ? "border-brand/30 bg-brand-soft text-brand" : "border-red-300 bg-red-50 text-red-700"
            }`}
          >
            <p className="font-medium">{statusMessage}</p>
            {state.ok && state.summary && (
              <>
                <p className="mt-2 font-semibold">Rempli depuis votre CV</p>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  <li><a className="underline underline-offset-2" href="#profil">Métier : {state.summary.profession ? "1" : "0"}</a></li>
                  <li><a className="underline underline-offset-2" href="#profil">Ville : {state.summary.place ? "1" : "0"}</a></li>
                  <li><a className="underline underline-offset-2" href="#profil">Niveau d’études : {state.summary.education ? "1" : "0"}</a></li>
                  <li><a className="underline underline-offset-2" href="#competences">{state.summary.skills} compétence(s)</a></li>
                  <li><a className="underline underline-offset-2" href="#profil">{state.summary.languages} langue(s)</a></li>
                  <li><a className="underline underline-offset-2" href="#experience">{state.summary.experiences} expérience(s)</a></li>
                  <li><a className="underline underline-offset-2" href="#formation">{state.summary.educations} formation(s)</a></li>
                </ul>
              </>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={pending || !file || processed}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-hover focus-visible:outline disabled:cursor-not-allowed disabled:opacity-50 sm:self-start"
        >
          {pending && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
          )}
          {pending ? "Analyse en cours…" : "Analyser mon CV"}
        </button>
      </form>
    </section>
  );
}
