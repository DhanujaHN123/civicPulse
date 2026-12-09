import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getComplaints, createComplaint } from './api/complaints/route.js';
import { updateComplaint } from './api/complaints/[id]/route.js';
import { categorizeComplaint } from './api/categorize/route.js';
import { storageMode } from './lib/storage.js';

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(',') ?? true }));
app.use(express.json({ limit: '1mb' }));
app.get('/', (_req, res) => {
  res.type('text/plain').send('CivicPulse backend is running. Open the website at http://localhost:3000.');
});
app.get('/api/health', (_req, res) => res.json({ ok: true, storage: storageMode }));
app.get('/api/complaints', getComplaints);
app.post('/api/complaints', createComplaint);
app.patch('/api/complaints/:id', updateComplaint);
app.post('/api/categorize', categorizeComplaint);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API error:', error);
  res.status(500).json({ error: 'Unexpected server error.' });
});

app.listen(port, () => console.log(`CivicPulse API listening on http://localhost:${port} (${storageMode} storage)`));
