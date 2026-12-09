import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDuplicate } from '../../ai-service/duplicate.js';
import type { Complaint, ComplaintCategory, ComplaintSeverity, ComplaintStatus, NewComplaint } from './types.js';
import { getSupabaseClient } from './supabase.js';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const LOCAL_FILE = path.join(DATA_DIR, 'local-complaints.json');
const SEED_FILE = path.join(DATA_DIR, 'seed-complaints.json');
const mode = (process.env.STORAGE_MODE ?? 'local').trim().toLowerCase();

export type StorageMode = 'local' | 'supabase';
export const storageMode: StorageMode = mode === 'supabase' ? 'supabase' : 'local';
let localMutationQueue: Promise<void> = Promise.resolve();

export class StorageError extends Error {
  constructor(message: string, readonly statusCode = 500) {
    super(message);
    this.name = 'StorageError';
  }
}

async function readLocalComplaints(): Promise<Complaint[]> {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    return JSON.parse(await readFile(LOCAL_FILE, 'utf8')) as Complaint[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const seeded = await readFile(SEED_FILE, 'utf8');
    await writeFile(LOCAL_FILE, seeded, 'utf8');
    return JSON.parse(seeded) as Complaint[];
  }
}

async function writeLocalComplaints(complaints: Complaint[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const temporaryFile = `${LOCAL_FILE}.${randomUUID()}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(complaints, null, 2), 'utf8');
  const { rename } = await import('node:fs/promises');
  await rename(temporaryFile, LOCAL_FILE);
}

function mutateLocal<T>(mutation: (complaints: Complaint[]) => T | Promise<T>): Promise<T> {
  const operation = localMutationQueue.then(async () => {
    const complaints = await readLocalComplaints();
    const result = await mutation(complaints);
    await writeLocalComplaints(complaints);
    return result;
  });
  localMutationQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

function supabaseClient() {
  try {
    return getSupabaseClient();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Supabase configuration is invalid.';
    throw new StorageError(message, 503);
  }
}

export async function listComplaints(): Promise<Complaint[]> {
  if (storageMode === 'local') {
    await localMutationQueue;
    return (await readLocalComplaints()).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const { data, error } = await supabaseClient()
    .from('complaints').select('*').order('created_at', { ascending: false });
  if (error) throw new StorageError(`Could not load complaints from Supabase: ${error.message}`);
  return (data ?? []) as Complaint[];
}

export async function createComplaint(payload: NewComplaint): Promise<{ complaint: Complaint; duplicate: boolean }> {
  if (storageMode === 'local') {
    return mutateLocal((complaints) => {
      const duplicateId = checkDuplicate(payload, complaints);
      if (duplicateId) {
        const duplicate = complaints.find((item) => item.id === duplicateId)!;
        duplicate.upvotes += 1;
        duplicate.updated_at = new Date().toISOString();
        return { complaint: duplicate, duplicate: true };
      }
      const year = new Date().getFullYear();
      const sequence = complaints.reduce((max, item) => {
        const match = new RegExp(`^CP-${year}-(\\d+)$`).exec(item.ticket_id);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0) + 1;
      const now = new Date().toISOString();
      const complaint: Complaint = {
        ...payload,
        category: payload.category as ComplaintCategory,
        severity: payload.severity as ComplaintSeverity,
        id: randomUUID(),
        ticket_id: `CP-${year}-${String(sequence).padStart(5, '0')}`,
        status: 'Reported',
        upvotes: 1,
        created_at: now,
        updated_at: now,
      };
      complaints.push(complaint);
      return { complaint, duplicate: false };
    });
  }

  const supabase = supabaseClient();
  const { data: nearby, error: lookupError } = await supabase.from('complaints')
    .select('id, category, lat, lng').eq('category', payload.category)
    .gte('lat', payload.lat - 0.001).lte('lat', payload.lat + 0.001)
    .gte('lng', payload.lng - 0.001).lte('lng', payload.lng + 0.001);
  if (lookupError) throw new StorageError(`Could not check for nearby complaints: ${lookupError.message}`);
  const duplicateId = checkDuplicate(payload, nearby ?? []);
  if (duplicateId) {
    const increment = await supabase.rpc('increment_complaint_upvotes', { complaint_uuid: duplicateId });
    if (increment.error) throw new StorageError(`Could not merge duplicate complaint: ${increment.error.message}`);
    const { data, error } = await supabase.from('complaints').select('*').eq('id', duplicateId).single();
    if (error) throw new StorageError(`Could not reload duplicate complaint: ${error.message}`);
    return { complaint: data as Complaint, duplicate: true };
  }
  const { data, error } = await supabase.from('complaints').insert(payload).select('*').single();
  if (error) throw new StorageError(`Could not create complaint: ${error.message}`);
  return { complaint: data as Complaint, duplicate: false };
}

export async function updateComplaint(
  id: string,
  update: { status: ComplaintStatus; resolution_image_url?: string },
): Promise<Complaint> {
  if (storageMode === 'local') {
    return mutateLocal((complaints) => {
      const complaint = complaints.find((item) => item.id === id || item.ticket_id === id);
      if (!complaint) throw new StorageError('Complaint not found.', 404);
      complaint.status = update.status;
      complaint.updated_at = new Date().toISOString();
      if (update.resolution_image_url !== undefined) complaint.resolution_image_url = update.resolution_image_url;
      return complaint;
    });
  }
  const { data, error } = await supabaseClient().from('complaints')
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq('id', id).select('*').maybeSingle();
  if (error) throw new StorageError(`Could not update complaint: ${error.message}`);
  if (!data) throw new StorageError('Complaint not found.', 404);
  return data as Complaint;
}

export async function upvoteComplaint(id: string): Promise<Complaint> {
  if (storageMode === 'local') {
    return mutateLocal((complaints) => {
      const complaint = complaints.find((item) => item.id === id || item.ticket_id === id);
      if (!complaint) throw new StorageError('Complaint not found.', 404);
      complaint.upvotes += 1;
      complaint.updated_at = new Date().toISOString();
      return complaint;
    });
  }
  const supabase = supabaseClient();
  const increment = await supabase.rpc('increment_complaint_upvotes', { complaint_uuid: id });
  if (increment.error) throw new StorageError(`Could not upvote complaint: ${increment.error.message}`);
  const { data, error } = await supabase.from('complaints').select('*').eq('id', id).maybeSingle();
  if (error) throw new StorageError(`Could not reload complaint: ${error.message}`);
  if (!data) throw new StorageError('Complaint not found.', 404);
  return data as Complaint;
}
