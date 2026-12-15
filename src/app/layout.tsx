import { Brand, Header } from "@/components/navigation";
import "./globals.css";

export const metadata = {
  title: "TokenWise | LLM Cost Optimizer by Meterline",
  description: "Explore how model choice, prompt caching and batching can change your monthly LLM costs.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="flex min-h-screen flex-col">
    <a className="sr-only focus:not-sr-only" href="#main">Skip to content</a>
    <Header />
    <main id="main" className="flex-1">{children}</main>
    <footer className="border-t border-slate-200">
      <div className="wrap flex flex-wrap items-center justify-between gap-4 py-8">
        <Brand /><span className="text-sm text-slate-600">A product by Meterline</span>
      </div>
    </footer>
  </body></html>;
}
