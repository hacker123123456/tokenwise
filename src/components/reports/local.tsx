"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { deleteReport, listReports, readReport } from "@/domain/reports/archive";
import { Dashboard } from "./dashboard";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/confirm-dialog";

export function LocalReports({ id }: { id?: string }) {
  use(browser());
  const [reports, setReports] = useState(() => id ? [] : listReports());
  const [report] = useState(() => id ? readReport(id) : null);
  const [remove, setRemove] = useState("");
  const [error, setError] = useState(false);
  return <>
    <nav aria-label="Report navigation" className="no-print mb-6 flex flex-wrap gap-4 font-semibold text-teal-800">
      <Link href="/calculator">← Calculator</Link>
      {id && <Link href="/report">All saved reports</Link>}
    </nav>
    {id ? report ? <Dashboard report={report} archived/> : <>
      <h1 className="text-3xl font-semibold">Report unavailable</h1>
      <p className="mt-4">This report is missing, damaged, incompatible or blocked by browser settings. Open it in the browser where it was saved.</p>
    </> : <>
      <h1 className="text-3xl font-semibold">Saved reports</h1>
      <p className="my-4">Only this browser can open these reports. Resetting workloads leaves saved reports intact.</p>
      {!reports.length && <p>No readable reports here. Calculate savings and choose Save local report. Check browser storage if a report is missing.</p>}
      {reports.map(r => <div key={r.id} className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <Link className="min-w-0 font-semibold wrap-anywhere text-teal-800 underline" href={`/report/${r.id}`}>
          {r.label} · {r.count} {r.count === 1 ? "workload" : "workloads"} · {r.generated.slice(0,16).replace("T"," ")} UTC · {r.id.slice(0,8)}
        </Link>
        <Button variant="ghost" aria-label={`Delete report ${r.id.slice(0,8)}`} onClick={() => setRemove(r.id)}>Delete</Button>
      </div>)}
      {remove && <ConfirmDialog dismiss={() => setRemove("")} action={{
        title: "Delete local report?", description: "This removes the saved snapshot from this browser. Your workload draft stays intact.",
        confirmLabel: "Delete report", confirm: () => {
          setError(!deleteReport(remove));
          setReports(listReports());
        },
      }}/>}
      {error && <p role="alert">Could not delete the report. Check browser settings.</p>}
    </>}
  </>;
}
