import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categorize, type Category, type Severity } from './categorize';
import { keywordFallback } from './fallback';

interface TestCase {
  description: string;
  expectedCategory: Category;
  expectedSeverity: Severity;
}

const PASS_THRESHOLD_PERCENT = 90;

/**
 * Truncates text to a fixed width so the console result table stays aligned.
 *
 * @param text - Input text to format.
 * @param maxLen - Maximum output length.
 * @returns Truncated string with ellipsis if needed.
 */
function truncate(text: string, maxLen: number): string {
  const display = text.length === 0 ? '<empty>' : text;
  if (display.length <= maxLen) {
    return display.padEnd(maxLen, ' ');
  }
  return `${display.slice(0, maxLen - 3)}...`;
}

/**
 * Loads the test cases JSON file from the same directory as this script.
 *
 * @returns Parsed array of test cases.
 */
function loadTestCases(): TestCase[] {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const jsonPath = path.join(currentDir, 'test-cases.json');
  const raw = fs.readFileSync(jsonPath, 'utf-8');
  return JSON.parse(raw) as TestCase[];
}

/**
 * Prints a formatted table of expected vs actual results and returns the accuracy percentage.
 *
 * @param label - Heading describing which classifier produced the results.
 * @param rows - Evaluated test rows.
 * @returns Accuracy percentage between 0 and 100.
 */
function printResultsTable(
  label: string,
  rows: Array<{
    description: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>
): number {
  const descWidth = 48;
  const labelWidth = 20;
  const statusWidth = 6;
  const divider = '-'.repeat(descWidth + labelWidth * 2 + statusWidth + 9);

  console.log(`\n=== ${label} ===`);
  console.log(
    `${'Description'.padEnd(descWidth)} | ${'Expected'.padEnd(labelWidth)} | ${'Actual'.padEnd(labelWidth)} | Result`
  );
  console.log(divider);

  let passedCount = 0;
  for (const row of rows) {
    if (row.passed) {
      passedCount += 1;
    }
    const status = row.passed ? 'PASS' : 'FAIL';
    console.log(
      `${truncate(row.description, descWidth)} | ${row.expected.padEnd(labelWidth)} | ${row.actual.padEnd(labelWidth)} | ${status}`
    );
  }

  console.log(divider);
  const accuracy = (passedCount / rows.length) * 100;
  console.log(
    `Accuracy: ${passedCount}/${rows.length} (${accuracy.toFixed(1)}%)`
  );
  return accuracy;
}

/**
 * Runs offline keywordFallback tests and optional live Gemini tests if GEMINI_API_KEY is set.
 */
async function main(): Promise<void> {
  const testCases = loadTestCases();

  const offlineRows = testCases.map((tc) => {
    const actual = keywordFallback(tc.description);
    const expectedStr = `${tc.expectedCategory}/${tc.expectedSeverity}`;
    const actualStr = `${actual.category}/${actual.severity}`;
    return {
      description: tc.description,
      expected: expectedStr,
      actual: actualStr,
      passed:
        actual.category === tc.expectedCategory &&
        actual.severity === tc.expectedSeverity,
    };
  });

  const offlineAccuracy = printResultsTable(
    'Offline Keyword Fallback Test Suite',
    offlineRows
  );

  if (process.env.GEMINI_API_KEY?.trim()) {
    const liveRows = await Promise.all(
      testCases.map(async (tc) => {
        const actual = await categorize(tc.description);
        const expectedStr = `${tc.expectedCategory}/${tc.expectedSeverity}`;
        const actualStr = `${actual.category}/${actual.severity}`;
        return {
          description: tc.description,
          expected: expectedStr,
          actual: actualStr,
          passed:
            actual.category === tc.expectedCategory &&
            actual.severity === tc.expectedSeverity,
        };
      })
    );
    printResultsTable('Live Gemini 1.5 Flash Test Suite', liveRows);
  } else {
    console.log(
      '\n[INFO] Skipping live Gemini tests (GEMINI_API_KEY is not set).'
    );
  }

  if (offlineAccuracy < PASS_THRESHOLD_PERCENT) {
    console.error(
      `\nFAIL: Offline accuracy ${offlineAccuracy.toFixed(1)}% is below ${PASS_THRESHOLD_PERCENT}% threshold.`
    );
    process.exit(1);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error('Unexpected test runner error:', err);
  process.exit(1);
});
