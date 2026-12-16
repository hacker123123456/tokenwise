import { it, expect } from "vitest";
import { persist, restore, storageKey } from "@/components/calculator/storage";
import { newLine } from "@/validation/workload";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  };
}

it("restores multiple edited drafts, including temporarily empty fields", () => {
  const store = memory();
  const drafts = [newLine(), { ...newLine(true), input: "" }];
  expect(persist(drafts, store)).toBe("");
  expect(restore(store).lines).toEqual(drafts);
});

it("leaves malformed, mismatched and old saves untouched on read", () => {
  const store = memory();
  const line = newLine(true);
  for (const raw of ["{", "null", JSON.stringify({ version: 0, lines: [line] }),
    JSON.stringify({ version: 1, lines: [line, line] }),
    JSON.stringify({ version: 1, lines: [{ ...line, provider: "google" }] }),
    JSON.stringify({ version: 1, lines: [{ ...line, secret: true }] })]) {
    store.setItem(storageKey, raw);
    expect(restore(store).warning).toBeTruthy();
    expect(store.getItem(storageKey)).toBe(raw);
  }
});

it("clears only the current draft on reset", () => {
  const store = memory();
  store.setItem("other", "keep");
  persist([newLine()], store);
  persist(null, store);
  expect(store.getItem(storageKey)).toBeNull();
  expect(store.getItem("other")).toBe("keep");
});

it("reports blocked storage without throwing on read, write or reset", () => {
  const blocked = () => { throw new Error("denied"); };
  const store = { getItem: blocked, setItem: blocked, removeItem: blocked };
  expect(restore(store).warning).toBeTruthy();
  expect(persist([newLine()], store)).toBeTruthy();
  expect(persist(null, store)).toBeTruthy();
});

it("refuses contact details in saved labels", () => {
  const store = memory();
  expect(persist([{ ...newLine(), name: "test@example.invalid" }], store)).toBeTruthy();
  expect(store.getItem(storageKey)).toBeNull();
});

it("keeps the empty state across reloads after deleting the last entry", () => {
  const store = memory();
  persist([newLine(true)], store);
  expect(persist([], store)).toBe("");
  expect(restore(store)).toEqual({ lines: [] });
});

it("distinguishes blocked reads from an incompatible or oversized save", () => {
  const store = memory();
  for (const raw of ["x".repeat(50001), JSON.stringify({ version: 2, lines: [] })]) {
    store.setItem(storageKey, raw);
    expect(restore(store).warning).toContain("incompatible");
    expect(store.getItem(storageKey)).toBe(raw);
  }
  expect(restore({ ...store, getItem() { throw new Error("blocked"); } }).warning).toContain("unavailable");
});

it("preserves the previous draft when a save exceeds the browser quota", () => {
  const store = memory();
  const previous = [newLine(true)];
  persist(previous, store);
  const full = { ...store, setItem() { throw new Error("quota"); } };
  expect(persist([newLine()], full)).toContain("older draft");
  expect(restore(full).lines).toEqual(previous);
});
