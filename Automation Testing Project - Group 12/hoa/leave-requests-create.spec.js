import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { createRecordedContext, closeRecordedContext } from './helpers/recorded-context.js';
import {
    WAIT,
    LEAVE_CFG,
    admin,
    restrictedEmployee,
    pickWorkday,
    signIn,
    openLeaveRequests,
    openMyLeaveRequests,
    openCreateLeaveModal,
    fillLeaveForm,
    modalSubmitButton,
    modalCloseButton,
    createLeaveFixture,
    findLeaveRow,
    openLeaveDetails,
    approveLeaveRow,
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

test('LEAVE_REQ_Create_73: Submit one-day leave request', async ({ page }, testInfo) => {
    const reason = 'Personal appointment';
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: pickWorkday(36),
        startBreakdown: 'full_day',
        endBreakdown: 'full_day',
        reason,
    });

    try {
        await expect(fixture.row).toContainText(LEAVE_CFG.employeeA);
        await expect(fixture.row).toContainText(LEAVE_CFG.leaveType);
        await expect(fixture.row).toContainText(/\b1(\.0)?\b/);
        await expect(fixture.row).toContainText(/Requested/i);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ 1 ngày được tạo với Status = Requested');

        await page.reload({ waitUntil: 'domcontentloaded' });
        const persistedRow = await findLeaveRow(page, { employee: LEAVE_CFG.employeeA, startDate: fixture.startDate });
        const detailModal = await openLeaveDetails(page, persistedRow);
        await expect(detailModal).toContainText(reason);
        await expect(detailModal).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Create_74: Submit multi-day leave request', async ({ page }, testInfo) => {
    const startDate = pickWorkday(38);
    const endDate = pickWorkday(40); // 3 ngày làm việc liên tiếp

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate,
        endDate,
        reason: 'QA_MULTIDAY_74',
    });

    try {
        await expect(fixture.row).toContainText(LEAVE_CFG.employeeA);
        await expect(fixture.row).toContainText(/\b3(\.0)?\b/);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ nhiều ngày tính đúng 3 ngày làm việc');

        const detailModal = await openLeaveDetails(page, fixture.row);
        await expect(detailModal).toContainText('QA_MULTIDAY_74');
        await expect(detailModal).toContainText(/\b3(\.0)?\b/);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Create_75: Submit half-day request', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: pickWorkday(43),
        startBreakdown: 'first_half',
        endBreakdown: 'first_half',
        reason: 'QA_HALFDAY_75',
    });

    try {
        await expect(fixture.row).toContainText(/0\.5/);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ nửa ngày hiển thị 0.5 ngày');

        const detailModal = await openLeaveDetails(page, fixture.row);
        await expect(detailModal).toContainText(/0\.5/);
        await expect(detailModal).toContainText(/First Half/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Create_76: Create leave on behalf of employee', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        leaveType: LEAVE_CFG.leaveType,
        startDate: pickWorkday(45),
        reason: 'QA_ON_BEHALF_76',
    });

    try {
        await expect(fixture.row).toContainText(LEAVE_CFG.employeeB);
        await captureEvidence(page, testInfo, `01 - HR tạo đơn hộ đúng cho ${LEAVE_CFG.employeeB}`);

        const detailModal = await openLeaveDetails(page, fixture.row);
        await expect(detailModal).toContainText(LEAVE_CFG.employeeB);
        await expect(detailModal).toContainText('QA_ON_BEHALF_76');
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Create_77: Reject missing required leave type or dates', async ({ page }, testInfo) => {
    const validDate = pickWorkday(47);

    // Run A: Thiếu Leave Type
    let modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: '',
        startDate: validDate,
        endDate: validDate,
        reason: 'QA_MISSING_TYPE_77',
    });
    await modalSubmitButton(modal).click();
    await expect(modal).toBeVisible();
    await captureEvidence(page, testInfo, '01 - Chặn submit khi để trống Leave Type');
    await modalCloseButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    // Run B: Thiếu Start Date
    modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: '',
        endDate: validDate,
        reason: 'QA_MISSING_START_77',
    });
    await modalSubmitButton(modal).click();
    const startInvalid = await modal.locator('input[name="start_date"]').evaluate((el) => !el.checkValidity() || el.value === '');
    expect(startInvalid).toBe(true);
    await expect(modal).toBeVisible();
    await captureEvidence(page, testInfo, '02 - Chặn submit khi để trống Start Date');
    await modalCloseButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    // Run C: Thiếu End Date, sau đó điền lại hợp lệ và kiểm tra lưu thành công
    modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: validDate,
        endDate: '',
        reason: 'QA_MISSING_END_77',
    });
    await modalSubmitButton(modal).click();
    const endInvalid = await modal.locator('input[name="end_date"]').evaluate((el) => !el.checkValidity() || el.value === '');
    expect(endInvalid).toBe(true);
    await expect(modal).toBeVisible();

    await modal.locator('input[name="end_date"]').fill(validDate);
    await modalSubmitButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    await safeCleanupLeave(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: validDate,
    });
});

