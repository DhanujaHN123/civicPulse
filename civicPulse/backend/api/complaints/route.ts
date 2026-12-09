import type { Request, Response } from 'express';
import type { NewComplaint } from '../../lib/types.js';
import { createComplaint as saveComplaint, listComplaints, StorageError } from '../../lib/storage.js';

export async function getComplaints(_req: Request, res: Response): Promise<void> {
  try {
    res.json(await listComplaints());
  } catch (error) {
    sendStorageError(res, error, 'Could not load complaints.');
  }
}

export async function createComplaint(req: Request, res: Response): Promise<void> {
  const body = req.body as Partial<NewComplaint>;
  const validationError = validateNewComplaint(body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  const payload: NewComplaint = {
    title: body.title!.trim(), description: body.description!.trim(), category: body.category!,
    severity: body.severity!, lat: body.lat!, lng: body.lng!, image_url: body.image_url!.trim(),
  };
  try {
    const result = await saveComplaint(payload);
    res.status(result.duplicate ? 200 : 201).json(result.complaint);
  } catch (error) {
    sendStorageError(res, error, 'Could not create complaint.');
  }
}

function validateNewComplaint(value: Partial<NewComplaint>): string | null {
  if (!value || typeof value !== 'object') return 'A JSON complaint body is required.';
  for (const key of ['title', 'description', 'category', 'severity', 'image_url'] as const) {
    if (typeof value[key] !== 'string' || !value[key]!.trim()) return `${key} is required.`;
  }
  if (value.title!.length > 160) return 'title must be 160 characters or fewer.';
  if (value.description!.length > 3000) return 'description must be 3000 characters or fewer.';
  if (value.image_url!.length > 600_000) return 'image_url is too large.';
  if (!['Road', 'Sanitation', 'Water', 'Electricity', 'Other'].includes(value.category!)) return 'category is invalid.';
  if (!['Low', 'Medium', 'High'].includes(value.severity!)) return 'severity is invalid.';
  if (typeof value.lat !== 'number' || !Number.isFinite(value.lat) || value.lat < -90 || value.lat > 90) return 'lat must be between -90 and 90.';
  if (typeof value.lng !== 'number' || !Number.isFinite(value.lng) || value.lng < -180 || value.lng > 180) return 'lng must be between -180 and 180.';
  return null;
}

function sendStorageError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof StorageError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  console.error(fallback, error);
  res.status(500).json({ error: fallback });
}
