import { type Locator } from '@playwright/test';
import { Base } from '../base.js';

/**
 * Component object for Button component interactions.
 */
export class ButtonComponent extends Base {
  /** The submit button element */
  submitButton(): Locator {
    return this.page.getByTestId('submit-btn');
  }

  /** The cancel button element */
  cancelButton(): Locator {
    return this.page.getByTestId('cancel-btn');
  }

  /** Primary action button */
  primaryButton(): Locator {
    return this.page.getByRole('button', { name: 'Primary' });
  }

  /** Gets the button text content */
  async getButtonText(): Promise<string> {
    return (await this.submitButton().textContent()) ?? '';
  }
}
