import { z } from "zod";
import { draftsSchema, type Draft } from "@/validation/workload";

const version = 1;
export const storageKey = `tokenwise:workloads:v${version}`;
const saved = z.strictObject({ version: z.literal(version), lines: draftsSchema });
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function restore(store?: Store): { lines?: Draft[]; warning?: string } {
  try {
    const raw = (store ?? window.localStorage).getItem(storageKey);
    if (raw === null) return {};
    if (raw.length > 50000) throw new Error();
    return { lines: saved.parse(JSON.parse(raw)).lines };
  } catch {
    return { warning: "Saved data is invalid or unavailable. You can still enter workloads." };
  }
}

export function persist(lines: Draft[] | null, store?: Store) {
  try {
    const target = store ?? window.localStorage;
    if (lines === null) target.removeItem(storageKey);
    else {
      const parsed = saved.safeParse({ version, lines });
      if (!parsed.success) return "Draft not saved. Check labels and use digits with a decimal point for percentages.";
      target.setItem(storageKey, JSON.stringify(parsed.data));
    }
    return "";
  } catch {
    return lines ? "Changes couldn’t be saved. Reloading may restore an older draft."
      : "Browser storage couldn’t be cleared. Check site data before leaving.";
  }
}
