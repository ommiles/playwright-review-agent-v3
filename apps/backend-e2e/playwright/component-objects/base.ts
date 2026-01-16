import { type Locator, type Page } from '@playwright/test';

/**
 * Base class for all component objects.
 * Provides common locator patterns used across components.
 */
export class Base {
  constructor(protected page: Page) {}

  /** Button on the companion preview */
  buttonOnCompanion(): Locator {
    return this.page.locator('[data-testid="companion"] [data-testid="button"]');
  }

  /** Button on the phone preview */
  buttonOnPhone(): Locator {
    return this.page.locator('[data-testid="phone"] [data-testid="button"]');
  }

  /** Label on the companion preview */
  labelOnCompanion(): Locator {
    return this.page.locator('[data-testid="companion"] [data-testid="label"]');
  }

  /** Label on the phone preview */
  labelOnPhone(): Locator {
    return this.page.locator('[data-testid="phone"] [data-testid="label"]');
  }

  /** Text input on the companion preview */
  textInputOnCompanion(): Locator {
    return this.page.locator('[data-testid="companion"] [data-testid="text-input"]');
  }

  /** Ant Design dropdown menu title content */
  antDropdownMenuTitleContent(): Locator {
    return this.page.locator('.ant-dropdown-menu-title-content');
  }
}
