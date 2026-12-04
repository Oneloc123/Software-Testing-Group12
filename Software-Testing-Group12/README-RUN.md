# Horilla Playwright Test Suite

## 1. Setup
1. Install Node.js 20 or newer.
2. On Windows, run `SETUP-Windows.cmd` or follow the manual steps below.
3. Copy `.env.example` to `.env` and update the real Horilla account credentials. Do not share `.env`.
4. In the project directory, run `npm install`, then `npx playwright install chromium`.

## 2. Check and run
- List all discovered tests: `npm run test:list`
- Run all suites: `npm test`
- Run the Lai Thi Hoa and Tran Buu Loc suites: `npm run test:lai-thi-hoa` / `npm run test:tran-buu-loc`
- Run Doan Ngoc Anh: `npm run test:doan-ngoc-anh`
- Run Dang Hoai Nam: `npm run test:dang-hoai-nam`
- Run Nguyen Dinh Hieu: `npm run test:nguyen-dinh-hieu`
- Open the HTML report: `npm run report`

## 3. Notes
- The default configuration runs Chromium sequentially to reduce collisions on the shared demo website.
- For a visible browser, set `HEADLESS=false` in `.env`.
- Some permission test cases need a real regular-employee account in `EMP_USER` and `EMP_PASS`; cases may be skipped or fail their explicit prerequisite check when that account is not configured.
- The Horilla demo website and its test data must be available. Configuration fixes cannot guarantee that every functional assertion passes if the website data, permissions, or credentials differ.
- Saved browser session files are generated at runtime and are intentionally not included.

## 4. Thay đổi độ bền (lần chỉnh này)
- `tsconfig.json`: bật `resolveJsonModule` để `tsc --noEmit` không còn báo lỗi import JSON (suite Đặng Hoài Nam).
- Suite Nguyễn Đình Hiếu: mọi `waitForLoadState('networkidle')` đều có timeout 10s và `.catch` (Horilla polling thông báo nên có thể không bao giờ "idle"); `waitForURL` sau đăng nhập dùng `waitUntil: 'domcontentloaded'` thay vì chờ sự kiện `load`.
- Suite Lại Thị Hòa (leave-requests): `waitForURL` sau đăng nhập dùng `domcontentloaded`.
- Nếu cần dừng giữa chừng, đừng Ctrl+C trong lúc test đang chạy: lỗi "Test ended" / "Target page ... closed" trong report cũ là do bị ngắt, không phải lỗi code.
