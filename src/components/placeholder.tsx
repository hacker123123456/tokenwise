import Link from "next/link";

export function Placeholder({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="wrap py-28 text-center">
    <p className="eyebrow">Placeholder · Coming soon</p>
    <h1 className="my-5 text-4xl font-semibold tracking-tight">{title}</h1>
    <p className="mx-auto mb-8 max-w-md text-slate-600">{children}</p>
    <Link className="button bg-teal-700 hover:bg-teal-800" href="/">Back to TokenWise</Link>
  </div>;
}
