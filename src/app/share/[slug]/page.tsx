import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { SharedReport } from "@/components/reports/shared";
import { readShared } from "@/server/supabase/shared";
import { socialMetadata } from "@/server/supabase/social";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await readShared(slug);
  return socialMetadata(slug, result.ok ? result.value : null, process.env.SITE_URL);
}

export default async function Shared({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const result = await readShared((await params).slug);
  if (!result.ok && result.error !== "invalid") {
    return <Container className="py-16"><h1 className="text-2xl font-semibold">Reports temporarily unavailable</h1>
      <p>Please reload in a few minutes.</p></Container>;
  }
  if (!result.ok || !result.value) notFound();
  return <Container className="max-w-4xl py-10"><SharedReport report={result.value}/></Container>;
}
