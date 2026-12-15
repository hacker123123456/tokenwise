import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";

export function Brand() {
  return <Link href="/" className="flex items-center gap-2 text-[23px] font-bold tracking-[-.05em]">
    <Layers className="text-teal-700" size={30} strokeWidth={2.6} aria-hidden />TokenWise
  </Link>;
}

export function Header() {
  return <header className="border-b border-slate-200 bg-white">
    <nav aria-label="Main" className="wrap flex flex-wrap items-center justify-between gap-y-4 py-5">
      <Brand />
      <div className="order-last flex w-full justify-between gap-8 text-sm font-medium text-slate-700 sm:order-none sm:w-auto">
        <Link href="/#steps">How it works</Link>
        <Link href="/#benefits">Benefits</Link>
        <Link href="/#faq">FAQ</Link>
      </div>
      <Link className="button bg-slate-900 hover:bg-slate-700" href="/calculator">Calculator <ArrowUpRight size={17} aria-hidden /></Link>
    </nav>
  </header>;
}
