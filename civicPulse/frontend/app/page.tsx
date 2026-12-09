"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Complaint } from "@/backend/lib/types";
import { ComplaintCard } from "../components/ComplaintCard";
import { MapView } from "../components/MapView";
import { getComplaints } from "../lib/api";

const CATEGORIES = ["All", "Road", "Sanitation", "Water", "Electricity", "Other"] as const;
const STATUSES = ["All", "Reported", "In Progress", "Resolved"] as const;

export default function HomePage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getComplaints()
      .then((data) => {
        if (active) setComplaints(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = complaints.filter((c) => {
    const matchCat = categoryFilter === "All" || c.category === categoryFilter;
    const matchStatus = statusFilter === "All" || c.status === statusFilter;
    return matchCat && matchStatus;
  });

  const reportedCount = complaints.filter((c) => c.status === "Reported").length;
  const inProgressCount = complaints.filter((c) => c.status === "In Progress").length;
  const resolvedCount = complaints.filter((c) => c.status === "Resolved").length;

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div className="max-w-2xl space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Neighborhood Civic Issue Tracker
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Report local road, sanitation, water, and electricity issues, then track their public
            status updates and resolution photos.
          </p>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-600 font-mono tabular-nums shrink-0">
          <span>{reportedCount} Reported</span>
          <span>{inProgressCount} In Progress</span>
          <span>{resolvedCount} Resolved</span>
        </div>
      </section>

      <aside className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950">
        <strong>Demo project:</strong> The included complaints and images are sample records. New local-mode reports are saved on this computer.
      </aside>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <MapView complaints={filtered} />

      <section id="complaints" className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  categoryFilter === cat
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  statusFilter === st
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl border border-slate-200 bg-white p-4 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">No complaints match your selected filters.</p>
            <Link
              href="/report"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              Report an Issue
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((complaint) => (
              <ComplaintCard key={complaint.id} complaint={complaint} />
            ))}
          </div>
        )}
      </section>

      {/* Mobile sticky thumb-zone CTA */}
      <div className="fixed bottom-4 left-4 right-4 z-30 md:hidden">
        <Link
          href="/report"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white shadow-lg"
        >
          <Plus className="h-4 w-4" />
          Report Civic Issue
        </Link>
      </div>
    </div>
  );
}
