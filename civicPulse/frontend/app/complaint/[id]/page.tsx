"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock, MapPin, ShieldCheck, ThumbsUp, Upload } from "lucide-react";
import type { Complaint } from "@/backend/lib/types";
import { uploadImage } from "@/media/upload";
import { StatusBadge } from "../../../components/StatusBadge";
import { ComplaintQr } from "../../../components/ComplaintQr";
import { getComplaintById, updateStatus, upvoteComplaint } from "../../../lib/api";

const TIMELINE_STEPS: Complaint["status"][] = ["Reported", "In Progress", "Resolved"];

export default function ComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [upvoting, setUpvoting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [isAuthority, setIsAuthority] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [resolutionUrl, setResolutionUrl] = useState("");
  const [uploadingRes, setUploadingRes] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getComplaintById(id)
      .then((c) => {
        if (active) setComplaint(c);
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
  }, [id]);

  const handleUpvote = async () => {
    if (!complaint || upvoting) return;
    setUpvoting(true);
    try {
      const updated = await upvoteComplaint(complaint.id);
      setComplaint(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpvoting(false);
    }
  };

  const handleUnlockAuthority = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === "admin123") {
      setIsAuthority(true);
      setShowAuthModal(false);
      setError(null);
    } else {
      setError("Incorrect authority passcode.");
    }
  };

  const handleResolutionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRes(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      setResolutionUrl(url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploadingRes(false);
    }
  };

  const handleStatusChange = async (nextStatus: Complaint["status"]) => {
    if (!complaint) return;
    if (nextStatus === "Resolved" && !resolutionUrl && !complaint.resolution_image_url) {
      setError("Please upload an after-repair proof photo before marking Resolved.");
      return;
    }
    setUpdatingStatus(true);
    setError(null);
    try {
      const updated = await updateStatus(
        complaint.id,
        nextStatus,
        resolutionUrl || complaint.resolution_image_url || undefined
      );
      setComplaint(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading complaint details...</div>;
  }

  if (!complaint) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <p className="text-sm text-red-700">{error || "Complaint not found."}</p>
        <Link href="/" className="text-xs font-medium text-blue-700 underline">
          Return to Public Map
        </Link>
      </div>
    );
  }

  const currentStepIdx = TIMELINE_STEPS.indexOf(complaint.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 min-h-[36px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Map
        </Link>

        {!isAuthority && (
          <button
            type="button"
            onClick={() => setShowAuthModal((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[36px]"
          >
            <Lock className="h-3.5 w-3.5" />
            Municipal Authority Login
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {showAuthModal && !isAuthority && (
        <form
          onSubmit={handleUnlockAuthority}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter authority passcode"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white min-h-[40px]"
          >
            Unlock Controls
          </button>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {complaint.ticket_id}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{complaint.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                <MapPin className="inline h-3.5 w-3.5 mr-1 text-slate-400" />
                {complaint.lat.toFixed(5)}, {complaint.lng.toFixed(5)}
              </span>
            </div>
            <StatusBadge status={complaint.status} severity={complaint.severity} />
          </div>

          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">{complaint.title}</h1>
          <p className="text-sm leading-relaxed text-slate-700">{complaint.description}</p>
        </div>

        {/* Status Timeline */}
        <div className="border-y border-slate-200 py-5">
          <div className="text-xs font-semibold text-slate-700 mb-3">Resolution Timeline</div>
          <div className="grid grid-cols-3 gap-3">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={step} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full ${
                      reached ? "bg-slate-900" : "bg-slate-200"
                    }`}
                  />
                  <div
                    className={`text-xs font-medium ${
                      reached ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    {step}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Before / After Photos */}
        <div
          className={`grid gap-4 ${
            complaint.resolution_image_url ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
          }`}
        >
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">
              {complaint.resolution_image_url ? "Before (Citizen Report)" : "Reported Issue Photo"}
            </div>
            <img
              src={complaint.image_url}
              alt={complaint.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-80 rounded-xl object-cover border border-slate-200"
            />
          </div>

          {complaint.resolution_image_url && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                After (Resolution Photo)
              </div>
              <img
                src={complaint.resolution_image_url}
                alt="Verified municipal resolution"
                referrerPolicy="no-referrer"
                className="w-full max-h-80 rounded-xl object-cover border border-emerald-200"
              />
            </div>
          )}
        </div>

        <ComplaintQr complaintId={complaint.id} />

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={handleUpvote}
            disabled={upvoting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            <ThumbsUp className="h-4 w-4 text-blue-600" />
            <span>Upvote Issue</span>
            <span className="font-mono tabular-nums text-slate-600">({complaint.upvotes})</span>
          </button>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Updated {new Date(complaint.updated_at).toLocaleString("en-IN")}
          </span>
        </div>

        {/* Authority Controls */}
        {isAuthority && (
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Municipal Authority Controls
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={updatingStatus || complaint.status === "In Progress"}
                onClick={() => handleStatusChange("In Progress")}
                className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 min-h-[40px]"
              >
                Mark In Progress
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[40px]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingRes ? "Uploading..." : resolutionUrl ? "After Photo Ready" : "Upload After Photo"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleResolutionUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={updatingStatus || complaint.status === "Resolved"}
                onClick={() => handleStatusChange("Resolved")}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 min-h-[40px]"
              >
                Mark Resolved + Proof
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
