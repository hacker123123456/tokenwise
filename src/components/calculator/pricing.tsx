import { ExternalLink } from "lucide-react";
import type { Model } from "@/domain/catalogue/types";

export function PricingPanel({ model }: { model: Model }) {
  const { source, pricing } = model;
  return (
    <aside aria-label="Model pricing" className="mt-4 rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Text API · USD per 1M tokens</strong>
        <a className="inline-flex items-center gap-1 underline underline-offset-4"
          href={source.pricingUrl} target="_blank" rel="noopener noreferrer">
          Official pricing <ExternalLink size={14} aria-hidden />
        </a>
      </div>
      <p className="my-2 font-mono text-xs wrap-anywhere">{model.id}</p>
      {source.status !== "verified" ? <p>Pricing unavailable or unverified.</p> : <>
        {pricing.map(({ condition, rates }) => (
          <div key={condition.kind === "schedule" ? condition.period : condition.kind === "input" ? condition.above : "base"} className="mt-2">
            {condition.kind === "input" && <strong>Above {condition.above.toLocaleString("en-US")} input tokens · </strong>}
            {condition.kind === "schedule" && <strong className="capitalize">{condition.period} · </strong>}
            {condition.kind === "standard" && pricing.length > 1 && <strong>Base · </strong>}
            {rates ? <span>Input ${rates.input} · Output ${rates.output}</span> : "Rates unavailable"}
            {condition.kind === "schedule" && condition.period === "off-peak" && <p>{condition.hours}</p>}
          </div>
        ))}
        <p className="mt-2 text-xs">List prices checked {source.checked}. Eligibility and actual usage may vary.</p>
      </>}
      <p className="mt-1">Caching: {pricing[0].cache.status} · Batch: {pricing[0].batch.status}</p>
      {model.note && <p className="mt-2 font-medium">{model.note}</p>}
    </aside>
  );
}
