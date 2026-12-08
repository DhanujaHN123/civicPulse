import type { Complaint, NewComplaint } from "@/backend/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export async function getComplaints(): Promise<Complaint[]> {
  const res = await fetch(`${API_BASE}/api/complaints`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Failed to load complaints.");
  }
  return res.json();
}

export async function getComplaintById(id: string): Promise<Complaint> {
  const list = await getComplaints();
  const match = list.find((c) => c.id === id || c.ticket_id === id);
  if (!match) {
    throw new Error("Complaint not found.");
  }
  return match;
}

export async function createComplaint(data: NewComplaint): Promise<Complaint> {
  const res = await fetch(`${API_BASE}/api/complaints`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || "Failed to submit complaint.");
  }
  return payload;
}

export async function updateStatus(
  id: string,
  status: Complaint["status"],
  resolutionImageUrl?: string
): Promise<Complaint> {
  const res = await fetch(`${API_BASE}/api/complaints/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status,
      ...(resolutionImageUrl ? { resolution_image_url: resolutionImageUrl } : {}),
    }),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || "Failed to update complaint status.");
  }
  return payload;
}

export async function upvoteComplaint(id: string): Promise<Complaint> {
  const res = await fetch(`${API_BASE}/api/complaints/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "upvote" }),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || "Failed to upvote complaint.");
  }
  return payload;
}

export async function categorizeText(
  description: string
): Promise<{ category: string; severity: string }> {
  const res = await fetch(`${API_BASE}/api/categorize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || "Categorization failed.");
  }
  return payload;
}
