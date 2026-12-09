import { keywordFallback } from './fallback';

/**
 * Supported civic complaint categories for CivicPulse.
 */
export type Category = 'Road' | 'Sanitation' | 'Water' | 'Electricity' | 'Other';

/**
 * Supported complaint severity levels for CivicPulse.
 */
export type Severity = 'Low' | 'Medium' | 'High';

/**
 * Classification result returned by the AI categorizer and fallback engine.
 */
export interface CategorizeResult {
  category: Category;
  severity: Severity;
}

const ALLOWED_CATEGORIES: ReadonlySet<string> = new Set<Category>([
  'Road',
  'Sanitation',
  'Water',
  'Electricity',
  'Other',
]);

const ALLOWED_SEVERITIES: ReadonlySet<string> = new Set<Severity>([
  'Low',
  'Medium',
  'High',
]);

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 8000;

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

/**
 * Builds the classification prompt sent to Gemini Flash.
 *
 * @param description - Citizen complaint text to classify.
 * @returns Fully formatted prompt string ending with the complaint description.
 */
function buildPrompt(description: string): string {
  return `You are a civic complaint classifier for CivicPulse. Analyze the citizen complaint (and attached image, if provided) and classify it into exactly one category and one severity level.

Return ONLY a valid JSON object with exactly two keys: "category" and "severity". Do not include markdown formatting, explanations, or extra keys.

Allowed values:
- "category": "Road" | "Sanitation" | "Water" | "Electricity" | "Other"
- "severity": "Low" | "Medium" | "High"

Safety and severity rules:
- Always assign "High" if the issue involves or is near a school, hospital, accident risk, immediate danger, emergency, urgent hazard, children, or elderly people, or poses a serious public safety/health threat (e.g., exposed live wires, contaminated drinking water, deep road collapse).
- Assign "Low" for minor, localized, or cosmetic issues (e.g., small cracks, slight leaks, minor litter).
- Assign "Medium" for standard service disruptions without immediate safety danger.

Examples:
Complaint: "Huge pothole right outside St. Mary's High School gate, two cyclists already fell this morning."
Output: {"category":"Road","severity":"High"}

Complaint: "Garbage has not been collected from our street corner bin for three days and smells bad."
Output: {"category":"Sanitation","severity":"Medium"}

Complaint: "Dirty yellow contaminated water is coming from the main drinking water pipe in our block."
Output: {"category":"Water","severity":"High"}

Now classify this complaint:
Complaint: ${description}`;
}

/**
 * Strips optional markdown code fences around a JSON string.
 *
 * @param raw - Raw text returned by the model.
 * @returns Trimmed text without outer markdown fences.
 */
function stripMarkdownFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

/**
 * Resolves an image URL (data URI or HTTP/HTTPS URL) into a Gemini inline_data part.
 * Returns null if fetching or decoding fails so text-only classification can proceed.
 *
 * @param imageUrl - Optional image URL or data URI attached to the complaint.
 * @param signal - AbortSignal shared with the overall 8-second request budget.
 * @returns Inline image part for Gemini or null if unavailable.
 */
async function resolveImagePart(
  imageUrl: string,
  signal: AbortSignal
): Promise<GeminiPart | null> {
  try {
    if (imageUrl.startsWith('data:')) {
      const match = /^data:([^;]+);base64,(.+)$/i.exec(imageUrl);
      if (!match) {
        return null;
      }
      return {
        inline_data: {
          mime_type: match[1],
          data: match[2],
        },
      };
    }

    const imgResponse = await fetch(imageUrl, { signal });
    if (!imgResponse.ok) {
      return null;
    }

    const contentType =
      imgResponse.headers.get('content-type')?.split(';')[0]?.trim() ||
      'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return null;
    }

    const arrayBuffer = await imgResponse.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString('base64');
    return {
      inline_data: {
        mime_type: contentType,
        data: base64Data,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Checks whether a value is a valid Category enum string.
 *
 * @param value - Candidate category value.
 * @returns True if value is a valid Category.
 */
function isValidCategory(value: unknown): value is Category {
  return typeof value === 'string' && ALLOWED_CATEGORIES.has(value);
}

/**
 * Checks whether a value is a valid Severity enum string.
 *
 * @param value - Candidate severity value.
 * @returns True if value is a valid Severity.
 */
function isValidSeverity(value: unknown): value is Severity {
  return typeof value === 'string' && ALLOWED_SEVERITIES.has(value);
}

/**
 * Categorizes a civic complaint description (and optional image) using Google Gemini Flash.
 * Enforces an 8-second timeout, validates enum values against keyword rules, and never throws.
 *
 * @param description - Citizen complaint text.
 * @param imageUrl - Optional URL or base64 data URI of an attached complaint image.
 * @returns Promise resolving to a validated `{ category, severity }` object.
 */
export async function categorize(
  description: string,
  imageUrl?: string
): Promise<CategorizeResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const safeDescription = typeof description === 'string' ? description : '';

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return keywordFallback(safeDescription);
    }

    const parts: GeminiPart[] = [{ text: buildPrompt(safeDescription) }];

    if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim().length > 0) {
      const imagePart = await resolveImagePart(imageUrl.trim(), controller.signal);
      if (imagePart) {
        parts.push(imagePart);
      }
    }

    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
    const response = await fetch(
      `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      return keywordFallback(safeDescription);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || rawText.trim().length === 0) {
      return keywordFallback(safeDescription);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(stripMarkdownFences(rawText));
    } catch {
      return keywordFallback(safeDescription);
    }

    if (typeof parsed !== 'object' || parsed === null) {
      return keywordFallback(safeDescription);
    }

    const record = parsed as Record<string, unknown>;
    const validCategory = isValidCategory(record.category);
    const validSeverity = isValidSeverity(record.severity);

    if (validCategory && validSeverity) {
      return {
        category: record.category as Category,
        severity: record.severity as Severity,
      };
    }

    const fallbackResult = keywordFallback(safeDescription);
    return {
      category: validCategory ? (record.category as Category) : fallbackResult.category,
      severity: validSeverity ? (record.severity as Severity) : fallbackResult.severity,
    };
  } catch {
    return keywordFallback(safeDescription);
  } finally {
    clearTimeout(timeoutId);
  }
}
