import type { Request, Response } from 'express';
import type { ComplaintStatus } from '../../../lib/types.js';
import { StorageError, updateComplaint as saveUpdate, upvoteComplaint as saveUpvote } from '../../../lib/storage.js';

const statuses: ComplaintStatus[] = ['Reported', 'In Progress', 'Resolved'];

export async function updateComplaint(req: Request, res: Response): Promise<void> {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const { status, resolution_image_url, action } = req.body ?? {};
  try {
    if (action === 'upvote') {
      res.json(await saveUpvote(id));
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
    if (typeof resolution_image_url === 'string' && resolution_image_url.length > 600_000) {
      res.status(400).json({ error: 'resolution_image_url is too large.' });
      return;
    }
    const update: { status: ComplaintStatus; resolution_image_url?: string } = { status };
    if (resolution_image_url !== undefined) update.resolution_image_url = resolution_image_url.trim();
    res.json(await saveUpdate(id, update));
  } catch (error) {
    if (error instanceof StorageError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error('Could not update complaint.', error);
    res.status(500).json({ error: 'Could not update complaint.' });
  }
}
