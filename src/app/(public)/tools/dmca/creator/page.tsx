import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import { CreatorForm } from "@/app/(public)/tools/dmca/_components/CreatorForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { getPrimaryCreator, listWatchTerms } from "@/lib/dmca/store";

export default async function DmcaCreatorPage() {
  const creator = await getPrimaryCreator();
  const terms = creator ? await listWatchTerms(creator.id) : [];

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca/creator" />
      <Card>
        <CardHeader>
          <CardTitle>Creator + agent</CardTitle>
          <CardDescription>
            One creator profile for this personal tool. You are the agent — she
            never needs an account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreatorForm creator={creator} terms={terms} />
        </CardContent>
      </Card>
    </div>
  );
}
