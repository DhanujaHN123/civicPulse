import type { Request, Response } from 'express';
import { supabase } from '../../../lib/supabase.js';
import type { ComplaintStatus } from '../../../lib/types.js';

const statuses: ComplaintStatus[] = ['Reported', 'In Progress', 'Resolved'];

export async function updateComplaint(req: Request, res: Response): Promise<void> {
  const { status, resolution_image_url, action } = req.body ?? {};
  if (action === 'upvote') {
    const increment = await supabase.rpc('increment_complaint_upvotes', { complaint_uuid: req.params.id });
    if (increment.error) {
      res.status(500).json({ error: 'Could not upvote complaint.' });
      return;
    }
    const { data, error } = await supabase.from('complaints').select('*').eq('id', req.params.id).maybeSingle();
    if (error) {
      res.status(500).json({ error: 'Could not reload complaint.' });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    res.json(data);
    return;
  }
  if (!statuses.includes(status)) {
    res.status(400).json({ error: 'status must be Reported, In Progress, or Resolved.' });
    return;
  }
  if (status === 'Resolved' && (typeof resolution_image_url !== 'string' || !resolution_image_url.trim())) {
    res.status(400).json({ error: 'resolution_image_url is required when resolving a complaint.' });
    return;
  }
  if (resolution_image_url !== undefined && typeof resolution_image_url !== 'string') {
    res.status(400).json({ error: 'resolution_image_url must be a string.' });
    return;
  }

  const update: Record<string, string> = { status, updated_at: new Date().toISOString() };
  if (resolution_image_url !== undefined) update.resolution_image_url = resolution_image_url.trim();
  const { data, error } = await supabase.from('complaints').update(update).eq('id', req.params.id).select('*').maybeSingle();
  if (error) {
    res.status(500).json({ error: 'Could not update complaint.' });
    return;
  }
  if (!data) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  res.json(data);
}
