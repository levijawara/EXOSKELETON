"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { buildMailtoHref } from "@/lib/dmca/noticeTemplate";
import type { DmcaNotice } from "@/lib/dmca/types";

export function NoticeDetailClient({ notice }: { notice: DmcaNotice }) {
  const router = useRouter();
  const [perjury, setPerjury] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function act(action: "confirm" | "sent" | "escalate" | "resolve") {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/dmca/notices/${notice.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        perjury_confirmed: action === "confirm" ? perjury : undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setError(
        data?.error === "perjury_confirmation_required"
          ? "Check the perjury / authorization box first."
          : data?.error || "Action failed.",
      );
      return;
    }
    setMessage(`Status → ${data.notice.status}`);
    router.refresh();
  }

  async function copyBody() {
    await navigator.clipboard.writeText(notice.body);
    setMessage("Notice body copied.");
  }

  const mailto = buildMailtoHref(notice);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-medium dark:bg-zinc-800">
          {notice.status}
        </span>
        {notice.follow_up_at ? (
          <span className="text-zinc-600 dark:text-zinc-400">
            Follow-up: {notice.follow_up_at.slice(0, 10)}
          </span>
        ) : null}
      </div>

      <div>
        <h2 className="text-sm font-semibold">Subject</h2>
        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
          {notice.subject}
        </p>
      </div>

      <div>
        <h2 className="text-sm font-semibold">Body</h2>
        <pre className="mt-2 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs leading-5 dark:border-zinc-800 dark:bg-zinc-900">
          {notice.body}
        </pre>
      </div>

      {notice.status === "draft" ? (
        <label className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-800 dark:bg-amber-950/40">
          <input
            type="checkbox"
            className="mt-1"
            checked={perjury}
            onChange={(e) => setPerjury(e.target.checked)}
          />
          <span>
            I confirm I am authorized to act on behalf of the copyright owner,
            and the information in this notice is accurate under penalty of
            perjury. Send only after reviewing the URL and work description.
          </span>
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={copyBody}>
          Copy body
        </Button>
        {notice.status === "draft" ? (
          <Button
            type="button"
            disabled={busy || !perjury}
            onClick={() => act("confirm")}
          >
            Confirm notice
          </Button>
        ) : null}
        {notice.status === "confirmed" || notice.status === "sent" ? (
          <>
            <a
              href={mailto}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950"
            >
              Open mailto
            </a>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => act("sent")}
            >
              Mark sent (+7 day follow-up)
            </Button>
          </>
        ) : null}
        {notice.status === "sent" || notice.status === "escalated" ? (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => act("escalate")}
            >
              Mark escalated
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => act("resolve")}
            >
              Mark resolved
            </Button>
          </>
        ) : null}
      </div>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Google deindex (phase 2 stub): after sending, also submit the URL via{" "}
        <a
          className="underline"
          href="https://support.google.com/legal/answer/3110420"
          target="_blank"
          rel="noreferrer"
        >
          Google&apos;s DMCA process
        </a>
        .
      </p>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
    </div>
  );
}
