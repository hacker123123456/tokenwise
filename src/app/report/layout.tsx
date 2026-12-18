import { Suspense, type ReactNode } from "react";
import { Container } from "@/components/ui/container";

export const metadata = { title: "Local reports | TokenWise", robots: { index: false } };

export default function ReportLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-[70vh] bg-slate-50 py-10"><Container className="max-w-4xl">
    <Suspense fallback={<p role="status">Opening local reports…</p>}>{children}</Suspense>
  </Container></div>;
}
