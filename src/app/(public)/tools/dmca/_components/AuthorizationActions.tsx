"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";

export function AuthorizationActions({
  signedAt,
}: {
  signedAt: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function markSigned() {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/dmca/creator", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorization_signed_at: new Date().toISOString(),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage("Could not update signed date.");
      return;
    }
    setMessage("Marked as signed.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href="/api/dmca/authorization"
        className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
      >
        Download letter (.md)
      </a>
      <Button
        type="button"
        variant="secondary"
        disabled={busy || !!signedAt}
        onClick={markSigned}
      >
        {signedAt ? "Already marked signed" : busy ? "Saving…" : "Mark as signed today"}
      </Button>
      {message ? <span className="text-sm text-zinc-600">{message}</span> : null}
    </div>
  );
}
