import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env.test file
dotenv.config({ path: path.resolve(__dirname, '.env.test') });

/**
 * Playwright Configuration for LegaLens E2E Testing
 * 
 * Supports:
 * - Local testing against dev server
 * - CI/CD testing (GitHub Actions, AWS CodeBuild)
 * - Multiple browsers
 * - Screenshots and videos on failure
 */
export default defineConfig({
  testDir: './e2e',
  
  // Maximum time one test can run
  timeout: 60 * 1000,
  
  // Test expectations timeout
  expect: {
    timeout: 10 * 1000,
  },
  
  // Run tests in files in parallel
  fullyParallel: true,
  
  // Fail the build on CI if you accidentally left test.only
  forbidOnly: !!process.env.CI,
  
  // Retry on CI only
  retries: process.env.CI ? 2 : 0,
  
  // Number of workers (parallel tests)
  workers: 1,
  
  // Reporter configuration
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
    ['list'],
  ],
  
  // Shared settings for all projects
  use: {
    // Base URL for navigation
    // In CI: uses production site, Locally: can override with .env.test
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://legalens.org',
    
    // Collect trace on failure for debugging
    trace: 'retain-on-failure',
    
    // Screenshot on failure
    screenshot: 'only-on-failure',
    
    // Video on failure
    video: 'retain-on-failure',
    
    // Maximum time for actions like click, fill, etc.
    actionTimeout: 15 * 1000,
    
    // Accept downloads
    acceptDownloads: true,
  },

  // Configure projects for major browsers
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    
    // Uncomment to test on Firefox and Safari
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],

  // Run your local dev server before starting the tests
  // Only start webServer if testing against localhost
  ...(!process.env.CI && process.env.PLAYWRIGHT_BASE_URL?.includes('localhost') ? {
    webServer: {
      command: 'npm run dev',
      url: 'http://localhost:3000',
      reuseExistingServer: true,
      timeout: 120 * 1000,
      stdout: 'pipe' as const,
      stderr: 'pipe' as const,
    },
  } : {}),
});
