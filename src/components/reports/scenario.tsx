import { useState } from "react";
import { analyze, type PricedLine } from "@/domain/cost-engine";
import { zero } from "@/domain/cost-engine/precision";
import { describe, money, type ValidAnalysis } from "@/domain/reports/report";
import { Button } from "../ui/button";
import { Input, Select } from "../ui/form-controls";

function Experiment({ row }: { row: PricedLine }) {
  const { line } = row;
  const initial = { requests: String(line.requests), prefix: String(line.prefix), batch: String(line.batch) };
  const [fields, setFields] = useState(initial);
  const [model, setModel] = useState<string>(line.model);
  const [hit, setHit] = useState("assumed");
  const [strategy, setStrategy] = useState("best");
  const parsed = analyze([{ ...line, ...Object.fromEntries(Object.entries(fields).map(([k,v]) =>
    [k, (k === "requests" ? /^\d+$/ : /^\d+(?:\.\d{1,6})?$/).test(v) ? Number(v) : undefined])) }]);
  const result = parsed.ok && parsed.lines[0].priced ? parsed.lines[0] : null;
  const plans = result?.scenarios.filter(s => s.model === model) ?? [];
  const selected = strategy === "best" ? plans[0] : plans.find(p => p.applied.join(",") === strategy);
  const sensitivity = selected?.sensitivity;
  const experiment = sensitivity && hit !== "assumed" ? (hit === "cold" ? sensitivity.noHits : sensitivity.maximumHits) : selected?.optimized;
  const trial = selected?.conditional || (sensitivity && hit !== "assumed");
  return <>
    <div className="grid gap-4 sm:grid-cols-3">
      {(["requests", "prefix", "batch"] as const).map((key,i) => <Input key={key} id={"sim-" + key}
        label={["Monthly requests", "Repeated prefix (%)", "Batch eligible (%)"][i]}
        inputMode={i ? "decimal" : "numeric"} maxLength={24} value={fields[key]}
        onChange={e => { setFields({ ...fields, [key]: e.target.value }); setStrategy("best"); setHit("assumed"); }} />)}
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Select id="sim-model" label="Model to explore" value={model} onChange={e => {
        setModel(e.target.value); setStrategy("best"); setHit("assumed");
      }}>
        <option value={line.model}>{line.model} · Current</option>
        {row.alternatives.map(p => <option key={p.model} value={p.model}>{p.model} · Trial</option>)}
      </Select>
      <Select id="sim-plan" label="Strategy" value={strategy} onChange={e => { setStrategy(e.target.value); setHit("assumed"); }}>
        <option value="best">Lowest modeled cost including trials</option>
        {plans.map(p => <option key={p.applied.join(",")} value={p.applied.join(",")}>{describe(p)}</option>)}
      </Select>
      {sensitivity && <Select id="sim-hits" label="Cache sensitivity" value={hit} onChange={e => setHit(e.target.value)}>
        <option value="assumed">As selected</option>
        <option value="cold">Enable cache · no hits</option>
        <option value="warm">Enable cache · theoretical all hits</option>
      </Select>}
    </div>
    <div role="status" className="space-y-2 rounded-xl bg-white p-4">
      {!result || !selected || experiment === undefined ?
        <p>Enter a positive whole request count and percentages from 0 to 100. Check that the selected model is eligible.</p> : <>
          <p className="font-semibold">{trial ? "Conditional comparison" : "Supported comparison"} · {sensitivity && hit !== "assumed" ?
            `${selected.model} · Cache enabled on immediate requests · ${selected.batch.requests.toLocaleString("en-US")} batched` :
            describe(selected)}</p>
          <p>Original supported cost {money(row.recommended.optimized)}/month</p>
          <p>At this volume · Current {money(result.base.cost)} · Supported {money(result.recommended.optimized)}</p>
          <p className="font-semibold">Explored cost {money(experiment)}/month · {result.base.cost - experiment >= zero ?
            money(result.base.cost - experiment) + " saved" : money(experiment - result.base.cost) + " more"}</p>
          <p>{selected.assumptions.filter(a => hit === "assumed" || !a.startsWith("Only immediate")).join(" ")}</p>
          {sensitivity && <p>Cache sensitivity on immediate requests · No hits {money(sensitivity.noHits)}, paired reuse {money(sensitivity.assumed)}, theoretical all hits {money(sensitivity.maximumHits)}. Check expiry and write costs.</p>}
        </>}
    </div>
    <Button variant="secondary" onClick={() => {
      setFields(initial); setModel(line.model); setHit("assumed"); setStrategy("best");
    }}>Reset to original</Button>
  </>;
}

export function ScenarioLab({ analysis }: { analysis: ValidAnalysis }) {
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const rows = analysis.lines.filter(r => r.priced);
  const row = rows.find(r => r.line.id === active) ?? rows[0];
  if (!row) return null;
  return <div className="no-print rounded-xl bg-teal-50 p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="font-semibold text-teal-950">What if usage changes?</h3>
        <p>Temporary comparison only. Reports, exports and drafts stay unchanged.</p></div>
      <Button aria-expanded={open} aria-controls="experiments" onClick={() => setOpen(!open)}>{open ? "Close comparison" : "Explore scenarios"}</Button>
    </div>
    <div id="experiments" hidden={!open}>
      {open && <div className="mt-4 space-y-4">
        <Select id="sim-line" value={row.line.id} label="Workload to compare" onChange={e => setActive(e.target.value)}>
          {rows.map(r => <option key={r.line.id} value={r.line.id}>{analysis.lines.indexOf(r) + 1} · {r.line.name || r.line.model}</option>)}
        </Select>
        <Experiment key={row.line.id} row={row}/>
      </div>}
    </div>
  </div>;
}
