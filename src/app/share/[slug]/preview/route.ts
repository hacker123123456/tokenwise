import { readShared } from "@/server/supabase/shared";
import { previewHeaders, renderPreview } from "@/server/supabase/social";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const result = await readShared((await params).slug);
  if (!result.ok || !result.value) {
    return new Response(null, { status: !result.ok && result.error !== "invalid" ? 503 : 404, headers: previewHeaders });
  }
  return renderPreview(result.value);
}
