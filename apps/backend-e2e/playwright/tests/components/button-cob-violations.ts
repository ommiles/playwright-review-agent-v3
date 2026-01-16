/**
 * BAD EXAMPLE - COB file with violations
 * This simulates a component object file with issues.
 */
import { type Locator, type Page } from '@playwright/test';
import { expect } from '@playwright/test';

export class BadButtonComponent {
  constructor(private page: Page) {}

  // VIOLATION: Duplicate locator - already exists in base.ts
  antDropdownMenuTitleContent(): Locator {
    return this.page.locator('.ant-dropdown-menu-title-content');
  }

  // VIOLATION: Should be private - only used internally
  tablistContainer(): Locator {
    return this.page.locator('[role="tablist"]');
  }

  activeTab(): Locator {
    return this.tablistContainer().locator('[aria-selected="true"]');
  }

  // VIOLATION: Assertion inside COB method
  async verifyButtonVisible(): Promise<void> {
    await expect(this.page.getByTestId('button')).toBeVisible();
  }

  // VIOLATION: Multiple assertions in COB
  async verifyButtonState(expectedText: string, expectedColor: string): Promise<void> {
    await expect(this.page.getByTestId('button')).toHaveText(expectedText);
    await expect(this.page.getByTestId('button')).toHaveCSS('color', expectedColor);
  }

  // GOOD: This is fine - just returns a locator
  buttonText(): Locator {
    return this.page.getByTestId('button-text');
  }

  // VIOLATION: Raw CSS selector when test-id could be used
  buttonByClass(): Locator {
    return this.page.locator('.submit-button');
  }

  // VIOLATION: Unnecessary as const
  getButtonConfig() {
    return {
      type: 'submit',
      variant: 'primary',
    } as const;
  }
}
