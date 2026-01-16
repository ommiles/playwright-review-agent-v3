# Playwright Code Review Agent - v3 (Status Checks)

Test environment using GitHub's **Commit Status API** — works with CODEOWNERS.

## Why v3?

| Version | Mechanism | Works with CODEOWNERS? |
|---------|-----------|------------------------|
| v1 | PR Comment | ✅ Yes (advisory only) |
| v2 | Review API (REQUEST_CHANGES) | ⚠️ CODEOWNER can override |
| **v3** | **Commit Status + Comment** | **✅ Yes (blocking)** |

v3 uses **status checks** which are separate from review approvals. This means:
- Status checks can block merge even if CODEOWNERS approve
- CODEOWNERS still required for human review
- Both must pass for merge

## How It Works

```
┌─────────────────────┐
│   PR Opened/Updated │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Claude reviews vs  │
│  CONVENTIONS.md     │
└──────────┬──────────┘
           │
           ▼
    ┌──────┴──────┐
    │  must_fix?  │
    └──────┬──────┘
           │
      ┌────┴────┐
      ▼         ▼
    Yes        No
      │         │
      ▼         ▼
  Status:    Status:
  FAILURE    SUCCESS
      │         │
      └────┬────┘
           │
           ▼
   Post PR Comment
   (with details)
```

## Merge Requirements (with branch protection)

| Check | Required? |
|-------|-----------|
| CODEOWNER approval | ✅ Yes (human review) |
| Status: "Playwright Code Review" | ✅ Yes (agent check) |

Both must pass. Agent can't be overridden by CODEOWNER approval.

## Structure

```
.
├── .github/workflows/
│   └── playwright-code-review.yml    # GitHub Action
├── apps/backend-e2e/playwright/
│   ├── CONVENTIONS.md                # Rules the agent enforces
│   └── tests/components/
│       ├── button-good.spec.ts       # Clean code → status: success
│       └── button-bad.spec.ts        # Violations → status: failure
└── scripts/code-review-agent/
    ├── index.ts                      # Entry point
    ├── reviewer.ts                   # Claude API integration
    └── commenter.ts                  # Status API + PR Comment
```

## Local Testing

```bash
npm install
cp .env.example .env  # Add ANTHROPIC_API_KEY

# Test against the bad file
npm run review -- --file apps/backend-e2e/playwright/tests/components/button-bad.spec.ts
# Output: 🚫 STATUS: FAILED (X blocking issues)

# Test against the good file
npm run review -- --file apps/backend-e2e/playwright/tests/components/button-good.spec.ts
# Output: ✅ STATUS: PASSED
```

## GitHub Setup

```bash
# 1. Create repo
gh repo create playwright-review-agent-v3 --public --source=. --push

# 2. Add secret: Settings → Secrets → ANTHROPIC_API_KEY

# 3. Create test PR
git checkout -b test-status-check
echo "// test" >> apps/backend-e2e/playwright/tests/components/button-bad.spec.ts
git add -A && git commit -m "Test status check"
git push -u origin test-status-check
gh pr create --title "Test: Status Check" --body "Testing status check flow"
```

## Enabling Merge Blocking

1. Go to repo **Settings** → **Rules** → **New ruleset**
2. Set:
   - **Ruleset Name:** `require-playwright-review`
   - **Enforcement status:** Active
   - **Target branches:** Include default branch
   - **Rules:** Check ✅ **"Require status checks to pass"**
     - Add status check: `Playwright Code Review`

Now PRs cannot merge until:
- ✅ Status check passes (no must_fix issues)
- ✅ CODEOWNER approves (if configured)

## Sample Output

**Status: FAILURE + Comment:**

```
## Playwright Code Review

🚫 **Status: FAILED** — 5 blocking issue(s) must be fixed before merge.

### Must Fix (Blocking)

**`button-bad.spec.ts:9`**
> Remove test.only before merging

**`button-bad.spec.ts:29`**
> Avoid waitForTimeout - use proper waits

---
*Automated review by Playwright Code Review Agent*
```

**Status: SUCCESS + Comment:**

```
## Playwright Code Review

✅ **Status: PASSED** — No convention violations found. LGTM!

---
*Automated review by Playwright Code Review Agent*
```

## Thunkable Integration

To add to the main repo:

1. Copy `.github/workflows/playwright-code-review.yml`
2. Copy `scripts/code-review-agent/` folder
3. Add `ANTHROPIC_API_KEY` to repo secrets
4. Add `Playwright Code Review` to required status checks

The agent will work alongside existing CODEOWNERS without conflict.
