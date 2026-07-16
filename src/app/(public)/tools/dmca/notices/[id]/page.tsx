import Link from "next/link";
import { notFound } from "next/navigation";

import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import { NoticeDetailClient } from "@/app/(public)/tools/dmca/_components/NoticeDetailClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { getNotice } from "@/lib/dmca/store";

type Props = { params: Promise<{ id: string }> };

export default async function DmcaNoticeDetailPage({ params }: Props) {
  const { id } = await params;
  const notice = await getNotice(id);
  if (!notice) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca/notices" />
      <p className="mb-4 text-sm">
        <Link href="/tools/dmca/notices" className="underline">
          ← All notices
        </Link>
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Notice review</CardTitle>
          <CardDescription>
            Read the draft, confirm authorization, then copy or mailto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NoticeDetailClient notice={notice} />
        </CardContent>
      </Card>
    </div>
  );
}
