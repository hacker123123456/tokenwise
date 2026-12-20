import type { Metadata } from "next";
import { ImageResponse } from "next/og";
import { totals, zero } from "@/domain/cost-engine/precision";
import { money } from "@/domain/reports/report";
import { slug, type Published } from "./reports";

export function savingsCard(report: Published) {
  const rows = report.snapshot.rows;
  const priced = rows.flatMap(row => row.costs ? [row.costs] : []);
  const estimate = totals(
    priced.reduce((sum, c) => sum + BigInt(c.baseline), zero),
    priced.reduce((sum, c) => sum + BigInt(c.supported), zero),
  );
  if (!priced.length) return { label: "Pricing unavailable", monthly: "No estimate", annual: "Unavailable", percent: "Unavailable" };
  return {
    label: priced.length === rows.length ? "Estimated monthly savings" : "Monthly estimate · priced workloads only",
    monthly: money(estimate.savings), annual: money(estimate.annualSavings),
    percent: estimate.baseline === zero ? "No baseline" : estimate.percent.toFixed(2) + "%",
  };
}

export function socialMetadata(key: string, report: Published | null, site?: string): Metadata {
  const fallback: Metadata = {
    title: "Shared cost report | TokenWise", description: "Read-only LLM cost estimate.",
    robots: { index: false, follow: false, noarchive: true }, referrer: "no-referrer",
  };
  if (!report || !slug.safeParse(key).success || !site || !URL.canParse(site)) return fallback;
  const base = new URL(site);
  if (base.protocol !== "https:" || base.href !== base.origin + "/") return fallback;
  const url = base.origin + "/share/" + key;
  const card = savingsCard(report);
  const title = card.label + " · " + card.monthly + " | TokenWise";
  const description = "Annual savings " + card.annual + " · Reduction " + card.percent + ". Conditional trials excluded.";
  const images = [{ url: url + "/preview", width: 1200, height: 630, alt: title + ". " + description }];
  return { ...fallback, title, description,
    openGraph: { type: "website", siteName: "TokenWise", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const previewHeaders = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex, noarchive" };

export function renderPreview(report: Published) {
  const { label, monthly, annual, percent } = savingsCard(report);
  const fit = (text: string, size: number, width: number) => Math.min(size, Math.floor(width / text.length));
  return new ImageResponse(
    <div style={{ width:"100%", height:"100%", display:"flex", flexDirection:"column", padding:"56px 72px",
      background:"#0f172a", color:"white", borderTop:"12px solid #2dd4bf" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", fontSize:42 }}>
        <span style={{color:"#5eead4",fontWeight:700}}>TokenWise</span>
        <span style={{fontSize:26,color:"#cbd5e1"}}>LLM cost report · USD</span>
      </div>
      <div style={{marginTop:56,fontSize:34,color:"#cbd5e1"}}>{label}</div>
      <div style={{fontSize:fit(monthly,108,1030),fontWeight:700,height:154,display:"flex",alignItems:"center"}}>{monthly}</div>
      <div style={{display:"flex",borderTop:"2px solid #334155",paddingTop:32}}>
        {[["Annual savings",annual],["Cost reduction",percent]].map(([name,value]) =>
          <div key={name} style={{display:"flex",flexDirection:"column",width:"50%"}}>
            <span style={{fontSize:28,color:"#cbd5e1"}}>{name}</span>
            <span style={{fontSize:fit(value,52,510),color:"#5eead4",fontWeight:700,marginTop:10}}>{value}</span>
          </div>)}
      </div>
    </div>, { width:1200, height:630, headers:previewHeaders });
}
