/**
 * GOOD EXAMPLE - This file follows all conventions
 * The agent should report no issues on this file.
 */
import { test, expect } from '../../test-fixtures/index.js';

test.describe('Button component', () => {
  test.beforeEach(async ({ signInAs, seedProject }) => {
    await seedProject('empty-project');
    await signInAs('free');
  });

  test('should display button text correctly', async ({ button, projectPage }) => {
    await projectPage.addComponent('Button');

    // GOOD: Using COB method, not raw locator
    await expect(button.submitButton()).toBeVisible();

    // GOOD: Using auto-waiting assertion
    await expect(button.submitButton()).toHaveText('Submit');
  });

  test('should respond to click', async ({ button, projectPage }) => {
    await projectPage.addComponent('Button');

    // GOOD: Properly awaited
    await button.submitButton().click();

    // GOOD: Locator assertion with auto-wait
    await expect(button.buttonOnCompanion()).toHaveAttribute('data-clicked', 'true');
  });

  test('should update text from properties panel', async ({ button, projectPage }) => {
    await projectPage.addComponent('Button');

    // GOOD: Using page object method
    await projectPage.propertiesPanel().getByLabel('Text').fill('New Label');
    await projectPage.waitForProjectSave();

    // GOOD: toHaveText with auto-wait
    await expect(button.submitButton()).toHaveText('New Label');
  });
});
