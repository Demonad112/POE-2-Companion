"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/shared/controls";
import { usePersistedState } from "@/hooks/usePersistedState";
import {
  MAX_IMPORT_BYTES,
  buildExport,
  exportFileName,
  parseImport,
  previewImport,
  restoreProgress,
  type ImportMode,
  type ImportPreview,
  type ProgressData,
} from "@/lib/progressTransfer";

// Said on the box and again in the import dialog.
const BACKED_UP = "Campaign, Checklist and Atlas";
const NOT_BACKED_UP = "Saved characters are not in the file.";

function Preview({
  groups, empty, detailsLabel, titles,
}: { groups: ImportPreview["merge"]; empty: string; detailsLabel: string; titles: Record<string, string> }) {
  if (!groups.length) return <p className="text-sm text-ink-dim">{empty}</p>;
  const affectedItems = groups.flatMap(({ group, items }) =>
    items.flatMap(({ ids }) => (ids ?? []).map((id) => ({ id, group }))),
  );
  const nameOf = (key: string, group: string) => {
    const [id, index] = key.split("::");
    const name = id && Object.hasOwn(titles, id) ? titles[id] : id;
    if (index === undefined) return name;
    const part = group === "Campaign" ? "bonus choice" : "sub-step";
    return `${name} (${part} ${Number(index) + 1})`;
  };
  return (
    <div className="text-sm text-ink-dim">
      <dl className="space-y-1">
        {groups.map(({ group, items }) => (
          <div key={group}>
            <dt className="inline font-semibold text-ink">{group} </dt>
            <dd className="inline">{items.map(({ label }) => label).join(" · ")}</dd>
          </div>
        ))}
      </dl>
      {affectedItems.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-3">{detailsLabel}</summary>
          <ul className="list-disc space-y-1 break-words pl-5">
            {affectedItems.map(({ id, group }) => <li key={`${group}:${id}`}>{nameOf(id, group)}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

/**
 * Save progress to a JSON file and load it back, so it survives a cleared browser or
 * moves to another device. Lives on the Checklist, where the progress is ticked off.
 * Nothing is written until a file passes validation and the player picks Merge or Replace.
 */
export function ProgressTransfer({ titles }: { titles: Record<string, string> }) {
  const { state, setState } = usePersistedState();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<{ data: ProgressData; preview: ImportPreview } | null>(null);
  const operation = useRef<AbortController | null>(null);
  const [applying, setApplying] = useState(false);
  const [reviewAgain, setReviewAgain] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(buildExport(state), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName();
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: "ok", text: "Progress saved to a file." });
  };

  const onFile = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({ kind: "error", text: "File is too large to be a progress export." });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ kind: "error", text: "The file could not be opened." });
      return;
    }
    const result = parseImport(text);
    if (!result.ok) {
      setMessage({ kind: "error", text: `Nothing was changed. ${result.error}` });
      return;
    }
    setMessage(null);
    setReviewAgain(false);
    setPending({ data: result.data, preview: previewImport(state, result.data) });
    dialog.current?.showModal();
  };

  const apply = async (mode: ImportMode) => {
    if (!pending || operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    setApplying(true);
    const result = await restoreProgress(setState, pending.data, mode, pending.preview, controller.signal);
    if (controller.signal.aborted) return;
    operation.current = null;
    setApplying(false);
    if (result.status === "review") {
      setPending({ data: pending.data, preview: result.preview });
      setReviewAgain(true);
      return;
    }
    setPending(null);
    dialog.current?.close();
    setMessage(result.status === "saved"
      ? { kind: "ok", text: mode === "merge" ? "Progress merged." : "Progress replaced." }
      : { kind: "error", text: "The browser refused to save the restore. Your saved progress is still in place." });
  };

  const cancel = () => {
    operation.current?.abort();
    operation.current = null;
    setApplying(false);
    setPending(null);
    dialog.current?.close();
  };

  return (
    <section
      id="backup"
      aria-labelledby="backup-title"
      data-surface="data"
      className="card flex flex-wrap items-center justify-between gap-3 p-4"
    >
      <div className="min-w-0">
        <h2 id="backup-title" className="label-field">
          Back up progress
        </h2>
        <p className="mt-1 text-sm text-ink-dim">
          Save your {BACKED_UP} progress to a file, or load one. {NOT_BACKED_UP}
        </p>
        <p role="status" className={`mt-1 text-sm ${message?.kind === "error" ? "text-danger" : "text-ink-dim"}`}>
          {message?.text}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportFile}>Export file</Button>
        <Button onClick={() => input.current?.click()}>Import file</Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Progress file"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>

      <dialog
        ref={dialog}
        className="confirm"
        aria-labelledby="import-title"
        aria-describedby="import-body"
        onCancel={(event) => { event.preventDefault(); cancel(); }}
      >
        <h2 id="import-title" className="text-base">
          Import progress?
        </h2>
        <p id="import-body" className="mt-3 text-sm text-ink-dim">{NOT_BACKED_UP}</p>
        <p role="status" className="mt-2 text-sm text-warn-ink">
          {reviewAgain ? "Your saved progress changed. Review what Replace will clear before continuing." : ""}
        </p>
        {pending && (
          <div className="mt-3 space-y-3">
            <section aria-labelledby="merge-preview">
              <h3 id="merge-preview" className="text-sm font-semibold text-ink">Merge adds or updates</h3>
              <Preview groups={pending.preview.merge} empty="This file adds no progress." detailsLabel="Show incoming items" titles={titles} />
            </section>
            <section aria-labelledby="replace-preview">
              <h3 id="replace-preview" className="text-sm font-semibold text-ink">Replace clears or overwrites</h3>
              <Preview groups={pending.preview.replace} empty="No saved progress will be cleared." detailsLabel="Show affected items" titles={titles} />
            </section>
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {pending?.preview.replace.length ? <Button onClick={exportFile}>Export file</Button> : null}
          <Button onClick={cancel}>Cancel</Button>
          <Button variant="danger" disabled={applying} onClick={() => void apply("replace")}>
            Replace
          </Button>
          <Button variant="primary" disabled={applying} onClick={() => void apply("merge")}>
            Merge
          </Button>
        </div>
      </dialog>
    </section>
  );
}