test('LEAVE_REQ_Create_78: Reject end date before start date', async ({ page }, testInfo) => {
    const modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: '2026-11-12',
        endDate: '2026-11-10',
        reason: 'QA_REVERSED_DATE_78',
    });

    await modalSubmitButton(modal).click();
    await expect(modal).toBeVisible();

    const dateError = modal
        .locator('.errorlist, .invalid-feedback, .oh-alert--danger, .text-danger, :invalid')
        .first();
    await expect(dateError).toBeVisible({ timeout: WAIT });
    await captureEvidence(page, testInfo, '01 - Chặn ngày kết thúc 2026-11-10 trước ngày bắt đầu 2026-11-12');

    // Sửa lại ngày hợp lệ
    const validStart = pickWorkday(49);
    const validEnd = pickWorkday(50);
    await modal.locator('input[name="start_date"]').fill(validStart);
    await modal.locator('input[name="end_date"]').fill(validEnd);
    await modalSubmitButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    await safeCleanupLeave(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: validStart,
    });
});

test('LEAVE_REQ_Create_80: Reject overlapping leave request for same employee', async ({ page }, testInfo) => {
    const existing = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: pickWorkday(52),
        reason: 'QA_OVERLAP_80_EXISTING',
    });

    try {
        await approveLeaveRow(page, existing.row);

        const modal = await openCreateLeaveModal(page);
        await fillLeaveForm(page, modal, {
            employee: LEAVE_CFG.employeeA,
            leaveType: LEAVE_CFG.leaveType,
            startDate: existing.startDate,
            endDate: existing.startDate,
            reason: 'QA_OVERLAP_80_CONFLICT',
        });
        await modalSubmitButton(modal).click();

        await expect(modal).toBeVisible();
        await expect(modal.locator('.errorlist, .oh-alert--danger, .text-danger').first()).toBeVisible({ timeout: WAIT });
        await captureEvidence(page, testInfo, '01 - Chặn tạo đơn nghỉ trùng ngày với đơn đã Approved');
        await modalCloseButton(modal).click();
    } finally {
        await safeCleanupLeave(page, existing);
    }
});

test('LEAVE_REQ_Access_83: Reject request for unassigned leave type', async ({ browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password,
        'Cần cấu hình tài khoản nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD).'
    );

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const empPage = await context.newPage();
        await signIn(empPage, restrictedEmployee);
        await openMyLeaveRequests(empPage);

        const modal = await openCreateLeaveModal(empPage);
        const options = await modal.locator('select[name="leave_type_id"] option').allTextContents();
        const hasRestricted = options.some((o) => o.toLowerCase().includes(LEAVE_CFG.unassignedType.toLowerCase()));
        expect(hasRestricted, `Không được hiển thị loại phép chưa cấp phát: ${LEAVE_CFG.unassignedType}`).toBe(false);
        await captureEvidence(empPage, testInfo, '01 - Dropdown Leave Type không chứa loại phép chưa được gán');
    } finally {
        await closeRecordedContext(context, testInfo, 'unassigned-type');
    }
});

test('LEAVE_REQ_Create_84: Validate leave at and above the available balance', async ({ page }, testInfo) => {
    test.skip(
        !LEAVE_CFG.oneDayEmployee || !LEAVE_CFG.oneDayType,
        'Cần cấu hình nhân viên có đúng 1 ngày phép khả dụng (HORILLA_LEAVE_ONE_DAY_EMPLOYEE / HORILLA_LEAVE_ONE_DAY_TYPE).'
    );

    // 1. Thử 2 ngày -> bị từ chối
    let modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.oneDayEmployee,
        leaveType: LEAVE_CFG.oneDayType,
        startDate: pickWorkday(54),
        endDate: pickWorkday(55),
        reason: 'QA_BAL_84_2DAYS',
    });
    await modalSubmitButton(modal).click();
    await expect(modal).toBeVisible();
    await captureEvidence(page, testInfo, '01 - Từ chối đơn 2 ngày khi số dư chỉ còn 1 ngày');
    await modalCloseButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    // 2. Thử 5 ngày -> bị từ chối
    modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.oneDayEmployee,
        leaveType: LEAVE_CFG.oneDayType,
        startDate: pickWorkday(56),
        endDate: pickWorkday(60),
        reason: 'QA_BAL_84_5DAYS',
    });
    await modalSubmitButton(modal).click();
    await expect(modal).toBeVisible();
    await modalCloseButton(modal).click();
    await expect(modal).toBeHidden({ timeout: WAIT });

    // 3. Thử đúng 1 ngày -> chấp nhận
    const created = await createLeaveFixture(page, {
        employee: LEAVE_CFG.oneDayEmployee,
        leaveType: LEAVE_CFG.oneDayType,
        startDate: pickWorkday(62),
        reason: 'QA_BAL_84_1DAY_OK',
    });
    try {
        await expect(created.row).toContainText(/\b1(\.0)?\b/);
    } finally {
        await safeCleanupLeave(page, created);
    }
});

