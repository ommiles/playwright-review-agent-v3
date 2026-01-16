/**
 * Claude API integration for code review
 */
import Anthropic from '@anthropic-ai/sdk';
import type { ParsedDiff } from './diff-parser.js';

export interface ReviewFinding {
  severity: 'must_fix' | 'should_fix' | 'consider';
  file: string;
  line: number;
  rule: string;
  message: string;
  suggestion?: string;
}

const SYSTEM_PROMPT = `You are a Playwright E2E test code reviewer for the Thunkable QA team.

Your task is to review code changes against the team's CONVENTIONS.md rules.

## Response Format
Return ONLY a JSON array of findings. No other text.

Each finding must have:
- severity: "must_fix" (blocking), "should_fix" (non-blocking), or "consider" (suggestion)
- file: the file path
- line: the line number (approximate is fine)
- rule: reference to the CONVENTIONS.md section
- message: human-readable explanation
- suggestion: (optional) code fix if applicable

If no issues found, return an empty array: []

## Important
- Only flag issues that violate the conventions
- Be specific about line numbers
- Provide actionable suggestions
- Don't flag issues in code that wasn't changed (focus on additions)`;

export async function reviewCode(
  conventions: string,
  diff: ParsedDiff
): Promise<ReviewFinding[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn('Warning: ANTHROPIC_API_KEY not set, using mock response');
    return mockReview(diff);
  }

  const client = new Anthropic({ apiKey });

  // Build the prompt with file contents
  const filesContent = diff.files
    .map((f) => {
      return `### File: ${f.path}
Added lines: ${f.additions.join(', ') || 'none'}

\`\`\`typescript
${f.content}
\`\`\``;
    })
    .join('\n\n');

  const userPrompt = `## Conventions
${conventions}

## Files to Review
${filesContent}

Review these files against the conventions and return findings as JSON.`;

  try {
    const response = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    // Extract text from response
    const text =
      response.content[0].type === 'text' ? response.content[0].text : '';

    // Parse JSON from response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.warn('No JSON array found in response');
      return [];
    }

    const findings = JSON.parse(jsonMatch[0]) as ReviewFinding[];

    // Log token usage
    console.log(
      `Tokens used: ${response.usage.input_tokens} input, ${response.usage.output_tokens} output`
    );

    return findings;
  } catch (error) {
    console.error('Claude API error:', error);
    throw error;
  }
}

/**
 * Mock review for testing without API key
 */
function mockReview(diff: ParsedDiff): ReviewFinding[] {
  const findings: ReviewFinding[] = [];

  for (const file of diff.files) {
    const lines = file.content.split('\n');

    lines.forEach((line, index) => {
      const lineNum = index + 1;

      // Check for test.only
      if (line.includes('test.only')) {
        findings.push({
          severity: 'must_fix',
          file: file.path,
          line: lineNum,
          rule: 'Test Annotations',
          message: 'Remove test.only before merging',
        });
      }

      // Check for page.pause()
      if (line.includes('page.pause()')) {
        findings.push({
          severity: 'must_fix',
          file: file.path,
          line: lineNum,
          rule: 'Debugging Artifacts',
          message: 'Remove page.pause() before merging',
        });
      }

      // Check for waitForTimeout
      if (line.includes('waitForTimeout')) {
        findings.push({
          severity: 'must_fix',
          file: file.path,
          line: lineNum,
          rule: 'Auto-Waiting & Assertions',
          message: 'Avoid waitForTimeout - use proper waits or locator assertions',
        });
      }

      // Check for raw locators in test files
      if (
        file.path.includes('.spec.ts') &&
        line.includes("page.locator('") &&
        !line.includes('getByTestId') &&
        !line.includes('getByRole')
      ) {
        findings.push({
          severity: 'must_fix',
          file: file.path,
          line: lineNum,
          rule: 'COB Pattern - No Raw Locators',
          message: 'Raw locator in test file - move to COB',
        });
      }

      // Check for console.log
      if (line.includes('console.log')) {
        findings.push({
          severity: 'should_fix',
          file: file.path,
          line: lineNum,
          rule: 'Debugging Artifacts',
          message: 'Remove console.log before merging',
        });
      }
    });
  }

  return findings;
}
