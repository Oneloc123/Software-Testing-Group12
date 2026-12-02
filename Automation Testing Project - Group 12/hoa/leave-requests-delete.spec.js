import { test, expect } from '@playwright/test';
import { createRecordedContext, closeRecordedContext } from './helpers/recorded-context.js';
import {
    WAIT,
    LEAVE_REQUESTS_URL,
    LEAVE_CFG,
    admin,
    restrictedEmployee,
    pickWorkday,
    signIn,
    openLeaveRequests,
    createLeaveFixture,
    findLeaveRow,
    rejectLeaveRow,
    deleteLeaveRow,
    leaveRows,
    clearFilters,
    searchLeaveRequests,
    safeCleanupLeave,
    captureEvidence,
    attachFinalScreenshot,
    formatDateVariants,
    escapeRegex,
} from './helpers/leave-requests.js';

test.use({ screenshot: 'only-on-failure', trace: 'retain-on-failure' });
test.setTimeout(120000);

test.beforeEach(async ({ page }) => {
    await signIn(page, admin);
    await openLeaveRequests(page);
});

test.afterEach(async ({ page }, testInfo) => {
    await attachFinalScreenshot(page, testInfo);
});

test('LEAVE_REQ_Cancel_99: Cancel a pending leave request', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(93),
        reason: 'QA_CANCEL_99',
    });

    try {
        await expect(fixture.row).toContainText(/Requested/i);
        await rejectLeaveRow(page, fixture.row, 'QA Cancel Pending Request');

        await page.reload({ waitUntil: 'domcontentloaded' });
        const rowAfter = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(rowAfter).toContainText(/Cancelled|Rejected/i);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ phép chuyển sang trạng thái Cancelled/Rejected');
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Delete_100: Delete a disposable leave request without dependencies', async ({ page }, testInfo) => {
    const target = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(95),
        reason: 'QA_DEL_100_TARGET',
    });
    const control = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(97),
        reason: 'QA_DEL_100_CONTROL',
    });

    try {
        const targetRow = await findLeaveRow(page, { employee: target.employee, startDate: target.startDate });
        await captureEvidence(page, testInfo, '01 - Trước khi xóa đơn mục tiêu');
        await deleteLeaveRow(page, targetRow, { confirm: true });

        await page.reload({ waitUntil: 'domcontentloaded' });
        await clearFilters(page);
        await searchLeaveRequests(page, target.employee);

        const datePattern = new RegExp(formatDateVariants(target.startDate).map(escapeRegex).join('|'), 'i');
        const deletedMatches = leaveRows(page).filter({ hasText: target.employee }).filter({ hasText: datePattern });
        await expect(deletedMatches).toHaveCount(0, { timeout: WAIT });

        const controlRow = await findLeaveRow(page, { employee: control.employee, startDate: control.startDate });
        await expect(controlRow).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, control);
    }
});

test('LEAVE_REQ_Access_101: Block unauthorized leave deletion', async ({ page, browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password,
        'Cần cấu hình tài khoản nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD).'
    );

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(99),
        reason: 'QA_ACCESS_101_PROTECTED',
    });

    const deleteAttr =
        (await fixture.row.locator('[hx-get*="request-delete"], [hx-get*="generic-delete"]').first().getAttribute('hx-get').catch(() => null)) ||
        (await fixture.row.locator('[href*="request-delete"]').first().getAttribute('href').catch(() => null));

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const empPage = await context.newPage();
        await signIn(empPage, restrictedEmployee);
        await empPage.goto(LEAVE_REQUESTS_URL, { waitUntil: 'domcontentloaded' });

        if (deleteAttr) {
            const directDelUrl = new URL(deleteAttr, LEAVE_REQUESTS_URL).href;
            const resp = await empPage.request.get(directDelUrl, {
                headers: { 'HX-Request': 'true' },
                maxRedirects: 0,
            });
            const body = await resp.text();
            expect(
                [302, 401, 403].includes(resp.status()) || /permission|denied|unauthorized/i.test(body),
                'Tài khoản nhân viên thường phải bị từ chối khi xóa đơn của người khác'
            ).toBe(true);
        }
        await captureEvidence(empPage, testInfo, '01 - Chặn tài khoản nhân viên thường xóa đơn của người khác');
    } finally {
        await closeRecordedContext(context, testInfo, 'restricted-delete');
        await openLeaveRequests(page);
        await expect(await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate })).toBeVisible({ timeout: WAIT });
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Delete_102: Cancel deletion of pending leave request', async ({ page }, testInfo) => {
    const target = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(101),
        reason: 'QA_DEL_CANCEL_102',
    });
    const control = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(103),
        reason: 'QA_DEL_CANCEL_102_CTRL',
    });

    try {
        const targetRow = await findLeaveRow(page, { employee: target.employee, startDate: target.startDate });
        await deleteLeaveRow(page, targetRow, { confirm: false });
        await page.reload({ waitUntil: 'domcontentloaded' });

        await expect(await findLeaveRow(page, { employee: target.employee, startDate: target.startDate })).toContainText(/Requested/i);
        await expect(await findLeaveRow(page, { employee: control.employee, startDate: control.startDate })).toContainText(/Requested/i);
        await captureEvidence(page, testInfo, '01 - Cả đơn mục tiêu và đơn đối chứng đều còn nguyên sau khi Cancel');
    } finally {
        await safeCleanupLeave(page, target);
        await safeCleanupLeave(page, control);
    }
});

