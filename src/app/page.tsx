import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl backdrop-blur">
        <h1 className="text-3xl font-bold tracking-tight text-white">GLOSSO</h1>
        <p className="text-sm text-slate-400">
          Interactive YouTube language learning platform with Typing Bar, Vocabulary Mastery, and AI Enrichment.
        </p>
        <div className="pt-4">
          <Link
            href="/api/health"
            className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
          >
            Check System Health
          </Link>
        </div>
      </div>
    </main>
  );
}