test('LEAVE_REQ_Create_85: Reject zero-day leave request', async ({ page }, testInfo) => {
    const modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: '2026-11-15', // Chủ nhật -> 0 ngày làm việc
        endDate: '2026-11-15',
        reason: 'QA_ZERO_DAY_85',
    });
    await modalSubmitButton(modal).click();

    await expect(modal).toBeVisible();
    await captureEvidence(page, testInfo, '01 - Chặn tạo đơn nghỉ có số ngày yêu cầu = 0');
});

test('LEAVE_REQ_Create_86: Handle weekends and holidays in leave duration', async ({ page }, testInfo) => {
    // Thứ 6 (2026-12-11) đến Thứ 2 (2026-12-14) -> gồm T7 (12) và CN (13), chỉ tính 2 ngày làm việc
    const startDate = process.env.HORILLA_LEAVE_WEEKEND_START || '2026-12-11';
    const endDate = process.env.HORILLA_LEAVE_WEEKEND_END || '2026-12-14';
    const expectedDays = process.env.HORILLA_LEAVE_WEEKEND_EXPECTED_DAYS || '2';

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        leaveType: LEAVE_CFG.leaveType,
        startDate,
        endDate,
        reason: 'QA_WEEKEND_86',
        avoidHoliday: false,
        avoidOverlap: false,
    });

    try {
        await expect(fixture.row).toContainText(new RegExp(`\\b${expectedDays}(\\.0)?\\b`));
        await captureEvidence(page, testInfo, `01 - Đơn từ ${startDate} đến ${endDate} tính đúng ${expectedDays} ngày làm việc`);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Create_87: Prevent duplicate submission on repeated click', async ({ page }, testInfo) => {
    const id = randomUUID().slice(0, 6);
    const uniqueReason = `QA_DUPLICATE_SUBMIT_${id}`;
    const targetDate = pickWorkday(64);

    const modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: targetDate,
        endDate: targetDate,
        reason: uniqueReason,
    });

    const submitBtn = modalSubmitButton(modal);
    await Promise.allSettled([
        submitBtn.click(),
        submitBtn.click({ force: true, timeout: 1500 }),
    ]);

    await expect(modal).toBeHidden({ timeout: WAIT });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await clearFilters(page);
    await searchLeaveRequests(page, LEAVE_CFG.employeeA);

    const datePattern = new RegExp(formatDateVariants(targetDate).map(escapeRegex).join('|'), 'i');
    const matchingRows = leaveRows(page).filter({ hasText: LEAVE_CFG.employeeA }).filter({ hasText: datePattern });

    let exactCount = 0;
    const total = await matchingRows.count();
    for (let i = 0; i < total; i++) {
        const detail = await openLeaveDetails(page, matchingRows.nth(i));
        const text = await detail.innerText();
        if (text.includes(uniqueReason)) exactCount += 1;
        await modalCloseButton(detail).click();
        await expect(detail).toBeHidden({ timeout: WAIT });
    }
    expect(exactCount, 'Double-click submit chỉ được phép tạo đúng 1 đơn').toBe(1);
    await captureEvidence(page, testInfo, '01 - Xác nhận chỉ có duy nhất 1 đơn sau thao tác nhấn đúp');

    await safeCleanupLeave(page, {
        employee: LEAVE_CFG.employeeA,
        leaveType: LEAVE_CFG.leaveType,
        startDate: targetDate,
    });
});

test('LEAVE_REQ_Access_88: Reject cross-employee request by unauthorized user', async ({ browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password,
        'Cần cấu hình tài khoản nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD).'
    );

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const empPage = await context.newPage();
        await signIn(empPage, restrictedEmployee);
        await openMyLeaveRequests(empPage);

        const modal = await openCreateLeaveModal(empPage);
        const empSelect = modal.locator('select[name="employee_id"]:visible');
        if ((await empSelect.count()) > 0) {
            const options = (await empSelect.locator('option').allTextContents()).map((t) => t.trim()).filter(Boolean);
            expect(options.length, 'Nhân viên thường không được chọn nhân viên khác để tạo đơn hộ').toBeLessThanOrEqual(1);
        }
        await captureEvidence(empPage, testInfo, '01 - Nhân viên thường không thể chọn nhân viên khác khi tạo đơn');
    } finally {
        await closeRecordedContext(context, testInfo, 'cross-employee-create');
    }
});