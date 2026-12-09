"use client";

import Link from "next/link";
import { ArrowUpRight, MapPin, ThumbsUp } from "lucide-react";
import type { Complaint } from "@/backend/lib/types";
import { StatusBadge } from "./StatusBadge";

interface ComplaintCardProps {
  complaint: Complaint;
}

export function ComplaintCard({ complaint }: ComplaintCardProps) {
  const dateStr = new Date(complaint.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

  return (
    <article className="group flex flex-col sm:flex-row gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
      <Link
        href={`/complaint/${complaint.id}`}
        className="relative h-44 sm:h-28 sm:w-36 shrink-0 overflow-hidden rounded-lg bg-slate-100"
      >
        {complaint.image_url ? (
          <img
            src={complaint.image_url}
            alt={complaint.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            No photo
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-2 min-w-0">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-medium text-slate-800 tabular-nums">
                {complaint.ticket_id}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{complaint.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{dateStr}</span>
            </div>
            <StatusBadge status={complaint.status} severity={complaint.severity} />
          </div>

          <Link href={`/complaint/${complaint.id}`} className="block">
            <h3 className="text-base font-semibold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
              {complaint.title}
            </h3>
          </Link>

          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {complaint.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {complaint.lat.toFixed(4)}, {complaint.lng.toFixed(4)}
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700">
              <ThumbsUp className="h-3.5 w-3.5 text-slate-400" />
              {complaint.upvotes}
            </span>
          </div>

          <Link
            href={`/complaint/${complaint.id}`}
            className="inline-flex items-center gap-1 font-medium text-slate-900 hover:text-blue-700 min-h-[36px]"
          >
            <span>Inspect</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
