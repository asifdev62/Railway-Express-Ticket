import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Navbar } from "@/components/navbar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-rail-cream text-rail-ink antialiased">
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-rail-blue px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60]"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Hero />
      </main>
      <Footer />
    </div>
  );
}
