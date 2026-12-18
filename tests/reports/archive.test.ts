import { expect, it } from "vitest";
import { analyze } from "@/domain/cost-engine";
import { createReport, reportSchema } from "@/domain/reports/report";
import { cell, csv } from "@/domain/reports/csv";
import { deleteReport, listReports, readReport, saveReport } from "@/domain/reports/archive";
import { line, second } from "../engine/fixtures";

function fixture() {
  const result = analyze([{ ...line, task: "chat", input: 4000, batch: 50, prefix: 80, name: '=1,"test"\nline' },
    { ...line, id: second, provider: "groq", model: "llama-3.1-8b-instant", name: "Unknown" }]);
  if (!result.ok) throw Error();
  return createReport(result);
}

function memory() {
  const data = new Map<string,string>();
  return {
    data, get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, value: string) => { data.set(k, value); },
    removeItem: (k: string) => { data.delete(k); },
  };
}

it("round trips exact bigint costs, source dates, original names and ledgers independently of later edits", () => {
  const db = memory(), report = fixture(), copy = structuredClone(report);
  expect(saveReport(report, db)).toBe(true);
  report.rows[0].name = "edited";
  expect(readReport(report.id, db)).toEqual(copy);
  expect(listReports(db)[0].count).toBe(2);
});

it("creates unique report IDs and deletes one snapshot without affecting the other or the draft", () => {
  const db = memory(), a = fixture(), b = fixture();
  db.setItem("tokenwise:workloads:v1", "private draft");
  expect(a.id).not.toBe(b.id);
  saveReport(a, db);
  saveReport(b, db);
  expect(deleteReport(a.id, db)).toBe(true);
  expect(readReport(a.id, db)).toBeNull();
  expect(readReport(b.id, db)).toEqual(b);
  expect(db.getItem("tokenwise:workloads:v1")).toBe("private draft");
});

it("rejects malformed JSON, old versions and ID mismatches", () => {
  const report = fixture(), db = memory();
  saveReport(report,db);
  const key = db.key(0)!;
  const raw = db.getItem(key)!;
  for (const changed of ["{", raw.replace('"version":1','"version":0'), raw.replace(report.id, crypto.randomUUID())]) {
    db.setItem(key, changed);
    expect(readReport(report.id,db)).toBeNull();
    expect(listReports(db)).toEqual([]);
  }
});

it("rejects tampered totals, unsupported URLs and empty archives", () => {
  const report = fixture();
  expect(reportSchema.safeParse({ ...report, rows: [] }).success).toBe(false);
  expect(reportSchema.safeParse({ ...report, extra: BigInt(0) }).success).toBe(false);
  report.rows[0].source!.url = "javascript:alert(1)";
  expect(saveReport(report, memory())).toBe(false);
});

it("handles disabled storage and quota failures", () => {
  const fail = () => { throw Error("denied"); };
  const db = { ...memory(), setItem: fail, getItem: fail, removeItem: fail };
  const report = fixture();
  expect(readReport(report.id,db)).toBeNull();
  expect(saveReport(report,db)).toBe(false);
  expect(deleteReport(report.id,db)).toBe(false);
});

it("escapes multiline CSV labels and separates supported savings and trials", () => {
  const output = csv(fixture());
  expect(output).toContain('"\'=1,""test""\nline"');
  expect(output).toContain('"1300","975","325","3900","25","15600","11700"');
  expect(output).toContain('"863","437","112"');
  const missing = output.split("\r\n").find(row => row.startsWith('"Unknown"'))!;
  expect(missing.split(",").slice(11,23)).toEqual(Array(12).fill('""'));
});

it("neutralizes spreadsheet formula characters even behind invisible whitespace", () => {
  for (const input of ["=2+2", "+cmd", "-2", "@SUM(1)", "  =2", "\tcmd", "\rX", "\u200b=3", "＝10"]) {
    expect(cell(input).startsWith('"\'')).toBe(true);
  }
  expect(cell('A, "B"')).toBe('"A, ""B"""');
});
