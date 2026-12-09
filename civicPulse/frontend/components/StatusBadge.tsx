"use client";

import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { Complaint } from "@/backend/lib/types";

interface StatusBadgeProps {
  status: Complaint["status"];
  severity?: Complaint["severity"];
}

export function StatusBadge({ status, severity }: StatusBadgeProps) {
  const map: Record<
    Complaint["status"],
    { icon: typeof AlertCircle; textClass: string; label: string }
  > = {
    Reported: {
      icon: AlertCircle,
      textClass: "text-red-700",
      label: "Reported",
    },
    "In Progress": {
      icon: Clock,
      textClass: "text-amber-700",
      label: "In Progress",
    },
    Resolved: {
      icon: CheckCircle2,
      textClass: "text-emerald-700",
      label: "Resolved",
    },
  };
  const statusConfig = map[status];

  const Icon = statusConfig.icon;

  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium">
      <span className={`inline-flex items-center gap-1 ${statusConfig.textClass}`}>
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{statusConfig.label}</span>
      </span>
      {severity && (
        <>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span
            className={
              severity === "High"
                ? "text-red-700 font-semibold"
                : severity === "Medium"
                ? "text-amber-700"
                : "text-slate-600"
            }
          >
            {severity} severity
          </span>
        </>
      )}
    </span>
  );
}
