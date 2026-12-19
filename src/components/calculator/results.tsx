import { useState } from "react";
import type { Analysis } from "@/domain/cost-engine";
import { createReport, type ValidAnalysis } from "@/domain/reports/report";
import { Dashboard } from "../reports/dashboard";
import { LeadForm } from "./lead";
import { Share } from "../reports/share";
import { ScenarioLab } from "../reports/scenario";

function Generated({ analysis }: { analysis: ValidAnalysis }) {
  const [report] = useState(() => createReport(analysis));
  return <div className="space-y-5"><Dashboard report={report}><Share analysis={analysis}/><ScenarioLab analysis={analysis}/></Dashboard><LeadForm/></div>;
}

export function Results({ analysis }: { analysis: Analysis }) {
  if (!analysis.ok) return <p id="results-heading" tabIndex={-1} role="alert">Workload data is invalid or outdated. Return to the editor and check your selections.</p>;
  return <Generated key={JSON.stringify([analysis.version, analysis.lines.map(r => r.line)])} analysis={analysis}/>;
}
