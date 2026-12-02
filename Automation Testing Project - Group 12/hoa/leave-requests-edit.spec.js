import { test, expect } from '@playwright/test';
import { createRecordedContext, closeRecordedContext } from './helpers/recorded-context.js';
import {
    WAIT,
    LEAVE_REQUESTS_URL,
    LEAVE_CFG,
    admin,
    restrictedEmployee,
    pickWorkday,
    nextWorkday,
    addWorkdays,
    signIn,
    openLeaveRequests,
    openMyLeaveRequests,
    createLeaveFixture,
    findLeaveRow,
    openLeaveDetails,
    openLeaveEdit,
    fillLeaveForm,
    modalSubmitButton,
    modalCloseButton,
    approveLeaveRow,
    safeCleanupLeave,
    captureEvidence,
    attachFinalScreenshot,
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

test('LEAVE_REQ_Edit_89: Change dates of pending request', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(66),
        reason: 'QA_EDIT_89',
    });

    try {
        const extendedEnd = nextWorkday(fixture.endDate);
        const modal = await openLeaveEdit(page, fixture.row);
        await modal.locator('input[name="end_date"]').fill(extendedEnd);
        await captureEvidence(page, testInfo, `01 - Kéo dài End Date thành ${extendedEnd} trên modal Edit`);

        await modalSubmitButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });
        await page.reload({ waitUntil: 'domcontentloaded' });

        const updatedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(updatedRow).toContainText(/\b2(\.0)?\b/);
        await expect(updatedRow).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_90: Update leave reason', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(69),
        reason: 'Initial personal reason',
    });

    try {
        const modal = await openLeaveEdit(page, fixture.row);
        await fillLeaveForm(page, modal, { reason: 'Medical appointment' });
        await captureEvidence(page, testInfo, '01 - Cập nhật Reason thành Medical appointment');

        await modalSubmitButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });

        const updatedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        const detail = await openLeaveDetails(page, updatedRow);
        await expect(detail).toContainText('Medical appointment');
        await expect(detail).toContainText(fixture.leaveType);
        await expect(detail).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_91: Switch pending request to half day', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(71),
        startBreakdown: 'full_day',
        endBreakdown: 'full_day',
        reason: 'QA_EDIT_91_HALF',
    });

    try {
        await expect(fixture.row).toContainText(/\b1(\.0)?\b/);

        const modal = await openLeaveEdit(page, fixture.row);
        await fillLeaveForm(page, modal, {
            startBreakdown: 'first_half',
            endBreakdown: 'first_half',
        });
        await captureEvidence(page, testInfo, '01 - Chuyển từ Full Day sang First Half (0.5 ngày)');

        await modalSubmitButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });
        await page.reload({ waitUntil: 'domcontentloaded' });

        const updatedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(updatedRow).toContainText(/0\.5/);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_92: Reject reversed dates during edit', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(73),
        reason: 'QA_EDIT_92_REVERSED',
    });

    try {
        const modal = await openLeaveEdit(page, fixture.row);
        await fillLeaveForm(page, modal, {
            startDate: '2026-11-12',
            endDate: '2026-11-10',
        });

        await modalSubmitButton(modal).click();
        await expect(modal).toBeVisible();
        await captureEvidence(page, testInfo, '01 - Từ chối ngày đảo ngược 2026-11-12 đến 2026-11-10 khi Edit');
        await modalCloseButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });

        const unchangedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(unchangedRow).toContainText(/\b1(\.0)?\b/);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Access_93: Prevent employee edit after approval', async ({ page, browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password || !restrictedEmployee.name,
        'Cần cấu hình tài khoản và họ tên nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD / EMPLOYEE_NAME).'
    );

    const fixture = await createLeaveFixture(page, {
        employee: restrictedEmployee.name,
        startDate: pickWorkday(75),
        reason: 'QA_ACCESS_93_APPROVED',
    });

    try {
        await approveLeaveRow(page, fixture.row);

        const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
        try {
            const empPage = await context.newPage();
            await signIn(empPage, restrictedEmployee);
            await openMyLeaveRequests(empPage);

            const myRow = await findLeaveRow(empPage, { startDate: fixture.startDate, status: 'Approved' });
            const editBtn = myRow.getByRole('button', { name: /^Edit$/i }).or(myRow.locator('a[title="Edit"]:visible')).first();
            const blocked = (await editBtn.count()) === 0 || (await editBtn.isDisabled().catch(() => false));
            expect(blocked, 'Nhân viên không được phép sửa đơn đã Approved').toBe(true);
            await captureEvidence(empPage, testInfo, '01 - Nhân viên không thể sửa đơn đã Approved');
        } finally {
            await closeRecordedContext(context, testInfo, 'employee-edit-approved');
        }
    } finally {
        await openLeaveRequests(page);
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_94: Reject extending request beyond available balance', async ({ page }, testInfo) => {
    test.skip(
        !LEAVE_CFG.oneDayEmployee || !LEAVE_CFG.oneDayType,
        'Cần cấu hình nhân viên có đúng 1 ngày phép khả dụng (HORILLA_LEAVE_ONE_DAY_EMPLOYEE / HORILLA_LEAVE_ONE_DAY_TYPE).'
    );

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.oneDayEmployee,
        leaveType: LEAVE_CFG.oneDayType,
        startDate: pickWorkday(77),
        reason: 'QA_EDIT_94_OVERBALANCE',
    });

    try {
        const overLimitEnd = addWorkdays(fixture.startDate, 4); // 5 ngày làm việc
        const modal = await openLeaveEdit(page, fixture.row);
        await modal.locator('input[name="end_date"]').fill(overLimitEnd);
        await modalSubmitButton(modal).click();

        await expect(modal).toBeVisible();
        await captureEvidence(page, testInfo, '01 - Chặn mở rộng từ 1 ngày lên 5 ngày vượt quá số phép còn lại');
        await modalCloseButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });

        const unchanged = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(unchanged).toContainText(/\b1(\.0)?\b/);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_95: Reject date change that overlaps approved leave', async ({ page }, testInfo) => {
    const approved = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(83),
        reason: 'QA_EDIT_95_APPROVED',
    });
    const pending = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(85),
        reason: 'QA_EDIT_95_PENDING',
    });

    try {
        await approveLeaveRow(page, approved.row);

        const pendingRow = await findLeaveRow(page, { employee: pending.employee, startDate: pending.startDate });
        const modal = await openLeaveEdit(page, pendingRow);
        await fillLeaveForm(page, modal, {
            startDate: approved.startDate,
            endDate: approved.startDate,
        });
        await modalSubmitButton(modal).click();

        await expect(modal).toBeVisible();
        await expect(modal.locator('.errorlist, .oh-alert--danger, .text-danger').first()).toBeVisible({ timeout: WAIT });
        await captureEvidence(page, testInfo, '01 - Chặn đổi ngày đơn Requested trùng lên đơn Approved');
        await modalCloseButton(modal).click();
    } finally {
        await safeCleanupLeave(page, pending);
        await safeCleanupLeave(page, approved);
    }
});

