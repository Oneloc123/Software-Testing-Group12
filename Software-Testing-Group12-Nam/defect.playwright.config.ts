import { defineConfig, devices } from '@playwright/test';
import { env } from './test-scripts/23130197_DangHoaiNam/Preconditions/config/env.config';
import { defects } from './test-scripts/23130197_DangHoaiNam/Preconditions/config/project-paths.cjs';

process.env.RUN_ID ||= `ASM9${Date.now().toString(36)}`;
if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(process.env.RUN_ID)) throw new Error('RUN_ID must be a simple identifier, never a path.');

export default defineConfig({
  testDir: './test-scripts/23130197_DangHoaiNam/defect',
  testMatch: 'defect-regression.spec.ts',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  outputDir: `${defects}/${process.env.RUN_ID}/results`,
  reporter: [
    ['./test-scripts/23130197_DangHoaiNam/defect/assessment-reporter.ts', {
      outputFile: defects + '/' + process.env.RUN_ID + '/assessment.json',
    }],
    ['list'],
    ['html', { outputFolder: `${defects}/${process.env.RUN_ID}/html-report`, open: 'never' }],
    ['json', { outputFile: `${defects}/${process.env.RUN_ID}/results.json` }],
  ],
  use: {
    baseURL: env.baseURL,
    channel: env.channel,
    headless: env.headless,
    viewport: { width: 1440, height: 1000 },
    actionTimeout: 20_000,
    navigationTimeout: 40_000,
    timezoneId: env.timezone,
    locale: 'en-US',
    screenshot: 'on',
    video: process.env.DEFECT_VIDEO === 'false' ? 'off' : { mode: 'on', size: { width: 1440, height: 1000 } },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testDir: './test-scripts/23130197_DangHoaiNam/Preconditions', testMatch: /auth\.setup\.ts$/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: env.channel, storageState: env.authFile },
      dependencies: ['setup'],
    },
  ],
});
