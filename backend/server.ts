import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getComplaints, createComplaint } from './api/complaints/route.js';
import { updateComplaint } from './api/complaints/[id]/route.js';
import { categorizeComplaint } from './api/categorize/route.js';

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(',') ?? true }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/complaints', getComplaints);
app.post('/api/complaints', createComplaint);
app.patch('/api/complaints/:id', updateComplaint);
app.post('/api/categorize', categorizeComplaint);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API error:', error);
  res.status(500).json({ error: 'Unexpected server error.' });
});

app.listen(port, () => console.log(`CivicPulse API listening on http://localhost:${port}`));
