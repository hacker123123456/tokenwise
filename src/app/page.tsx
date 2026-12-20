import Link from "next/link";
import { ArrowRight, Check, Plus } from "lucide-react";
import { Preview } from "@/components/landing/preview";
import { faq } from "@/config/faq";
import { hero, steps, levers } from "@/config/content";
import { site } from "@/config/site";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function Home() {
  return <>
    <section className="hero">
      <Container className="grid items-center gap-10 py-12 md:py-24 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-3"><span className="h-0.5 w-8 bg-teal-600" />Free LLM cost optimizer</p>
          <h1 className="my-6 text-[clamp(3.2rem,6vw,5.25rem)] leading-[1.02] font-semibold tracking-[-.065em]">{hero.headline[0]} <br/><span className="text-teal-700">{hero.headline[1]}</span></h1>
          <p className="max-w-md text-lg leading-relaxed text-slate-600">{hero.subheadline}</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link href={site.calculator.href} className={buttonClasses({ size: "lg" })}>{hero.cta} <ArrowRight size={19} aria-hidden /></Link>
            <a href={site.nav[0].href} className="inline-flex min-h-11 items-center text-sm font-semibold">{site.nav[0].label} ↓</a>
          </div>
          <p className="mt-3 text-sm text-slate-600">No email or API key needed to calculate.</p>
        </div>
        <Preview />
      </Container>
    </section>
    <section id="steps" className="py-20">
      <Container>
        <p className="eyebrow">Three steps</p>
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
      </Container>
    </section>
    <section id="benefits" className="bg-slate-900 text-white">
      <Container className="grid gap-8 py-16 md:grid-cols-2">
        <div><p className="eyebrow text-teal-300">Benefits</p><h2>What could change<br/>your bill?</h2></div>
        <ul className="space-y-5">
          {levers.map(([name, text]) => (
            <li key={name} className="flex gap-3">
              <Check className="shrink-0 text-teal-300" aria-hidden />
              <span><strong>{name}.</strong> {text}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
    <section aria-labelledby="example-team" className="border-b border-teal-100 bg-teal-50">
      <Container className="grid items-center gap-6 py-10 md:grid-cols-[1fr_2fr]">
        <div>
          <p className="eyebrow">Mock social proof · fictional example</p>
          <h2 id="example-team" className="text-2xl md:text-3xl">Northstar Support</h2>
        </div>
        <p className="leading-relaxed text-slate-700">In this example, a support team uses TokenWise to compare live chat with overnight ticket tagging. The team can test batch pricing on tags while keeping chat responses immediate.</p>
      </Container>
    </section>
    <section id="faq" className="mx-auto max-w-3xl px-6 py-20">
      <p className="eyebrow">FAQ</p><h2 className="mb-8">Frequently asked questions</h2>
      {faq.map(([question, answer]) => <details key={question} className="group border-b border-slate-200">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-5 font-semibold">{question}<Plus aria-hidden className="shrink-0 group-open:rotate-45" size={19}/></summary>
        <p className="pb-5 leading-relaxed text-slate-600">{answer}</p>
      </details>)}
      <div className="mt-10 text-center">
        <Link href={site.calculator.href} className={buttonClasses({ size: "lg" })}>Calculate my savings <ArrowRight size={19} aria-hidden /></Link>
      </div>
    </section>
  </>;
}
