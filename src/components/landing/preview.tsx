import { Card, CardContent } from "../ui/card";
import { ArrowDownRight, ChartNoAxesColumn } from "lucide-react";

export function Preview() {
  return (
    <Card className="preview">
      <CardContent>
        <figure>
          <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-5">
            <span className="flex items-center gap-2 font-semibold"><ChartNoAxesColumn aria-hidden className="text-teal-700" />Monthly costs</span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">Illustrative example</span>
          </figcaption>
          {[
            ["Current spend", "$2,400", "w-full bg-slate-800"],
            ["Optimized spend", "$1,560", "w-[65%] bg-teal-600"],
          ].map(([label, value, style]) => <div key={label} className="mt-6">
            <div className="mb-2 flex justify-between text-sm text-slate-600">{label}<strong className="text-base text-slate-900">{value}</strong></div>
            <div aria-hidden className="track overflow-hidden rounded-md"><div className={`h-6 rounded-md ${style}`} /></div>
          </div>)}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-teal-50 p-5 text-teal-900">
            <div>Monthly savings<div className="mt-1 text-4xl font-bold tracking-tight">$840</div></div>
            <span className="flex items-center rounded-full bg-teal-100 px-3 py-1 font-semibold"><ArrowDownRight aria-hidden size={19}/>35%</span>
          </div>
        </figure>
      </CardContent>
    </Card>
  );
}
