import { LocalReports } from "@/components/reports/local";

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LocalReports id={id} key={id}/>;
}
