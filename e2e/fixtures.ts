import { test as base, expect } from '@playwright/test';
import path from 'path';

/**
 * Custom test fixtures for LegaLens E2E tests
 * Provides reusable utilities for authentication, file uploads, etc.
 */

// Extend basic test with custom fixtures
export const test = base.extend({
  // Add custom fixtures here if needed
});

export { expect };

/**
 * Authentication State Storage
 * Saves Cognito auth state to reuse across tests
 */
export const AUTH_STATE_FILE = path.join(process.cwd(), 'playwright/.auth/user.json');

/**
 * Test Data Helpers
 */
export const TEST_DATA = {
  // Sample contract file path (we'll create this)
  sampleContract: path.join(process.cwd(), 'e2e/fixtures/sample-contract.pdf'),
  
  // Expected elements
  contractName: 'sample-contract.pdf',
  
  // Timeouts
  uploadTimeout: 30000,
  analysisTimeout: 120000, // Increased to 2 minutes for slower CI environments
};

/**
 * Page Object Model - Helper classes for interacting with pages
 */

export class LoginPage {
  constructor(public page: any) {}

  async goto() {
    await this.page.goto('/');
  }

  async clickGetStarted() {
    // Use .first() since there might be multiple "Get Started" buttons
    await this.page.getByRole('button', { name: /get started/i }).first().click();
  }

  async clickLogin() {
    // Use .first() since there might be multiple "Login" buttons
    await this.page.getByRole('button', { name: /log in/i }).first().click();
  }

  async waitForCognitoRedirect() {
    // Wait for Cognito login page to load
    await this.page.waitForURL(/cognito|auth/i, { timeout: 10000 });
  }
}

export class DashboardPage {
  constructor(public page: any) {}

  async goto() {
    await this.page.goto('/dashboard');
  }

  async waitForDashboard() {
    // Wait for dashboard to be visible
    await this.page.waitForURL(/\/dashboard/);
    await expect(this.page.getByText(/upload your contract/i)).toBeVisible();
  }

  async uploadContract(filePath: string) {
    // Click the "Choose File" button
    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await this.page.getByRole('button', { name: /choose file/i }).click();
    
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);
  }

  async dragAndDropContract(filePath: string) {
    // Alternative: drag and drop upload
    const dropZone = this.page.locator('div').filter({ hasText: /drag and drop/i }).first();
    
    await dropZone.setInputFiles(filePath);
  }

  async waitForContractCard(contractName: string, timeout = 30000) {
    // Wait for contract to appear in the list
    await expect(
      this.page.getByText(contractName)
    ).toBeVisible({ timeout });
  }

  async getContractStatus(contractName: string) {
    // Get the status badge for a specific contract
    const contractCard = this.page.locator('.bg-white').filter({ hasText: contractName }).first();
    const statusBadge = contractCard.locator('[class*="badge"]').first();
    return await statusBadge.textContent();
  }

  async waitForContractAnalysis(contractName: string, timeout = 120000) {
    // Wait for contract to finish analyzing (increased timeout for CI environments)
    const contractCard = this.page.locator('.bg-white').filter({ hasText: contractName }).first();
    
    // Wait specifically for the "View Analysis" button to appear (not just text)
    await expect(
      contractCard.getByRole('button', { name: /view analysis/i })
    ).toBeVisible({ timeout });
  }

  async clickViewAnalysis(contractName: string) {
    const contractCard = this.page.locator('.bg-white').filter({ hasText: contractName }).first();
    await contractCard.getByRole('button', { name: /view analysis/i }).click();
  }

  async getTotalContracts() {
    // Get the count from stats card
    const statsCard = this.page.locator('.bg-white').filter({ hasText: /total contracts/i }).first();
    const count = await statsCard.locator('.text-3xl').textContent();
    return parseInt(count || '0');
  }

  async getCompletedAnalyses() {
    // Get the count from stats card
    const statsCard = this.page.locator('.bg-white').filter({ hasText: /analyses completed/i }).first();
    const count = await statsCard.locator('.text-3xl').textContent();
    return parseInt(count || '0');
  }
}

export class AnalysisPage {
  constructor(public page: any) {}

  async waitForAnalysisPage() {
    await this.page.waitForURL(/\/analysis\//);
    await expect(this.page.getByText(/contract document/i)).toBeVisible();
  }

  async clickSummaryTab() {
    await this.page.getByRole('tab', { name: /summary/i }).click();
  }

  async clickReviewTab() {
    await this.page.getByRole('tab', { name: /review/i }).click();
  }

  async clickComparisonTab() {
    await this.page.getByRole('tab', { name: /compare/i }).click();
  }

  async verifySummaryExists() {
    await expect(this.page.getByText(/key/i)).toBeVisible();
  }

  async clickBack() {
    await this.page.getByRole('button', { name: /back/i }).click();
  }
}

/**
 * Helper function to wait for network idle
 */
export async function waitForNetworkIdle(page: any, timeout = 5000) {
  await page.waitForLoadState('networkidle', { timeout });
}

/**
 * Helper function to take a screenshot with a name
 */
export async function takeScreenshot(page: any, name: string) {
  await page.screenshot({ 
    path: `playwright-report/screenshots/${name}.png`,
    fullPage: true 
  });
}
