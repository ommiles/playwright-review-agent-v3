/**
 * Parse git diffs into structured format
 */
import * as fs from 'fs';
import { execSync } from 'child_process';

export interface ParsedDiff {
  files: ParsedFile[];
}

export interface ParsedFile {
  path: string;
  content: string;
  additions: number[];  // Line numbers that were added
  deletions: number[];  // Line numbers that were deleted
}

/**
 * Get the full content of a file (for --file mode)
 */
export function getFileDiff(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  // Create a pseudo-diff format for single file review
  const lines = content.split('\n');
  const diffLines = lines.map((line, i) => `+${line}`);

  return `diff --git a/${filePath} b/${filePath}
--- a/${filePath}
+++ b/${filePath}
@@ -0,0 +1,${lines.length} @@
${diffLines.join('\n')}`;
}

/**
 * Parse a unified diff into structured format
 */
export function parseDiff(diffText: string): ParsedDiff {
  const files: ParsedFile[] = [];
  const fileSections = diffText.split(/^diff --git /m).filter(Boolean);

  for (const section of fileSections) {
    const pathMatch = section.match(/a\/(.+?) b\//);
    if (!pathMatch) continue;

    const filePath = pathMatch[1];
    const additions: number[] = [];
    const deletions: number[] = [];

    // Extract content and line numbers
    const lines = section.split('\n');
    let currentLine = 0;

    for (const line of lines) {
      // Parse hunk header: @@ -start,count +start,count @@
      const hunkMatch = line.match(/@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (hunkMatch) {
        currentLine = parseInt(hunkMatch[1], 10);
        continue;
      }

      if (line.startsWith('+') && !line.startsWith('+++')) {
        additions.push(currentLine);
        currentLine++;
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        deletions.push(currentLine);
        // Don't increment for deletions
      } else if (!line.startsWith('\\')) {
        currentLine++;
      }
    }

    // Get full file content if file exists
    let content = '';
    try {
      if (fs.existsSync(filePath)) {
        content = fs.readFileSync(filePath, 'utf-8');
      }
    } catch {
      // File might not exist (deleted)
    }

    files.push({
      path: filePath,
      content,
      additions,
      deletions,
    });
  }

  return { files };
}
