import { cookies } from "next/headers";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import { UnlockForm } from "@/app/(public)/tools/dmca/_components/UnlockForm";
import {
  DMCA_OPERATOR_COOKIE,
  getOperatorToken,
  timingSafeEqual,
} from "@/lib/dmca/operator";
import { getOverview, isLocalDmcaStore } from "@/lib/dmca/store";

export default async function DmcaOverviewPage() {
  const expected = getOperatorToken();
  const jar = await cookies();
  const cookie = jar.get(DMCA_OPERATOR_COOKIE)?.value;
  const unlocked = !!(expected && cookie && timingSafeEqual(cookie, expected));

  if (!unlocked) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-12">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          DMCA operator
        </h1>
        <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
          <UnlockForm />
        </Suspense>
      </div>
    );
  }

  let overview;
  try {
    overview = await getOverview();
  } catch {
    overview = null;
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca" />
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        DMCA operator
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Personal takedown queue. Human confirm required on every notice.
        {isLocalDmcaStore() ? " Persistence: local .data/dmca.json." : " Persistence: Supabase."}
      </p>

      {!overview?.creator ? (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Set up the creator</CardTitle>
            <CardDescription>
              Add her stage name and your agent details before drafting notices.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a
              href="/tools/dmca/creator"
              className="text-sm font-medium underline"
            >
              Open creator form →
            </a>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Stat
            label="Creator"
            value={overview.creator.stage_name}
            hint={
              overview.authorizationSigned
                ? "Authorization marked signed"
                : "Authorization not signed yet"
            }
          />
          <Stat label="Watch terms" value={String(overview.watchTermCount)} />
          <Stat label="New detections" value={String(overview.detectionsNew)} />
          <Stat
            label="Notices"
            value={`${overview.noticesDraft} draft · ${overview.noticesConfirmed} ready · ${overview.noticesSent} sent`}
          />
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-lg">{value}</CardTitle>
        {hint ? (
          <p className="mt-1 text-xs text-zinc-500">{hint}</p>
        ) : null}
      </CardHeader>
    </Card>
  );
}
