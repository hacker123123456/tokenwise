import { Footer, Header } from "@/components/layout/navigation";
import { site } from "@/config/site";
import "./globals.css";

export const metadata = {
  title: `${site.name} | LLM Cost Optimizer by ${site.company}`,
  description: site.description,
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="flex min-h-screen flex-col">
    <a className="sr-only focus:not-sr-only" href="#main">Skip to content</a>
    <Header />
    <main id="main" tabIndex={-1} className="flex-1">{children}</main>
    <Footer />
  </body></html>;
}
