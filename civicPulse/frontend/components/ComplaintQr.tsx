"use client";

import { useEffect, useState } from "react";
import { generateComplaintQr } from "@/media/qr";

export function ComplaintQr({ complaintId }: { complaintId: string }) {
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const url = new URL(`/complaint/${encodeURIComponent(complaintId)}`, window.location.origin).toString();
    generateComplaintQr(url)
      .then((dataUrl) => { if (active) setQr(dataUrl); })
      .catch((reason: Error) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [complaintId]);

  return (
    <section className="flex flex-col items-start gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
      {qr ? <img src={qr} alt="QR code linking to this public complaint" width={112} height={112} className="rounded-lg border border-slate-200 p-1" /> : null}
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-900">Share this complaint</h2>
        <p className="text-xs leading-relaxed text-slate-600">Scan the QR code to open this public complaint page and follow its status.</p>
        {error ? <p role="status" className="text-xs text-red-700">{error}</p> : null}
      </div>
    </section>
  );
}
