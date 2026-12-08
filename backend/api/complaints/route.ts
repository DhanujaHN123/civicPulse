import type { Request, Response } from 'express';
import { supabase } from '../../lib/supabase.js';
import type { Complaint, NewComplaint } from '../../lib/types.js';
import { checkDuplicate } from '../../../ai-service/duplicate.js';

export async function getComplaints(_req: Request, res: Response): Promise<void> {
  const { data, error } = await supabase.from('complaints').select('*').order('created_at', { ascending: false });
  if (error) {
    res.status(500).json({ error: 'Could not load complaints.' });
    return;
  }
  res.json(data as Complaint[]);
}

export async function createComplaint(req: Request, res: Response): Promise<void> {
  const body = req.body as Partial<NewComplaint>;
  const validationError = validateNewComplaint(body);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  const payload = {
    title: body.title!.trim(), description: body.description!.trim(), category: body.category!,
    severity: body.severity!, lat: body.lat!, lng: body.lng!, image_url: body.image_url!.trim(),
  };

  const { data: nearby, error: lookupError } = await supabase
    .from('complaints').select('id, category, lat, lng').eq('category', payload.category)
    .gte('lat', payload.lat - 0.001).lte('lat', payload.lat + 0.001)
    .gte('lng', payload.lng - 0.001).lte('lng', payload.lng + 0.001);
  if (lookupError) {
    res.status(500).json({ error: 'Could not check for nearby complaints.' });
    return;
  }

  const duplicateId = checkDuplicate(payload, nearby ?? []);
  if (duplicateId) {
    // Increment atomically through the dedicated database RPC to avoid lost updates.
    const increment = await supabase.rpc('increment_complaint_upvotes', { complaint_uuid: duplicateId });
    if (increment.error) {
      res.status(500).json({ error: 'Could not merge duplicate complaint.' });
      return;
    }
    const { data: updated, error: readError } = await supabase.from('complaints').select('*').eq('id', duplicateId).single();
    if (readError) {
      res.status(500).json({ error: 'Duplicate merged but could not reload it.' });
      return;
    }
    res.status(200).json(updated as Complaint);
    return;
  }

  const { data, error } = await supabase.from('complaints').insert(payload).select('*').single();
  if (error) {
    res.status(500).json({ error: 'Could not create complaint.' });
    return;
  }
  res.status(201).json(data as Complaint);
}

function validateNewComplaint(value: Partial<NewComplaint>): string | null {
  if (!value || typeof value !== 'object') return 'A JSON complaint body is required.';
  for (const key of ['title', 'description', 'category', 'severity', 'image_url'] as const) {
    if (typeof value[key] !== 'string' || !value[key]!.trim()) return `${key} is required.`;
  }
  if (value.title!.length > 160) return 'title must be 160 characters or fewer.';
  if (value.description!.length > 3000) return 'description must be 3000 characters or fewer.';
  if (!['Road', 'Sanitation', 'Water', 'Electricity', 'Other'].includes(value.category!)) return 'category is invalid.';
  if (!['Low', 'Medium', 'High'].includes(value.severity!)) return 'severity is invalid.';
  if (typeof value.lat !== 'number' || !Number.isFinite(value.lat) || value.lat < -90 || value.lat > 90) return 'lat must be between -90 and 90.';
  if (typeof value.lng !== 'number' || !Number.isFinite(value.lng) || value.lng < -180 || value.lng > 180) return 'lng must be between -180 and 180.';
  return null;
}
