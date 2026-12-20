import { useState } from "react";
import type { Analysis } from "@/domain/cost-engine";
import { createReport, type ValidAnalysis } from "@/domain/reports/report";
import { Dashboard } from "../reports/dashboard";
import { LeadForm, offer } from "./lead";
import { Share } from "../reports/share";
import { ScenarioLab } from "../reports/scenario";

function Generated({ analysis }: { analysis: ValidAnalysis }) {
  const [report] = useState(() => createReport(analysis));
  const action = offer(analysis.lines.every(r => r.priced) ? report.totals?.savings : undefined);
  return <Dashboard report={report}>
    {action === "consultation" && <LeadForm purpose="consultation"/>}
    {action === "alerts" && <LeadForm purpose="alerts" analysis={analysis}/>}
    <LeadForm purpose="report" analysis={analysis}/>
    <Share analysis={analysis}/>
    <ScenarioLab analysis={analysis}/>
    {action !== "consultation" && <LeadForm/>}
  </Dashboard>;
}

export function Results({ analysis }: { analysis: Analysis }) {
  if (!analysis.ok) return <p id="results-heading" tabIndex={-1} role="alert">Workload data is invalid or outdated. Return to the editor and check your selections.</p>;
  return <Generated key={JSON.stringify([analysis.version, analysis.lines.map(r => r.line)])} analysis={analysis}/>;
}
