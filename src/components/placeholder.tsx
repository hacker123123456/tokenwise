import { buttonClasses } from "./ui/button";
import { Container } from "./ui/container";
import { site } from "@/config/site";
import Link from "next/link";

export function Placeholder({ title, children }: { title: string; children: React.ReactNode }) {
  return <Container className="py-28 text-center">
    <p className="eyebrow">Placeholder · Coming soon</p>
    <h1 className="my-5 text-4xl font-semibold tracking-tight">{title}</h1>
    <p className="mx-auto mb-8 max-w-md text-slate-600">{children}</p>
    <Link className={buttonClasses()} href="/">Back to {site.name}</Link>
  </Container>;
}
