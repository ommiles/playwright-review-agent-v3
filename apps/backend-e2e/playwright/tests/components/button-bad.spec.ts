/**
 * BAD EXAMPLE - This file has intentional violations
 * The agent should catch all of these issues.
 */
import { test, expect } from '../../test-fixtures/index.js';

test.describe('Button component - violations', () => {
  // VIOLATION: test.only should never be merged
  test.only('should display button', async ({ page, projectPage }) => {
    await projectPage.addComponent('Button');

    // VIOLATION: Raw locator in test file - should use COB
    await page.locator('[data-testid="submit-btn"]').click();

    // VIOLATION: Raw locator with CSS class
    await page.locator('.my-button-class').click();
  });

  test('should check visibility', async ({ page }) => {
    // VIOLATION: Missing await on async operation
    expect(page.getByTestId('button')).toBeVisible();

    // VIOLATION: allTextContents without auto-wait
    const texts = await page.locator('.button-text').allTextContents();
    expect(texts).toEqual(['Button 1', 'Button 2']);
  });

  test('should wait for element', async ({ page }) => {
    // VIOLATION: waitForTimeout is banned
    await page.waitForTimeout(2000);

    // VIOLATION: networkidle is unreliable
    await page.waitForLoadState('networkidle');

    await page.getByTestId('button').click();
  });

  test('should clear and fill', async ({ page }) => {
    const input = page.getByTestId('text-input');

    // VIOLATION: Unnecessary clear before fill
    await input.click();
    await input.clear();
    await input.fill('new text');
  });

  test('should have debugging artifacts', async ({ page }) => {
    // VIOLATION: console.log in test
    console.log(await page.title());

    // VIOLATION: page.pause() left in test
    await page.pause();

    await page.getByTestId('button').click();
  });
});

// VIOLATION: Assertion hidden in what looks like a helper (if this were in COB)
async function verifyButtonState(page: any, expectedText: string) {
  // This pattern is bad if it were in a COB file
  await expect(page.getByTestId('button')).toHaveText(expectedText);
}
// trigger review
// trigger
// test
