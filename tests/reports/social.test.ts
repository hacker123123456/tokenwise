import { expect, it, vi } from "vitest";
import { GET } from "@/app/share/[slug]/preview/route";
import { generateMetadata } from "@/app/share/[slug]/page";
import { repository, type Published } from "@/server/supabase/reports";
import { savingsCard, socialMetadata } from "@/server/supabase/social";
import { dollar } from "@/domain/cost-engine/precision";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/server/supabase", () => ({ reportRepository: () => repository({ rpc }) }));

const key = "a".repeat(64);
const site = "https://example.invalid";
const row = { model:"gpt-6.2-sol" as const, requests:2, input:"100", output:"20",
  costs:{ baseline:String(dollar*BigInt(100)), supported:String(dollar*BigInt(75)), trial:"0" } };
const report: Published = { created:"2026-01-01T00:00:00Z", expires:"2099-01-01T00:00:00Z",
  snapshot:{version:1,catalogue:"2026-12-15-v1",rows:[row]} };
const params = Promise.resolve({slug:key});
const image = () => GET(new Request(site+"/share/"+key+"/preview"),{params});

it("generates both social cards from supported amounts only", async () => {
  vi.stubEnv("SITE_URL", site);
  try {
    rpc.mockResolvedValue({ok:true,value:report});
    const meta = await generateMetadata({ params });
    expect(meta.twitter).toMatchObject({card:"summary_large_image",images:[{url:site+"/share/"+key+"/preview"}]});
    expect(meta.openGraph).toMatchObject({url:site+"/share/"+key,images:[{width:1200,height:630}]});
    expect(meta.title).toContain("$25.00");
    expect(meta.description).toContain("$300.00");
    expect(meta.description).toContain("25.00%");
    expect(JSON.stringify(meta)).not.toMatch(/gpt-6|2026-01|2099|\$100/);
    expect(socialMetadata(key,report,"https://other.invalid/path").openGraph).toBeUndefined();
  } finally { vi.unstubAllEnvs(); }
});

it("renders a real no-store PNG with no report identifiers or model names", async () => {
  rpc.mockResolvedValue({ok:true,value:report});
  const response = await image();
  expect(response.headers.get("content-type")).toContain("image/png");
  expect(response.headers.get("cache-control")).toContain("no-store");
  const bytes = Buffer.from(await response.arrayBuffer());
  expect(bytes.subarray(1,4).toString()).toBe("PNG");
  expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([1200,630]);
  expect(bytes.includes(key)).toBe(false);
  expect(bytes.includes(row.model)).toBe(false);
});

it("rejects missing, expired, malformed and contact-bearing records before rendering", async () => {
  for (const value of [null, {...report,expires:"2020-01-02T00:00:00Z",created:"2020-01-01T00:00:00Z"},
    {...report,snapshot:{...report.snapshot,rows:[{...row,email:"private@example.invalid",name:"Secret"}]}},
    {...report,snapshot:{...report.snapshot,rows:[{...row,costs:{...row.costs,supported:"-1"}}]}}]) {
    rpc.mockResolvedValue({ok:true,value});
    expect((await image()).status).toBe(404);
    expect((await generateMetadata({params})).openGraph).toBeUndefined();
  }
  rpc.mockClear();
  expect((await GET(new Request(site),{params:Promise.resolve({slug:"bad"})})).status).toBe(404);
  expect(rpc).not.toHaveBeenCalled();
  rpc.mockResolvedValue({ok:false,error:"network"});
  expect((await image()).status).toBe(503);
});

it("labels partial savings and avoids inventing a percent for unavailable or zero baselines", () => {
  const unpriced = {...row,costs:null};
  const card = (rows: Published["snapshot"]["rows"]) => savingsCard({...report,snapshot:{...report.snapshot,rows}});
  expect(card([row,unpriced]).label).toContain("priced workloads only");
  expect(card([unpriced]).monthly).toBe("No estimate");
  expect(card([{...row,costs:{baseline:"0",supported:"0",trial:null}}]).percent).toBe("No baseline");
});
