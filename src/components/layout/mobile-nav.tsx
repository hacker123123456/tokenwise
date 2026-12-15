"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { site } from "@/config/site";
import { Button } from "../ui/button";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <div className="sm:hidden"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
      <Button variant="ghost" size="sm" ref={toggle} aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"} aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </Button>
      <div hidden={!open} id="mobile-menu"
        className="absolute inset-x-0 top-full z-10 border-b border-slate-200 bg-white px-[5%] pb-3 shadow-sm">
        {[...site.nav, site.calculator].map(({ href, label }) => (
          <Link key={href} href={href} onClick={() => setOpen(false)}
            className="block rounded-lg px-2 py-3 font-medium hover:bg-teal-50">
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
