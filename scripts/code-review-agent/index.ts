/**
 * Playwright Code Review Agent - Entry Point
 *
 * Usage:
 *   npm run review                          # Review from GitHub Action context
 *   npm run review -- --file <path>         # Review a specific file
 *   git diff | npm run review -- --stdin    # Review from stdin diff
 */
import * as fs from 'fs';
import * as path from 'path';
import { loadConventions } from './conventions.js';
import { parseDiff, getFileDiff } from './diff-parser.js';
import { reviewCode } from './reviewer.js';
import { postComments } from './commenter.js';

async function main() {
  const args = process.argv.slice(2);

  // Load conventions
  const conventionsPath = path.join(
    import.meta.dirname,
    '../../apps/backend-e2e/playwright/CONVENTIONS.md'
  );
  const conventions = loadConventions(conventionsPath);
  console.log(`Loaded conventions (${conventions.length} chars)`);

  // Determine input mode
  let diff: string;

  if (args.includes('--file')) {
    const fileIndex = args.indexOf('--file') + 1;
    const filePath = args[fileIndex];
    if (!filePath) {
      console.error('Error: --file requires a path argument');
      process.exit(1);
    }
    diff = getFileDiff(filePath);
    console.log(`Reviewing file: ${filePath}`);
  } else if (args.includes('--stdin')) {
    diff = fs.readFileSync(0, 'utf-8'); // Read from stdin
    console.log('Reviewing from stdin');
  } else {
    // GitHub Action mode
    const changedFiles = process.env.CHANGED_FILES?.split(' ').filter(Boolean) ?? [];
    if (changedFiles.length === 0) {
      console.log('No files to review');
      process.exit(0);
    }
    diff = changedFiles.map((f) => getFileDiff(f)).join('\n');
    console.log(`Reviewing ${changedFiles.length} files from PR`);
  }

  // Parse and review
  const parsedDiff = parseDiff(diff);
  console.log(`Parsed ${parsedDiff.files.length} files`);

  const findings = await reviewCode(conventions, parsedDiff);
  console.log(`Found ${findings.length} issues`);

  // Output or post comments
  if (process.env.GITHUB_TOKEN && process.env.PR_NUMBER) {
    await postComments(findings);
  } else {
    // Local mode - just print findings
    console.log('\n--- Review Findings ---\n');
    for (const finding of findings) {
      console.log(`[${finding.severity}] ${finding.file}:${finding.line}`);
      console.log(`  Rule: ${finding.rule}`);
      console.log(`  ${finding.message}`);
      if (finding.suggestion) {
        console.log(`  Suggestion: ${finding.suggestion}`);
      }
      console.log();
    }
  }
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
