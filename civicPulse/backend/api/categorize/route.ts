import type { Request, Response } from 'express';
import type { ComplaintCategory, ComplaintSeverity } from '../../lib/types.js';
import { categorize } from '../../../ai-service/categorize.js';

type Classification = { category: ComplaintCategory; severity: ComplaintSeverity };
const categories: ComplaintCategory[] = ['Road', 'Sanitation', 'Water', 'Electricity', 'Other'];
const severities: ComplaintSeverity[] = ['Low', 'Medium', 'High'];

export async function categorizeComplaint(req: Request, res: Response): Promise<void> {
  const description = req.body?.description;
  if (typeof description !== 'string' || !description.trim() || description.length > 3000) {
    res.status(400).json({ error: 'description is required and must be 3000 characters or fewer.' });
    return;
  }
  try {
    const result = await categorize(description.trim());
    if (isClassification(result)) {
      res.json(result);
      return;
    }
  } catch {
    // Use deterministic keyword fallback when the AI module/API is unavailable.
  }
  res.json(keywordFallback(description));
}

function isClassification(value: unknown): value is Classification {
  if (!value || typeof value !== 'object') return false;
  const result = value as Partial<Classification>;
  return categories.includes(result.category as ComplaintCategory) && severities.includes(result.severity as ComplaintSeverity);
}

function keywordFallback(description: string): Classification {
  const text = description.toLowerCase();
  let category: ComplaintCategory = 'Other';
  if (/pothole|road|footpath|pavement|speed breaker|traffic signal/.test(text)) category = 'Road';
  else if (/garbage|waste|rubbish|sewage|drain|toilet|dumping/.test(text)) category = 'Sanitation';
  else if (/water|leak|pipe|supply|flood/.test(text)) category = 'Water';
  else if (/electric|streetlight|street light|power|wire|transformer/.test(text)) category = 'Electricity';
  const severity: ComplaintSeverity = /danger|accident|large|deep|school|hospital|injur|burst|exposed wire/.test(text) ? 'High' : 'Medium';
  return { category, severity };
}
