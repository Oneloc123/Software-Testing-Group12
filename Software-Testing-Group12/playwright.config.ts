import { defineConfig, devices } from '@playwright/test';
import { env } from './test-scripts/23130197_DangHoaiNam/Preconditions/config/env.config';
import { results, html } from './test-scripts/23130197_DangHoaiNam/Preconditions/config/project-paths.cjs';

const inventoryOnly = process.env.GROUP12_INVENTORY === '1';
if (inventoryOnly && !process.argv.includes('--list')) {
  throw new Error('GROUP12_INVENTORY=1 can only be used with --list.');
}

const sharedDemo = new URL(env.baseURL).hostname === 'hr.demo.horilla.com';
const excludedTests = [
  /\bXSS\b|_XSS_/i,
  ...(sharedDemo ? [
    /EMP_MGT_Action_16\b/,
    /PAY_ALLOW_Create_(09|10)\b/,
    /PAY_ALLOW_(Delete_38|Access_36)\b/,
    /TC_Projects_18\b/,
    /TC_TicketsConfig_(08|10)\b/,
  ] : []),
];

process.env.RUN_ID ||= `CK${Date.now().toString(36)}`;
if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(process.env.RUN_ID)) throw new Error('RUN_ID must be a simple identifier, never a path.');
export default defineConfig({
  testDir: './test-scripts',
  timeout: 150_000, expect: { timeout: 20_000 },
  fullyParallel: false, workers: env.workers, retries: env.retries,
  forbidOnly: !!process.env.CI, globalTimeout: 180 * 60_000,
  grepInvert: inventoryOnly ? undefined : excludedTests,
  outputDir: `${results}/${process.env.RUN_ID}`,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${html}/${process.env.RUN_ID}`, open: 'never' }],
    ['json', { outputFile: `${results}/${process.env.RUN_ID}/playwright-results.json` }],
    ['junit', { outputFile: `${results}/${process.env.RUN_ID}/junit.xml` }],
    ['./test-scripts/23130197_DangHoaiNam/Preconditions/reporting/case-reporter.ts'],
    ['./scripts/group-evidence-reporter.cjs'],
  ],
  use: {
    baseURL: env.baseURL, channel: env.channel, headless: env.headless,
    viewport: { width: 1440, height: 1000 }, actionTimeout: 20_000, navigationTimeout: 40_000,
    timezoneId: env.timezone, locale: 'en-US', screenshot: 'on',
    video: process.env.GROUP12_VIDEO === 'off' ? 'off' : { mode: 'on', size: { width: 1440, height: 1000 } },
    trace: 'retain-on-failure', ignoreHTTPSErrors: false,
  },
  projects: [
    { name: 'setup', testDir: './test-scripts/23130197_DangHoaiNam/Preconditions', testMatch: /auth\.setup\.ts$/ },
    {
      name: 'nam', testDir: './test-scripts/23130197_DangHoaiNam',
      testMatch: /\.spec\.ts$/, testIgnore: ['**/Preconditions/**', '**/defect/**'],
      use: { ...devices['Desktop Chrome'], channel: env.channel, viewport: { width: 1440, height: 1000 }, storageState: env.authFile },
      dependencies: ['setup'],
    },
    { name: 'loc', testDir: './test-scripts/23130175_TranBuuLoc', testMatch: /\.spec\.js$/ },
    { name: 'hoa', testDir: './test-scripts/23130111_LaiThiHoa', testMatch: /\.spec\.js$/ },
    { name: 'hieu-setup', testDir: './test-scripts/23130107_NguyenDinhHieu', testMatch: /auth\.setup\.js$/ },
    {
      name: 'hieu', testDir: './test-scripts/23130107_NguyenDinhHieu', testMatch: /\.spec\.js$/,
      dependencies: ['hieu-setup'], use: { storageState: '.auth/admin.json' },
    },
    {
      name: 'anh', testDir: './test-scripts/23130017_DoanNgocAnh', testMatch: /\.spec\.js$/,
      dependencies: ['setup'], use: { storageState: env.authFile },
    },
  ],
});
