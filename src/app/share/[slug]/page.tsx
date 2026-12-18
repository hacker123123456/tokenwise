import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { SharedReport } from "@/components/reports/shared";
import { reportRepository } from "@/server/supabase";

export const metadata = {
  title: "Shared cost report | TokenWise",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer" as const,
};

export default async function Shared({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const result = await reportRepository().shared((await params).slug);
  if (!result.ok && result.error !== "invalid") {
    return <Container className="py-16"><h1 className="text-2xl font-semibold">Reports temporarily unavailable</h1>
      <p>Please reload in a few minutes.</p></Container>;
  }
  if (!result.ok || !result.value) notFound();
  return <Container className="max-w-4xl py-10"><SharedReport report={result.value}/></Container>;
}
