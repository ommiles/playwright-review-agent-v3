import { type Locator, type Page } from '@playwright/test';

/**
 * Page object for the main project editor page.
 */
export class ProjectPage {
  constructor(private page: Page) {}

  /** Navigator panel containing component tree */
  navigator(): Locator {
    return this.page.getByTestId('navigator-panel');
  }

  /** Properties panel for selected component */
  propertiesPanel(): Locator {
    return this.page.getByTestId('properties-panel');
  }

  /** Component name labels in the navigator */
  componentNameText(): Locator {
    return this.navigator().locator('[data-testid="component-name"]');
  }

  /** Add component button */
  addComponentButton(): Locator {
    return this.page.getByTestId('add-component-btn');
  }

  /** Phone preview area */
  phonePreview(): Locator {
    return this.page.getByTestId('phone-preview');
  }

  /** Wait for project to finish saving */
  async waitForProjectSave(): Promise<void> {
    await this.page.waitForResponse(
      (response) => response.url().includes('/save') && response.status() === 200
    );
  }

  /** Add a component by name */
  async addComponent(componentName: string): Promise<void> {
    await this.addComponentButton().click();
    await this.page.getByRole('menuitem', { name: componentName }).click();
    await this.waitForProjectSave();
  }
}
