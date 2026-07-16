import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import { DetectionsPanel } from "@/app/(public)/tools/dmca/_components/DetectionsPanel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { cseConfigured } from "@/lib/dmca/scan";
import { getPrimaryCreator, listDetections } from "@/lib/dmca/store";

export default async function DmcaDetectionsPage() {
  const creator = await getPrimaryCreator();
  const detections = creator ? await listDetections(creator.id) : [];

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca/detections" />
      <Card>
        <CardHeader>
          <CardTitle>Detections</CardTitle>
          <CardDescription>
            Paste known leak URLs or run a CSE scan against the site allowlist.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!creator ? (
            <p className="text-sm text-zinc-600">
              Save a creator first on the Creator page.
            </p>
          ) : (
            <DetectionsPanel
              detections={detections}
              cseConfigured={cseConfigured()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