test('LEAVE_REQ_Edit_96: Cancel editing leave reason', async ({ page }, testInfo) => {
    const originalReason = 'QA_ORIGINAL_REASON_96';
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(87),
        reason: originalReason,
    });

    try {
        const modal = await openLeaveEdit(page, fixture.row);
        await fillLeaveForm(page, modal, { reason: 'QA_NOT_SAVED' });
        await captureEvidence(page, testInfo, '01 - Nhập nháp QA_NOT_SAVED trước khi hủy Edit');

        await modalCloseButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });
        await page.reload({ waitUntil: 'domcontentloaded' });

        const rowAfter = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        const detail = await openLeaveDetails(page, rowAfter);
        await expect(detail).toContainText(originalReason);
        await expect(detail).not.toContainText('QA_NOT_SAVED');
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Access_97: Reject editing leave of another employee', async ({ page, browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password,
        'Cần cấu hình tài khoản nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD).'
    );

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(89),
        reason: 'QA_ACCESS_97_OTHER_EMP',
    });

    const editHxGet = await fixture.row
        .locator('[hx-get*="request-update"]')
        .first()
        .getAttribute('hx-get')
        .catch(() => null);

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const empPage = await context.newPage();
        await signIn(empPage, restrictedEmployee);

        if (editHxGet) {
            const directEditUrl = new URL(editHxGet, LEAVE_REQUESTS_URL).href;
            const resp = await empPage.request.get(directEditUrl, {
                headers: { 'HX-Request': 'true' },
                maxRedirects: 0,
            });
            const body = await resp.text();
            expect(
                [302, 401, 403].includes(resp.status()) || /permission|denied|unauthorized/i.test(body),
                'Nhân viên thường phải bị từ chối khi gọi URL sửa đơn của người khác'
            ).toBe(true);
        }
        await captureEvidence(empPage, testInfo, '01 - Chặn nhân viên sửa đơn của nhân viên khác');
    } finally {
        await closeRecordedContext(context, testInfo, 'cross-employee-edit');
        await openLeaveRequests(page);
        const detail = await openLeaveDetails(page, await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate }));
        await expect(detail).toContainText('QA_ACCESS_97_OTHER_EMP');
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Edit_98: Validate half-day to full-day duration boundary', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(91),
        startBreakdown: 'first_half',
        endBreakdown: 'first_half',
        reason: 'QA_EDIT_98_BOUNDARY',
    });

    try {
        await expect(fixture.row).toContainText(/0\.5/);

        const modal = await openLeaveEdit(page, fixture.row);
        await fillLeaveForm(page, modal, {
            startBreakdown: 'full_day',
            endBreakdown: 'full_day',
        });
        await captureEvidence(page, testInfo, '01 - Đổi từ Half Day (0.5) sang Full Day (1.0)');

        await modalSubmitButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });
        await page.reload({ waitUntil: 'domcontentloaded' });

        const updatedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(updatedRow).toContainText(/\b1(\.0)?\b/);
        await expect(updatedRow).not.toContainText(/0\.5|1\.5/);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});