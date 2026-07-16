"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { DmcaCreator, DmcaWatchTerm } from "@/lib/dmca/types";

export function CreatorForm({
  creator,
  terms,
}: {
  creator: DmcaCreator | null;
  terms: DmcaWatchTerm[];
}) {
  const router = useRouter();
  const [stageName, setStageName] = useState(creator?.stage_name ?? "");
  const [legalName, setLegalName] = useState(creator?.legal_name ?? "");
  const [aliases, setAliases] = useState((creator?.aliases ?? []).join(", "));
  const [agentName, setAgentName] = useState(creator?.agent_name ?? "");
  const [agentEmail, setAgentEmail] = useState(creator?.agent_email ?? "");
  const [agentAddress, setAgentAddress] = useState(creator?.agent_address ?? "");
  const [signedAt, setSignedAt] = useState(
    creator?.authorization_signed_at?.slice(0, 10) ?? "",
  );
  const [newTerm, setNewTerm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function saveCreator(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/dmca/creator", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stage_name: stageName,
        legal_name: legalName || null,
        aliases: aliases
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        agent_name: agentName,
        agent_email: agentEmail,
        agent_address: agentAddress,
        authorization_signed_at: signedAt
          ? new Date(signedAt).toISOString()
          : null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Save failed.");
      return;
    }
    setMessage("Creator saved.");
    router.refresh();
  }

  async function addTerm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/dmca/watch-terms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ term: newTerm }),
    });
    if (!res.ok) {
      setError("Could not add watch term (save creator first).");
      return;
    }
    setNewTerm("");
    router.refresh();
  }

  async function removeTerm(id: string) {
    await fetch("/api/dmca/watch-terms", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <form className="space-y-4" onSubmit={saveCreator}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Stage name
            <Input
              className="mt-1"
              value={stageName}
              onChange={(e) => setStageName(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Legal name (optional)
            <Input
              className="mt-1"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
            />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Aliases (comma-separated)
          <Input
            className="mt-1"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            placeholder="misspellings, alt handles"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Your name (agent)
            <Input
              className="mt-1"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Agent email
            <Input
              className="mt-1"
              type="email"
              value={agentEmail}
              onChange={(e) => setAgentEmail(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Agent mailing address
          <Input
            className="mt-1"
            value={agentAddress}
            onChange={(e) => setAgentAddress(e.target.value)}
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Authorization signed date
          <Input
            className="mt-1"
            type="date"
            value={signedAt}
            onChange={(e) => setSignedAt(e.target.value)}
          />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save creator"}
        </Button>
      </form>

      <div>
        <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
          Watch terms
        </h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Stage name, misspellings, and handles used in detection scans.
        </p>
        <form className="mt-3 flex gap-2" onSubmit={addTerm}>
          <Input
            value={newTerm}
            onChange={(e) => setNewTerm(e.target.value)}
            placeholder="Add term"
          />
          <Button type="submit" variant="secondary">
            Add
          </Button>
        </form>
        <ul className="mt-4 space-y-2">
          {terms.map((t) => (
            <li
              key={t.id}
              className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
            >
              <span>{t.term}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeTerm(t.id)}
              >
                Remove
              </Button>
            </li>
          ))}
          {terms.length === 0 ? (
            <li className="text-sm text-zinc-500">No watch terms yet.</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
