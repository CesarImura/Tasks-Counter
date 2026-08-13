import { Card, LinkButton } from "@/components/ui";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-8">
        <h1 className="text-lg font-semibold tracking-tight">
          That link didn&apos;t work
        </h1>
        <p className="mt-2 text-sm text-muted">
          {message ?? "The link may have expired or already been used."}
        </p>
        <LinkButton href="/login" variant="primary" className="mt-6 w-full">
          Try again
        </LinkButton>
      </Card>
    </main>
  );
}
