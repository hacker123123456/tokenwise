import Link from "next/link";
import { Suspense } from "react";
import { Editor } from "@/components/calculator/editor";
import { Container } from "@/components/ui/container";
import { site } from "@/config/site";

export const metadata = { title: `Workload calculator | ${site.name}` };

export default function Calculator() {
  return (
    <div className="bg-slate-50 py-10 md:py-16">
      <Container>
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="eyebrow">LLM cost calculator</p><Link className="text-sm font-semibold text-teal-800 underline" href="/report">Saved reports</Link></div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">Your workloads</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-700">
            Add one line per use case. Review your usage, then compare monthly costs and potential savings at published API rates.
          </p>
          <p className="mt-3 mb-6 text-sm text-slate-600">Drafts save in this browser only. Reset clears your draft.</p>
          <Suspense fallback={<p role="status">Loading your draft…</p>}><Editor /></Suspense>
        </div>
      </Container>
    </div>
  );
}
