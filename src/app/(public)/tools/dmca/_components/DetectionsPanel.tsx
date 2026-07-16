"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import type { DmcaDetection } from "@/lib/dmca/types";

export function DetectionsPanel({
  detections,
  cseConfigured,
}: {
  detections: DmcaDetection[];
  cseConfigured: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pasteUrls(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/dmca/detections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(data?.error || "Paste failed.");
      return;
    }
    setText("");
    setMessage(`Inserted ${data.inserted}, skipped ${data.skipped}.`);
    router.refresh();
  }

  async function runScan() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/dmca/scan", { method: "POST" });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      if (data?.error === "cse_not_configured") {
        setError("Add GOOGLE_CSE_ID and GOOGLE_CSE_API_KEY to .env.local to enable scans.");
      } else if (data?.error === "no_watch_terms") {
        setError("Add watch terms on the Creator page first.");
      } else {
        setError(data?.error || "Scan failed.");
      }
      return;
    }
    setMessage(
      `Scan done: ${data.queries} queries, ${data.inserted} new, ${data.skipped} skipped.` +
        (data.errors?.length ? ` Errors: ${data.errors.length}` : ""),
    );
    router.refresh();
  }

  async function dismiss(id: string) {
    await fetch("/api/dmca/detections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "dismissed" }),
    });
    router.refresh();
  }

  async function draftNotice(detectionId: string) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/dmca/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ detection_id: detectionId }),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(data?.error || "Could not draft notice.");
      return;
    }
    router.push(`/tools/dmca/notices/${data.notice.id}`);
  }

  return (
    <div className="space-y-8">
      <form className="space-y-3" onSubmit={pasteUrls}>
        <label className="block text-sm font-medium">
          Paste leak URLs (one per line or space-separated)
          <textarea
            className="mt-1 min-h-28 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:border-zinc-800 dark:bg-zinc-950"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="https://..."
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            Add URLs
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={runScan}
            title={
              cseConfigured
                ? "Run Google CSE scan"
                : "Requires GOOGLE_CSE_ID and GOOGLE_CSE_API_KEY"
            }
          >
            Run scan
          </Button>
        </div>
        {!cseConfigured ? (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            CSE keys not set — paste path still works. Add GOOGLE_CSE_* for automated scans.
          </p>
        ) : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      </form>

      <ul className="space-y-3">
        {detections.map((d) => (
          <li
            key={d.id}
            className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs uppercase tracking-wide text-zinc-500">
                  {d.status} · {d.source} · {d.host}
                </div>
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 break-all text-sm font-medium text-zinc-950 underline dark:text-zinc-50"
                >
                  {d.url}
                </a>
                {d.title ? (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {d.title}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                {d.status !== "dismissed" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => draftNotice(d.id)}
                    >
                      Draft notice
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => dismiss(d.id)}
                    >
                      Dismiss
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          </li>
        ))}
        {detections.length === 0 ? (
          <li className="text-sm text-zinc-500">No detections yet.</li>
        ) : null}
      </ul>
    </div>
  );
}
