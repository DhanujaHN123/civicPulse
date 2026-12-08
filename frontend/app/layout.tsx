import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicPulse — 30-Second Civic Issue Reporting",
  description:
    "Report potholes, sanitation, water, and streetlight issues with AI categorization, live map tracking, and verified before/after resolution proof.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              CivicPulse
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <Link
                href="/"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Live Map
              </Link>
              <Link
                href="/#complaints"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Complaints
              </Link>
              <Link
                href="/report"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Report Issue
              </Link>
            </nav>

            <Link
              href="/report"
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Report Issue
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10">
          {children}
        </main>
      </body>
    </html>
  );
}
