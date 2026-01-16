/**
 * Test fixtures - stub for sandbox testing
 */
import { test as baseTest, expect } from '@playwright/test';

// Simplified fixtures for sandbox testing
export interface SandboxFixtures {
  signInAs: (plan: string) => Promise<void>;
  seedProject: (fixture: string) => Promise<void>;
  button: {
    submitButton: () => ReturnType<typeof baseTest['page']['getByTestId']>;
    buttonOnCompanion: () => ReturnType<typeof baseTest['page']['locator']>;
  };
  projectPage: {
    addComponent: (name: string) => Promise<void>;
    propertiesPanel: () => ReturnType<typeof baseTest['page']['getByTestId']>;
    waitForProjectSave: () => Promise<void>;
  };
}

export const test = baseTest.extend<SandboxFixtures>({
  signInAs: async ({}, use) => {
    await use(async (plan: string) => {
      console.log(`[STUB] signInAs: ${plan}`);
    });
  },

  seedProject: async ({}, use) => {
    await use(async (fixture: string) => {
      console.log(`[STUB] seedProject: ${fixture}`);
    });
  },

  button: async ({ page }, use) => {
    await use({
      submitButton: () => page.getByTestId('submit-btn'),
      buttonOnCompanion: () => page.locator('[data-testid="companion"] [data-testid="button"]'),
    });
  },

  projectPage: async ({ page }, use) => {
    await use({
      addComponent: async (name: string) => {
        console.log(`[STUB] addComponent: ${name}`);
      },
      propertiesPanel: () => page.getByTestId('properties-panel'),
      waitForProjectSave: async () => {
        console.log('[STUB] waitForProjectSave');
      },
    });
  },
});

export { expect };
