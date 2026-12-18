import { useRef, useState } from "react";
import { Link2 } from "lucide-react";
import type { ValidAnalysis } from "@/domain/reports/report";
import { Button, buttonClasses } from "../ui/button";

export function Share({ analysis }: { analysis: ValidAnalysis }) {
  const ticket = useRef("");
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");

  async function publish() {
    if (busy.current || url) return;
    busy.current = true;
    setLoading(true);
    setMessage("");
    try {
      ticket.current ||= crypto.randomUUID();
      const workloads = analysis.lines.map(({ line }) => {
        const { id, provider, model, task, quality, requests, input, output, prefix, batch } = line;
        return { id, provider, model, task, quality, requests, input, output, prefix, batch };
      });
      const response = await fetch("/api/reports", {
        method: "POST", headers: { "Content-Type": "application/json" }, redirect: "error",
        body: JSON.stringify({ confirmed: true, key: ticket.current, workloads }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.status === 429) return setMessage("Sharing limit reached. Wait a minute before retrying.");
      if (response.status === 409) return setMessage("This link is no longer available. Recalculate before sharing.");
      if (!response.ok) throw Error();
      const data = await response.json();
      if (typeof data?.slug !== "string" || !/^[a-f0-9]{64}$/.test(data.slug)) throw Error();
      setUrl(location.origin + "/share/" + data.slug);
    } catch {
      setMessage("Could not confirm publication. Retry here with the same request or save locally.");
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage("Link copied."); }
    catch { setMessage("Select and copy the link manually."); }
  }

  return <div className="no-print space-y-3 text-sm">
    {!url && <Button variant="secondary" aria-expanded={open} aria-controls="share-confirm"
      disabled={loading} onClick={() => { setOpen(!open); setMessage(""); }}>
      <Link2 size={16} aria-hidden/>{open ? "Cancel sharing" : "Share report"}
    </Button>}
    <div hidden={!open || !!url} id="share-confirm" className="space-y-3 rounded-xl bg-slate-50 p-4">
      <p id="share-notice"><strong>Anyone with the link can view this report for 30 days.</strong> It includes models, volumes and financial estimates from your original calculation. Workload names and temporary experiments stay private. Clearing your draft won’t remove the link.</p>
      <Button aria-describedby="share-notice" loading={loading} onClick={publish}>
        {loading ? "Publishing…" : message ? "Retry publication" : "Create shareable link"}
      </Button>
    </div>
    {url && <div className="space-y-3 rounded-xl bg-teal-50 p-4">
      <p role="status" className="font-semibold text-teal-900">Report published · Anyone with this link can view it for 30 days.</p>
      <input className="w-full rounded-lg border bg-white p-3" aria-label="Public report link" readOnly value={url} onFocus={e => e.target.select()}/>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copy}>Copy link</Button>
        <a className={buttonClasses({variant:"secondary"})} href={url} target="_blank" rel="noopener noreferrer">Open report</a>
      </div>
    </div>}
    <p role="status">{message}</p>
  </div>;
}
