import Link from "next/link";
import { ArrowRight, Check, Plus, ListPlus, SlidersHorizontal, ChartSpline } from "lucide-react";
import { Preview } from "@/components/preview";
import { faq } from "@/config/faq";

const steps = [
  { icon: ListPlus, title: "Describe your workload", text: "Start with your model, monthly request volume and average token counts." },
  { icon: SlidersHorizontal, title: "Set your requirements", text: "Flag tasks that need high quality, repeat prompts or can wait for batch processing." },
  { icon: ChartSpline, title: "Compare your options", text: "Review projected costs for each task and decide which changes are worth testing." },
];

export default function Home() {
  return <>
    <section className="hero">
      <div className="wrap grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-3"><span className="h-0.5 w-8 bg-teal-600" />Free LLM cost optimizer</p>
          <h1 className="my-6 text-[clamp(3.2rem,6vw,5.25rem)] leading-[1.02] font-semibold tracking-[-.065em]">Spend smarter<br/><span className="text-teal-700">on AI.</span></h1>
          <p className="max-w-md text-lg leading-relaxed text-slate-600">See where your LLM budget goes and explore ways to cut costs while protecting the quality your tasks need.</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link href="/calculator" className="button bg-teal-700 px-6 py-4 hover:bg-teal-800">Preview calculator <ArrowRight size={19} aria-hidden /></Link>
            <a href="#steps" className="text-sm font-semibold">How it works ↓</a>
          </div>
        </div>
        <Preview />
      </div>
    </section>
    <section id="steps" className="wrap py-20">
      <p className="eyebrow">Calculator preview</p>
      <h2>How it works</h2>
      <div className="mt-10 grid gap-10 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => <article key={title}>
          <div className="flex items-center gap-4 text-teal-700">
            <Icon aria-hidden className="rounded-xl bg-teal-50 p-3" size={48}/>
            <span className="h-px grow bg-slate-200"/><span className="font-mono text-sm">0{index + 1}</span>
          </div>
          <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
          <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
        </article>)}
      </div>
    </section>
    <section id="benefits" className="bg-slate-900 text-white">
      <div className="wrap grid gap-8 py-16 md:grid-cols-2">
        <div><p className="eyebrow text-teal-300">Benefits</p><h2>What could change<br/>your bill?</h2></div>
        <ul className="space-y-5">{[
          "Match simpler tasks to lower-cost models.",
          "Spot repeated instructions that could benefit from caching.",
          "Find jobs that can run in discounted batches.",
        ].map(item => <li key={item} className="flex gap-3"><Check className="shrink-0 text-teal-300" aria-hidden/>{item}</li>)}</ul>
      </div>
    </section>
    <section id="faq" className="mx-auto max-w-3xl px-6 py-20">
      <p className="eyebrow">FAQ</p><h2 className="mb-8">Frequently asked questions</h2>
      {faq.map(([question, answer]) => <details key={question} className="group border-b border-slate-200">
        <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-semibold">{question}<Plus aria-hidden className="shrink-0 group-open:rotate-45" size={19}/></summary>
        <p className="pb-5 leading-relaxed text-slate-600">{answer}</p>
      </details>)}
    </section>
  </>;
}
