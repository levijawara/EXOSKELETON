import { DmcaNav } from "@/app/(public)/tools/dmca/_components/DmcaNav";
import { AuthorizationActions } from "@/app/(public)/tools/dmca/_components/AuthorizationActions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { buildAuthorizationLetter } from "@/lib/dmca/authorization";
import { getPrimaryCreator } from "@/lib/dmca/store";

export default async function DmcaAuthorizationPage() {
  const creator = await getPrimaryCreator();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <DmcaNav current="/tools/dmca/authorization" />
      <Card>
        <CardHeader>
          <CardTitle>Authorization letter</CardTitle>
          <CardDescription>
            Get this signed before the first notice. Without it, the perjury
            statement is a problem.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!creator ? (
            <p className="text-sm text-zinc-600">
              Save a creator first on the Creator page.
            </p>
          ) : (
            <>
              <AuthorizationActions
                signedAt={creator.authorization_signed_at}
              />
              <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs leading-5 dark:border-zinc-800 dark:bg-zinc-900">
                {buildAuthorizationLetter(creator)}
              </pre>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