test('LEAVE_REQ_Delete_103: Protect historical approved leave from deletion', async ({ page }, testInfo) => {
    test.skip(
        !LEAVE_CFG.protectedHistoryEmployee || !LEAVE_CFG.protectedHistoryDate,
        'Cần đơn Approved đã liên kết bảng lương/chấm công (HORILLA_LEAVE_PROTECTED_EMPLOYEE / HORILLA_LEAVE_PROTECTED_DATE).'
    );

    const protectedRow = await findLeaveRow(page, {
        employee: LEAVE_CFG.protectedHistoryEmployee,
        startDate: LEAVE_CFG.protectedHistoryDate,
        status: 'Approved',
    });

    const deleteBtn = protectedRow
        .getByRole('button', { name: /^Delete$/i })
        .or(protectedRow.locator('[hx-get*="request-delete"], [hx-get*="generic-delete"], [href*="request-delete"], [title="Delete"]'))
        .first();

    if ((await deleteBtn.count()) === 0 || (await deleteBtn.isDisabled().catch(() => false))) {
        await captureEvidence(page, testInfo, '01 - Nút Delete bị ẩn hoặc khóa trên đơn lịch sử đã chốt');
        return;
    }

    await deleteBtn.click();
    const deleteModal = page.locator('#deleteConfirmation:visible');
    if (await deleteModal.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(deleteModal.locator('#deleteConfirmBtn:visible:enabled')).toHaveCount(0);
        await captureEvidence(page, testInfo, '01 - Chặn xác nhận xóa đơn lịch sử được bảo vệ');
        await page.keyboard.press('Escape');
    }

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(
        await findLeaveRow(page, {
            employee: LEAVE_CFG.protectedHistoryEmployee,
            startDate: LEAVE_CFG.protectedHistoryDate,
            status: 'Approved',
        })
    ).toBeVisible({ timeout: WAIT });
});

test('LEAVE_REQ_Delete_104: Reject repeated deletion of same leave record', async ({ page }, testInfo) => {
    const target = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(105),
        reason: 'QA_DEL_REPEAT_104',
    });
    const control = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(107),
        reason: 'QA_DEL_REPEAT_104_CTRL',
    });

    try {
        const targetRow = await findLeaveRow(page, { employee: target.employee, startDate: target.startDate });
        const deleteAttr =
            (await targetRow.locator('[hx-get*="request-delete"], [hx-get*="generic-delete"]').first().getAttribute('hx-get').catch(() => null)) ||
            (await targetRow.locator('[href*="request-delete"]').first().getAttribute('href').catch(() => null));

        // Lần 1: Xóa thành công
        await deleteLeaveRow(page, targetRow, { confirm: true });

        if (deleteAttr) {
            const staleUrl = new URL(deleteAttr, LEAVE_REQUESTS_URL).href;
            const retryResp = await page.request.get(staleUrl, {
                headers: { 'HX-Request': 'true' },
                maxRedirects: 0,
            });
            expect(retryResp.status(), 'Xóa lặp lại không được gây lỗi server 5xx').toBeLessThan(500);
        }

        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(await findLeaveRow(page, { employee: control.employee, startDate: control.startDate })).toContainText(/Requested/i);
        await captureEvidence(page, testInfo, '01 - Xóa lặp bản ghi cũ an toàn, đơn đối chứng không bị ảnh hưởng');
    } finally {
        await safeCleanupLeave(page, control);
    }
});