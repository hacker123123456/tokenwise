import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SharedReport } from "@/components/reports/shared";
import { publish } from "@/server/supabase/publication";
import { connect } from "@/server/supabase/client";
import { project, repository } from "@/server/supabase/reports";
import { line, second } from "../engine/fixtures";

const origin = "https://example.invalid";
const key = crypto.randomUUID();
const slug = "a".repeat(64);
const workloads = [{ ...line, name: "Private Company", input: 4000, task: "chat", batch: 50, prefix: 80 }];
const body = { workloads, key, confirmed: true };
const published = { snapshot: project(workloads)!, created: "2026-12-18T10:00:00+00:00", expires: "2027-01-17T10:00:00+00:00" };
const request = (data: unknown = body, headers = {}) => new Request(origin + "/api/reports", {
  method: "POST", headers: { origin, "content-type": "application/json", ...headers },
  body: typeof data === "string" ? data : JSON.stringify(data),
});

it("recalculates costs and sends only the allowlisted projection to the publication RPC", async () => {
  const rpc = vi.fn().mockResolvedValue({ ok: true, value: { slug } });
  const response = await publish(request(), repository({ rpc }), {});
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ slug });
  expect(rpc).toHaveBeenCalledWith("tw_publish_report", { payload: published.snapshot, request_key: key, client_hash: "0".repeat(64) });
  const payload = rpc.mock.calls[0][1].payload;
  expect(JSON.stringify(payload)).not.toContain("Private Company");
  expect(payload.rows[0].costs).toEqual({ baseline: "13000000000000000", supported: "9750000000000000", trial: "8630000000000000" });
});

it("requires confirmation, valid original workloads and no extra client amounts or existing IDs", async () => {
  const rpc = vi.fn();
  for (const data of [{ ...body, confirmed: false }, { ...body, id: line.id }, { ...body, slug },
    { ...body, totals: { baseline: 0 } }, { ...body, workloads: [{ ...line, costs: {} }] },
    { ...body, workloads: [{ ...line, requests: -1 }] }, { ...body, workloads: [] }, "{"]) {
    expect((await publish(request(data), repository({ rpc }), {})).status).toBe(400);
  }
  expect(rpc).not.toHaveBeenCalled();
});

it("enforces same-origin JSON and actual streamed byte size", async () => {
  const db = repository({ rpc: vi.fn() });
  expect((await publish(request(body, { origin: "https://other.invalid" }), db, {})).status).toBe(403);
  expect((await publish(request(body, { "content-type": "text/plain" }), db, {})).status).toBe(415);
  expect((await publish(request("Ä".repeat(9000)), db, {})).status).toBe(413);
});

it("matches the browser authority even when Next normalizes a loopback URL", async () => {
  const db = repository({ rpc: vi.fn().mockResolvedValue({ ok: true, value: { slug } }) });
  const req = (origin: string) => new Request("http://localhost:3000/api/reports", {
    method: "POST", body: JSON.stringify(body), headers: { origin, host: "127.0.0.1:3000", "content-type": "application/json" },
  });
  expect((await publish(req("http://127.0.0.1:3000"), db, {})).status).toBe(200);
  expect((await publish(req("http://localhost:3000"), db, {})).status).toBe(403);
});

it("fails closed with missing proxy settings and sends only a keyed digest when configured", async () => {
  const rpc = vi.fn().mockResolvedValue({ ok: true, value: "rate" });
  const db = repository({ rpc });
  const env = { SHARE_TRUST_PROXY: "true", SHARE_HMAC_SECRET: "test".repeat(10) };
  expect((await publish(request(), db, env)).status).toBe(503);
  const res = await publish(request(body, { "x-real-ip": "192.0.2.11" }), db, env);
  expect(res.status).toBe(429);
  expect(res.headers.get("retry-after")).toBe("60");
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[0][1].client_hash).toMatch(/^[0-9a-f]{64}$/);
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("192.0.2.11");
});

it("reports replay conflicts and refuses malformed publication receipts", async () => {
  const rpc = vi.fn().mockResolvedValueOnce({ ok: true, value: "conflict" })
    .mockResolvedValueOnce({ ok: true, value: { slug, id: line.id } })
    .mockResolvedValueOnce({ ok: true, value: { slug: "bad" } });
  for (const status of [409,503,503]) expect((await publish(request(), repository({ rpc }), {})).status).toBe(status);
});

it("hides configuration and database failures", async () => {
  for (const db of [repository(connect({})), repository({ rpc: vi.fn().mockRejectedValue(Error("internal error")) })]) {
    const response = await publish(request(), db, {});
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({});
  }
});

it("rejects invalid slugs before lookup and accepts only active public envelopes", async () => {
  const rpc = vi.fn().mockResolvedValueOnce({ ok: true, value: null })
    .mockResolvedValueOnce({ ok: true, value: published })
    .mockResolvedValueOnce({ ok: true, value: { ...published, email: "private" } })
    .mockResolvedValueOnce({ ok: true, value: { ...published, snapshot: { ...published.snapshot, id: line.id } } });
  const db = repository({ rpc });
  for (const k of ["", "a".repeat(63), "G".repeat(64), "../reports"]) expect((await db.shared(k)).ok).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
  expect(await db.shared(slug)).toEqual({ ok: true, value: null });
  expect(await db.shared(slug)).toEqual({ ok: true, value: published });
  expect(rpc).toHaveBeenCalledWith("tw_shared_report", { public_slug: slug });
  expect((await db.shared(slug)).ok).toBe(false);
  expect((await db.shared(slug)).ok).toBe(false);
});

it("renders the stored public financial summary with no private names or controls", () => {
  const html = renderToStaticMarkup(<SharedReport report={published}/>);
  for (const text of ["$1,300.00","$975.00","$325.00","$437.00","$112.00","$3,900.00","25.00%",
    "Workload 1", "2026-12-18 10:00 UTC",published.snapshot.catalogue]) expect(html).toContain(text);
  for (const text of ["Private Company",line.id,"<button","Save local report"]) expect(html).not.toContain(text);
});

it("distinguishes incomplete coverage from fully priced reports", () => {
  const unknown = { ...line, id: second, model: "llama-3.1-8b-instant", provider: "groq" };
  const html = renderToStaticMarkup(<SharedReport report={{ ...published, snapshot: project([...workloads, unknown])! }}/>);
  expect(html).toContain("Partial estimate");
  expect(html).toContain("Pricing unavailable");
  expect(html).toContain("Excluded 1 of 2");
});
