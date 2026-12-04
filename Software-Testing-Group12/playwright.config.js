// @ts-check

const path = require('node:path');
const { defineConfig, devices } = require('@playwright/test');

require('dotenv').config({
    path: path.resolve(__dirname, '.env')
});

const baseURL =
    process.env.HORILLA_BASE_URL ||
    process.env.BASE_URL ||
    'https://hr.demo.horilla.com';

process.env.BASE_URL = process.env.BASE_URL || baseURL;
process.env.HORILLA_BASE_URL =
    process.env.HORILLA_BASE_URL || baseURL;

const headless = process.env.HEADLESS !== 'false';

/** @type {import('@playwright/test').PlaywrightTestConfig['use']} */
const sharedUse = {
    ...devices['Desktop Chrome'],
    baseURL,
    headless,
    actionTimeout: 15000,
    navigationTimeout: 45000,

    // Ghi lại trace khi test thất bại
    trace: 'retain-on-failure',

    // Chụp ảnh khi test thất bại
    screenshot: 'on',

    // RECORD VIDEO TRONG TẤT CẢ CÁC TEST
    video: 'on',

    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh'
};

module.exports = defineConfig({
    testDir: './tests',

    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: Number(process.env.RETRIES || 0),
    workers: 1,

    timeout: 90000,

    expect: {
        timeout: 12000
    },

    outputDir: 'reports/test-results',

    reporter: [
        ['list'],
        [
            'html',
            {
                outputFolder: 'reports/playwright-report',
                open: 'never'
            }
        ]
    ],

    projects: [
        {
            name: 'chromium-lai-buu',
            testMatch: [
                '**/23130111_LaiThiHoa/**/*.spec.js',
                '**/23130175_TranBuuLoc/**/*.spec.js'
            ],
            use: { ...sharedUse }
        },
        {
            name: 'chromium-doan',
            testMatch: '**/23130175_DoanNgocAnh/**/*.spec.js',
            use: { ...sharedUse }
        },
        {
            name: 'dang-auth',
            testMatch:
                '**/23130197_DangHoaiNam/Preconditions/auth.setup.ts',
            use: { ...sharedUse }
        },
        {
            name: 'chromium-dang',
            testMatch: '**/23130197_DangHoaiNam/**/*.spec.ts',
            dependencies: ['dang-auth'],
            use: {
                ...sharedUse,
                storageState: 'playwright/.auth/admin.json'
            }
        },
        {
            name: 'hieu-auth',
            testMatch:
                '**/23130197_NguyenDinhHieu/auth.setup.ts',
            use: { ...sharedUse }
        },
        {
            name: 'chromium-hieu',
            testMatch: '**/23130197_NguyenDinhHieu/*.spec.ts',
            dependencies: ['hieu-auth'],
            use: {
                ...sharedUse,
                storageState: '.auth/admin.json'
            }
        }
    ]
});