"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, LocateFixed, Sparkles } from "lucide-react";
import { uploadImage } from "@/media/upload";
import { categorizeText, createComplaint } from "../lib/api";

export function ReportForm() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Road");
  const [severity, setSeverity] = useState("Medium");
  const [aiPreviewing, setAiPreviewing] = useState(false);

  const [lat, setLat] = useState<number>(12.9716);
  const [lng, setLng] = useState<number>(77.5946);
  const [locating, setLocating] = useState(false);

  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounced live AI category + severity preview via M2 -> M3
  useEffect(() => {
    const trimmed = description.trim();
    if (trimmed.length < 10) return;

    const timer = setTimeout(async () => {
      setAiPreviewing(true);
      try {
        const res = await categorizeText(trimmed);
        setCategory(res.category);
        setSeverity(res.severity);
      } catch {
        // Silent fallback keeps user flow uninterrupted
      } finally {
        setAiPreviewing(false);
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [description]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const uploadedUrl = await uploadImage(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setError((err as Error).message || "Failed to upload photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleAutoLocate = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setLocating(false);
      },
      () => {
        setError("Location permission denied. Using city center coordinates.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError("Please describe the civic issue.");
      return;
    }
    if (!imageUrl) {
      setError("Please attach a photo of the issue.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const derivedTitle =
        title.trim() || description.trim().split(/[.!?]/)[0].slice(0, 72);
      const created = await createComplaint({
        title: derivedTitle,
        description: description.trim(),
        category,
        severity,
        lat,
        lng,
        image_url: imageUrl,
      });
      router.push(`/complaint/${created.id}`);
    } catch (err) {
      setError((err as Error).message || "Could not submit complaint.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Step 1: Photo capture / upload */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-900">
          1. Attach Issue Photo
        </label>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:bg-slate-100 min-h-[140px]">
          {uploading ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Compressing &amp; uploading photo...</span>
            </div>
          ) : imageUrl ? (
            <div className="space-y-2 w-full">
              <img
                src={imageUrl}
                alt="Uploaded civic issue preview"
                referrerPolicy="no-referrer"
                className="mx-auto max-h-56 rounded-lg object-cover"
              />
              <span className="block text-xs font-medium text-blue-700">
                Tap to replace photo
              </span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Camera className="mx-auto h-7 w-7 text-slate-500" />
              <div className="text-sm font-medium text-slate-800">
                Take a photo or choose from gallery
              </div>
              <div className="text-xs text-slate-500">
                Resized to 800 px max; compression targets about 200 KB
              </div>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Step 2: Location */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <label className="block text-sm font-semibold text-slate-900">
            2. Pin Location
          </label>
          <button
            type="button"
            onClick={handleAutoLocate}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 min-h-[40px]"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-blue-600" />
            )}
            {locating ? "Detecting GPS..." : "Use My Current Location"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={lat}
              onChange={(e) => setLat(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tabular-nums text-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Step 3: Description + Live AI Category Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="issue-desc" className="block text-sm font-semibold text-slate-900">
            3. Describe What&apos;s Wrong
          </label>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            {aiPreviewing ? (
              <span>Classifying...</span>
            ) : (
              <span>
                AI preview: <strong className="text-slate-900">{category}</strong> ·{" "}
                <strong className="text-slate-900">{severity}</strong> severity
              </span>
            )}
          </span>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Short headline (optional — auto-generated from description if blank)"
          className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        />

        <textarea
          id="issue-desc"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Example: Large water-filled pothole near Government High School gate causing two-wheeler skids."
          className="w-full rounded-lg border border-slate-200 p-3.5 text-sm text-slate-900 leading-relaxed focus:border-blue-600 focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Category (AI-detected)</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
            >
              {["Road", "Sanitation", "Water", "Electricity", "Other"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Severity (AI-detected)</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
            >
              {["Low", "Medium", "High"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting || uploading}
        className="w-full rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 min-h-[48px]"
      >
        {submitting ? "Submitting Complaint..." : "Submit Civic Report"}
      </button>
    </form>
  );
}
