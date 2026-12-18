import { z } from "zod";
import { reportSchema, type Report } from "./report";

const prefix = "tokenwise:report:v1:";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "length" | "key">;

export function saveReport(report: Report, store?: Store) {
  try {
    const snapshot = reportSchema.parse(report);
    const raw = JSON.stringify(snapshot, (_, v) => typeof v === "bigint" ? { integer: String(v) } : v);
    if (raw.length > 1000000) return false;
    (store ?? window.localStorage).setItem(prefix + snapshot.id, raw);
    return true;
  } catch { return false; }
}

export function readReport(id: string, store?: Store) {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    const raw = (store ?? window.localStorage).getItem(prefix + id);
    if (!raw || raw.length > 1000000) return null;
    const result = reportSchema.safeParse(JSON.parse(raw, (_, v) =>
      v && typeof v.integer === "string" && Object.keys(v).length === 1 && /^\d{1,60}$/.test(v.integer)
        ? BigInt(v.integer) : v));
    return result.success && result.data.id === id ? result.data : null;
  } catch { return null; }
}

export function listReports(store?: Store) {
  try {
    const db = store ?? window.localStorage;
    const reports = [];
    for (let i = 0; i < db.length; i++) {
      const key = db.key(i);
      if (!key?.startsWith(prefix)) continue;
      const report = readReport(key.slice(prefix.length), db);
      if (report) reports.push({ id: report.id, generated: report.generated, label: report.rows[0].name, count: report.rows.length });
    }
    return reports.sort((a,b) => b.generated.localeCompare(a.generated));
  } catch { return []; }
}

export function deleteReport(id: string, store?: Store) {
  try {
    if (!z.uuid().safeParse(id).success) return false;
    (store ?? window.localStorage).removeItem(prefix + id);
    return true;
  } catch { return false; }
}
