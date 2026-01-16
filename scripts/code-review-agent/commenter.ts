/**
 * Post review findings using GitHub's Commit Status API + PR Comments
 *
 * This approach:
 * - Sets a commit status (success/failure) that can be required in branch protection
 * - Posts a PR comment with detailed findings
 * - Works alongside CODEOWNERS (status checks are separate from review approvals)
 */
import type { ReviewFinding } from './reviewer.js';

type StatusState = 'success' | 'failure' | 'pending';

const STATUS_CONTEXT = 'Playwright Code Review';

export async function postComments(findings: ReviewFinding[]): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const prNumber = process.env.PR_NUMBER;
  const repo = process.env.GITHUB_REPOSITORY ?? 'owner/repo';
  const sha = process.env.COMMIT_SHA;

  if (!token || !prNumber) {
    console.log('GitHub context not available, printing review locally');
    printLocalReview(findings);
    return;
  }

  if (!sha) {
    throw new Error('COMMIT_SHA environment variable is required for status checks');
  }

  // Categorize findings
  const mustFix = findings.filter((f) => f.severity === 'must_fix');
  const shouldFix = findings.filter((f) => f.severity === 'should_fix');
  const consider = findings.filter((f) => f.severity === 'consider');

  // Determine status based on must_fix issues
  const hasBlockingIssues = mustFix.length > 0;
  const state: StatusState = hasBlockingIssues ? 'failure' : 'success';
  const description = hasBlockingIssues
    ? `${mustFix.length} blocking issue(s) found`
    : findings.length > 0
      ? `Passed with ${findings.length} suggestion(s)`
      : 'No issues found';

  // 1. Set commit status
  await setCommitStatus(token, repo, sha, state, description);

  // 2. Post PR comment with details
  const commentBody = buildCommentBody(mustFix, shouldFix, consider, hasBlockingIssues);
  await postPRComment(token, repo, prNumber, commentBody);

  console.log(`Posted ${state} status and comment to PR #${prNumber}`);
  console.log(`  - ${mustFix.length} must_fix, ${shouldFix.length} should_fix, ${consider.length} consider`);
}

async function setCommitStatus(
  token: string,
  repo: string,
  sha: string,
  state: StatusState,
  description: string
): Promise<void> {
  const url = `https://api.github.com/repos/${repo}/statuses/${sha}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      state,
      description,
      context: STATUS_CONTEXT,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to set commit status: ${response.status} ${error}`);
  }

  console.log(`Set commit status: ${state} - "${description}"`);
}

async function postPRComment(
  token: string,
  repo: string,
  prNumber: string,
  body: string
): Promise<void> {
  const url = `https://api.github.com/repos/${repo}/issues/${prNumber}/comments`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ body }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to post PR comment: ${response.status} ${error}`);
  }
}

function buildCommentBody(
  mustFix: ReviewFinding[],
  shouldFix: ReviewFinding[],
  consider: ReviewFinding[],
  hasBlockingIssues: boolean
): string {
  let body = `## Playwright Code Review\n\n`;

  if (hasBlockingIssues) {
    body += `🚫 **Status: FAILED** — ${mustFix.length} blocking issue(s) must be fixed before merge.\n\n`;
  } else if (shouldFix.length > 0 || consider.length > 0) {
    body += `✅ **Status: PASSED** — ${shouldFix.length + consider.length} suggestion(s) for improvement.\n\n`;
  } else {
    body += `✅ **Status: PASSED** — No convention violations found. LGTM!\n\n`;
  }

  if (mustFix.length > 0) {
    body += `### Must Fix (Blocking)\n\n`;
    for (const f of mustFix) {
      body += formatFinding(f);
    }
  }

  if (shouldFix.length > 0) {
    body += `### Should Fix\n\n`;
    for (const f of shouldFix) {
      body += formatFinding(f);
    }
  }

  if (consider.length > 0) {
    body += `### Consider\n\n`;
    for (const f of consider) {
      body += formatFinding(f);
    }
  }

  body += `---\n`;
  body += `*Automated review by Playwright Code Review Agent*\n`;
  body += `*[View conventions](../apps/backend-e2e/playwright/CONVENTIONS.md)*`;

  return body;
}

function formatFinding(finding: ReviewFinding): string {
  let text = `**\`${finding.file}:${finding.line}\`**\n`;
  text += `> ${finding.message}\n\n`;

  if (finding.suggestion) {
    text += `\`\`\`suggestion\n${finding.suggestion}\n\`\`\`\n\n`;
  }

  return text;
}

/**
 * Print review to console for local testing
 */
function printLocalReview(findings: ReviewFinding[]): void {
  const mustFix = findings.filter((f) => f.severity === 'must_fix');
  const shouldFix = findings.filter((f) => f.severity === 'should_fix');
  const consider = findings.filter((f) => f.severity === 'consider');

  console.log('\n' + '='.repeat(60));
  console.log('PLAYWRIGHT CODE REVIEW');
  console.log('='.repeat(60));

  if (findings.length === 0) {
    console.log('\n✅ STATUS: PASSED - No convention violations found.\n');
    return;
  }

  if (mustFix.length > 0) {
    console.log(`\n🚫 STATUS: FAILED (${mustFix.length} blocking issues)\n`);
  } else {
    console.log(`\n✅ STATUS: PASSED (${shouldFix.length + consider.length} suggestions)\n`);
  }

  if (mustFix.length > 0) {
    console.log('--- MUST FIX (Blocking) ---');
    for (const f of mustFix) {
      console.log(`  ${f.file}:${f.line}`);
      console.log(`    ${f.message}`);
      if (f.suggestion) console.log(`    Suggestion: ${f.suggestion}`);
    }
  }

  if (shouldFix.length > 0) {
    console.log('\n--- SHOULD FIX ---');
    for (const f of shouldFix) {
      console.log(`  ${f.file}:${f.line}`);
      console.log(`    ${f.message}`);
    }
  }

  if (consider.length > 0) {
    console.log('\n--- CONSIDER ---');
    for (const f of consider) {
      console.log(`  ${f.file}:${f.line}`);
      console.log(`    ${f.message}`);
    }
  }

  console.log('\n' + '='.repeat(60) + '\n');
}
