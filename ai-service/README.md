# CivicPulse AI Service (`ai-service/`)

Pure TypeScript AI classification and duplicate-detection module for CivicPulse. It has zero UI, database, or API route dependencies and produces no side effects on import.

## Environment Setup

Set `GEMINI_API_KEY` in the backend environment before calling `categorize()`:

**PowerShell (Windows):**
```powershell
$env:GEMINI_API_KEY="your-gemini-api-key"
```

**Bash / macOS / Linux:**
```bash
export GEMINI_API_KEY="your-gemini-api-key"
```

Or place `GEMINI_API_KEY=your-gemini-api-key` in your backend `.env` file.

## Running Tests

Run the offline test suite (no API key required):
```bash
npx tsx ai-service/test.ts
```

Run both offline and live Gemini 1.5 Flash tests:
```powershell
$env:GEMINI_API_KEY="your-gemini-api-key"
npx tsx ai-service/test.ts
```

The test runner exits with code `0` when offline accuracy is `>= 90%` and code `1` otherwise.

## Usage for Member 2 (Backend)

Import everything from `ai-service` (via `ai-service/index.ts`):

```ts
import {
  categorize,
  keywordFallback,
  checkDuplicate,
  type Category,
  type Severity,
} from './ai-service';

async function handleNewComplaint(
  description: string,
  lat: number,
  lng: number,
  existingComplaints: Array<{ id: string; category: string; lat: number; lng: number }>,
  imageUrl?: string
) {
  // 1. Classify complaint via Gemini 1.5 Flash (never throws; 8s timeout; safe fallback)
  const { category, severity }: { category: Category; severity: Severity } =
    await categorize(description, imageUrl);

  // 2. Check for an existing complaint of the same category within 50 meters
  const duplicateOfId = checkDuplicate({ category, lat, lng }, existingComplaints);

  return {
    category,
    severity,
    duplicateOfId,
  };
}
```
