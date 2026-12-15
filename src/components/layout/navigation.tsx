import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { site } from "@/config/site";
import { Container } from "../ui/container";
import { buttonClasses } from "../ui/button";
import { MobileNav } from "./mobile-nav";

function Brand() {
  return <Link href="/" className="flex items-center gap-2 text-[23px] font-bold tracking-[-.05em]">
    <Layers className="text-teal-700" size={30} strokeWidth={2.6} aria-hidden />{site.name}
  </Link>;
}

function SectionLinks() {
  return site.nav.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>);
}

export function Header() {
  return (
    <header className="relative border-b border-slate-200 bg-white">
      <Container>
        <nav aria-label="Main" className="flex items-center justify-between py-5">
          <Brand />
          <div className="hidden gap-8 text-sm font-medium text-slate-700 sm:flex">
            <SectionLinks />
          </div>
          <div className="hidden sm:block">
            <Link className={buttonClasses({ variant: "secondary" })} href={site.calculator.href}>
              {site.calculator.label} <ArrowUpRight size={17} aria-hidden />
            </Link>
          </div>
          <MobileNav />
        </nav>
      </Container>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200">
      <Container className="flex flex-wrap items-center justify-between gap-5 py-8">
        <div>
          <Brand />
          <p className="mt-2 text-sm text-slate-600">
            {site.company} is a fictional company created for the Credex assignment.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm font-medium">
          <SectionLinks />
          <Link href={site.calculator.href}>{site.calculator.label}</Link>
        </nav>
      </Container>
    </footer>
  );
}
