import Link from "next/link";

import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { getPrimaryCreator, listNotices } from "@/lib/dmca/store";

export default async function DmcaNoticesPage() {
  const creator = await getPrimaryCreator();
  const notices = creator ? await listNotices(creator.id) : [];

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca/notices" />
      <Card>
        <CardHeader>
          <CardTitle>Notices</CardTitle>
          <CardDescription>
            Review queue. Confirm under penalty of perjury before sending.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {notices.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/tools/dmca/notices/${n.id}`}
                  className="block rounded-xl border border-zinc-200 p-4 transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  <div className="text-xs uppercase tracking-wide text-zinc-500">
                    {n.status}
                  </div>
                  <div className="mt-1 text-sm font-medium text-zinc-950 dark:text-zinc-50">
                    {n.subject}
                  </div>
                </Link>
              </li>
            ))}
            {notices.length === 0 ? (
              <li className="text-sm text-zinc-500">
                No notices yet. Draft one from a detection.
              </li>
            ) : null}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
