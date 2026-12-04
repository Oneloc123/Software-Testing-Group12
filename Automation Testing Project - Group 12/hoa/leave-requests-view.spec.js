import { test, expect } from '@playwright/test';
import { createRecordedContext, closeRecordedContext } from './helpers/recorded-context.js';
import {
    WAIT,
    LEAVE_REQUESTS_URL,
    LEAVE_CFG,
    admin,
    restrictedEmployee,
    restrictedManager,
    pickWorkday,
    signIn,
    openLeaveRequests,
    clearFilters,
    searchLeaveRequests,
    leaveRows,
    modalCloseButton,
    createLeaveFixture,
    findLeaveRow,
    openLeaveDetails,
    approveLeaveRow,
    rejectLeaveRow,
    selectDropdown,
    confirmPromptIfPresent,
    waitForLeaveListUpdate,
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

test('LEAVE_REQ_List_61: Display leave requests and statuses', async ({ page }, testInfo) => {
    const reqPending = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(2),
        reason: 'QA_LIST_61_PENDING',
    });
    const reqApproved = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(4),
        reason: 'QA_LIST_61_APPROVED',
    });

    try {
        await approveLeaveRow(page, reqApproved.row);

        const pendingRow = await findLeaveRow(page, { employee: reqPending.employee, startDate: reqPending.startDate });
        await expect(pendingRow).toContainText(reqPending.leaveType);
        await expect(pendingRow).toContainText(/Requested/i);

        const approvedRow = await findLeaveRow(page, { employee: reqApproved.employee, startDate: reqApproved.startDate });
        await expect(approvedRow).toContainText(reqApproved.leaveType);
        await expect(approvedRow).toContainText(/Approved/i);

        await captureEvidence(page, testInfo, '01 - Danh sách Leave Requests hiển thị Requested và Approved');

        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(await findLeaveRow(page, { employee: reqPending.employee, startDate: reqPending.startDate })).toContainText(/Requested/i);
        await expect(await findLeaveRow(page, { employee: reqApproved.employee, startDate: reqApproved.startDate })).toContainText(/Approved/i);
    } finally {
        await safeCleanupLeave(page, reqPending);
        await safeCleanupLeave(page, reqApproved);
    }
});

test('LEAVE_REQ_View_62: Open leave request details', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(6),
        reason: 'QA_VIEW_62_REASON',
    });

    try {
        const modal = await openLeaveDetails(page, fixture.row);
        await expect(modal).toContainText(fixture.employee);
        await expect(modal).toContainText(fixture.leaveType);
        await expect(modal).toContainText('QA_VIEW_62_REASON');
        await expect(modal).toContainText(/Requested/i);

        await captureEvidence(page, testInfo, '01 - Chi tiết Leave Request hiển thị đầy đủ thông tin');

        await modalCloseButton(modal).click();
        await expect(modal).toBeHidden({ timeout: WAIT });

        const reopened = await openLeaveDetails(
            page,
            await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate })
        );
        await expect(reopened).toContainText('QA_VIEW_62_REASON');
        await expect(reopened).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_View_63: Display leave clash information', async ({ page }, testInfo) => {
    test.skip(!LEAVE_CFG.clashEnabled, 'Cần bật Leave Clash detection cho cùng team và đặt HORILLA_LEAVE_CLASH_ENABLED=1.');

    const overlapDate = '2026-11-10';
    const controlDate = pickWorkday(8);

    const overlapA = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: overlapDate,
        reason: 'QA_CLASH_63_A',
        avoidOverlap: false,
    });
    const overlapB = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: overlapDate,
        reason: 'QA_CLASH_63_B',
        avoidOverlap: false,
    });
    const controlReq = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: controlDate,
        reason: 'QA_CLASH_63_CONTROL',
    });

    try {
        const rowA = await findLeaveRow(page, { employee: overlapA.employee, startDate: overlapDate });
        const clashBadge = rowA.locator('[data-target*="clash"], .oh-badge--warning, [title*="clash" i], a:has-text("1"), a:has-text("2")').first();
        await expect(clashBadge).toBeVisible({ timeout: WAIT });
        await captureEvidence(page, testInfo, '01 - Leave Clash hiển thị trên đơn trùng ngày 2026-11-10');

        const controlRow = await findLeaveRow(page, { employee: controlReq.employee, startDate: controlDate });
        await expect(controlRow.locator('[title*="clash" i]')).toHaveCount(0);
    } finally {
        await safeCleanupLeave(page, overlapA);
        await safeCleanupLeave(page, overlapB);
        await safeCleanupLeave(page, controlReq);
    }
});

test('LEAVE_REQ_Filter_64: Filter leave requests by status and employee', async ({ page }, testInfo) => {
    const a1 = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeA, startDate: pickWorkday(10), reason: 'QA_F64_A1' });
    const a2 = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeA, startDate: pickWorkday(12), reason: 'QA_F64_A2' });
    const b1 = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeB, startDate: pickWorkday(14), reason: 'QA_F64_B1' });

    try {
        await approveLeaveRow(page, a2.row);
        await clearFilters(page);

        const filterBtn = page.getByRole('button', { name: /Filter/i }).first();
        const applyBtn = page.getByRole('button', { name: /^Apply$/i }).first();

        // Bước 1: Lọc Status = Requested
        await filterBtn.click();
        await expect(applyBtn).toBeVisible({ timeout: WAIT });
        await selectDropdown(page, page, 'status', 'requested');
        await waitForLeaveListUpdate(page, () => applyBtn.click());

        await expect(leaveRows(page).filter({ hasText: LEAVE_CFG.employeeA }).filter({ hasText: /Requested/i }).first()).toBeVisible({ timeout: WAIT });
        await expect(leaveRows(page).filter({ hasText: LEAVE_CFG.employeeB }).filter({ hasText: /Requested/i }).first()).toBeVisible({ timeout: WAIT });
        await expect(leaveRows(page).filter({ hasText: /\bApproved\b/i })).toHaveCount(0);
        await captureEvidence(page, testInfo, '01 - Lọc Status = Requested (gồm A1 và B1, loại A2)');

        // Bước 2: Giữ Status = Requested và thêm lọc theo nhân viên A
        await filterBtn.click();
        await expect(applyBtn).toBeVisible({ timeout: WAIT });
        await page.getByRole('textbox', { name: 'Name or Badge ID' }).fill(LEAVE_CFG.employeeA);
        await waitForLeaveListUpdate(page, () => applyBtn.click());

        await expect
            .poll(async () => {
                const texts = await leaveRows(page).allInnerTexts();
                return texts.length > 0 && texts.every((t) => t.includes(LEAVE_CFG.employeeA) && /Requested/i.test(t));
            }, { timeout: WAIT })
            .toBe(true);
        await captureEvidence(page, testInfo, '02 - Kết hợp Status = Requested và Employee = A (chỉ còn A1)');

        // Bước 3: Xóa bộ lọc và xác nhận cả A1, A2, B1 quay lại đúng trạng thái
        await filterBtn.click();
        await page.getByRole('button', { name: /^Clear all$/i }).click();
        await waitForLeaveListUpdate(page, () => applyBtn.click());

        await expect(await findLeaveRow(page, { employee: a1.employee, startDate: a1.startDate })).toContainText(/Requested/i);
        await expect(await findLeaveRow(page, { employee: a2.employee, startDate: a2.startDate })).toContainText(/Approved/i);
        await expect(await findLeaveRow(page, { employee: b1.employee, startDate: b1.startDate })).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, a1);
        await safeCleanupLeave(page, a2);
        await safeCleanupLeave(page, b1);
    }
});

test('LEAVE_REQ_Approve_65: Approve a pending request', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(16),
        reason: 'QA_APPROVE_65',
    });

    try {
        await expect(fixture.row).toContainText(/Requested/i);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ phép đang ở trạng thái Requested');

        await approveLeaveRow(page, fixture.row);
        await page.reload({ waitUntil: 'domcontentloaded' });

        const updatedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(updatedRow).toContainText(/Approved/i);
        await expect(updatedRow).toContainText(fixture.leaveType);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Reject_66: Reject a pending request', async ({ page }, testInfo) => {
    const target = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(18),
        reason: 'QA_REJECT_66_TARGET',
    });
    const control = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(19),
        reason: 'QA_REJECT_66_CONTROL',
    });

    try {
        await rejectLeaveRow(page, target.row, 'Insufficient coverage');
        await page.reload({ waitUntil: 'domcontentloaded' });

        const rejectedRow = await findLeaveRow(page, { employee: target.employee, startDate: target.startDate });
        await expect(rejectedRow).toContainText(/Rejected/i);
        await captureEvidence(page, testInfo, '01 - Đơn nghỉ phép chuyển sang Rejected');

        const detailModal = await openLeaveDetails(page, rejectedRow);
        await expect(detailModal).toContainText(/Rejected/i);
        if (await detailModal.getByText(/Insufficient coverage/i).isVisible({ timeout: 2000 }).catch(() => false)) {
            await expect(detailModal).toContainText('Insufficient coverage');
        }
        await modalCloseButton(detailModal).click();

        const controlRow = await findLeaveRow(page, { employee: control.employee, startDate: control.startDate });
        await expect(controlRow).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, target);
        await safeCleanupLeave(page, control);
    }
});

test('LEAVE_REQ_Access_67: Restrict approval to authorized managers', async ({ page, browser }, testInfo) => {
    test.skip(
        !restrictedEmployee.username || !restrictedEmployee.password,
        'Cần cấu hình tài khoản nhân viên thường (HORILLA_RESTRICTED_USERNAME / PASSWORD).'
    );

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeB,
        startDate: pickWorkday(21),
        reason: 'QA_ACCESS_67',
    });

    const approveHref = await fixture.row
        .locator('[href*="request-approve"], [hx-get*="request-approve"], [hx-post*="request-approve"]')
        .first()
        .getAttribute('href')
        .catch(() => null);

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const empPage = await context.newPage();
        await signIn(empPage, restrictedEmployee);
        await empPage.goto(LEAVE_REQUESTS_URL, { waitUntil: 'domcontentloaded' });

        const approveControls = empPage.locator('[href*="request-approve"]:visible, a:has(img[alt="Approve"]):visible');
        await expect(approveControls).toHaveCount(0);

        if (approveHref && approveHref !== '#') {
            const directUrl = new URL(approveHref, LEAVE_REQUESTS_URL).href;
            const resp = await empPage.request.get(directUrl, { maxRedirects: 0 });
            expect([302, 401, 403]).toContain(resp.status());
        }
        await captureEvidence(empPage, testInfo, '01 - Nhân viên thường không có nút Approve và bị chặn URL trực tiếp');
    } finally {
        await closeRecordedContext(context, testInfo, 'restricted-employee');
        await openLeaveRequests(page);
        const unchangedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(unchangedRow).toContainText(/Requested/i);
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Approve_68: Reject approving request twice', async ({ page }, testInfo) => {
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.employeeA,
        startDate: pickWorkday(23),
        reason: 'QA_DOUBLE_APPROVE_68',
    });

    try {
        await approveLeaveRow(page, fixture.row);
        await page.reload({ waitUntil: 'domcontentloaded' });

        const approvedRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(approvedRow).toContainText(/Approved/i);

        const activeApproveBtn = approvedRow.locator(
            'a[href*="request-approve"]:not(.oh-btn--disabled):visible, button[title="Approve"]:enabled:visible'
        );
        if ((await activeApproveBtn.count()) > 0) {
            await activeApproveBtn.first().click();
            await confirmPromptIfPresent(page, { confirm: true });
        }

        await page.reload({ waitUntil: 'domcontentloaded' });
        const afterRow = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(afterRow).toContainText(/Approved/i);
        await captureEvidence(page, testInfo, '01 - Đơn đã Approved không bị duyệt lặp lần hai');
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Approve_69: Bulk approve only selected requests', async ({ page }, testInfo) => {
    const req1 = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeA, startDate: pickWorkday(25), reason: 'QA_BULK_69_1' });
    const req2 = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeA, startDate: pickWorkday(27), reason: 'QA_BULK_69_2' });
    const control = await createLeaveFixture(page, { employee: LEAVE_CFG.employeeB, startDate: pickWorkday(29), reason: 'QA_BULK_69_CTRL' });

    try {
        await clearFilters(page);
        await searchLeaveRequests(page, LEAVE_CFG.employeeA);

        const row1 = leaveRows(page).filter({ hasText: req1.employee }).filter({ hasText: req1.startDate }).first();
        const row2 = leaveRows(page).filter({ hasText: req2.employee }).filter({ hasText: req2.startDate }).first();
        await expect(row1).toBeVisible({ timeout: WAIT });
        await expect(row2).toBeVisible({ timeout: WAIT });

        await row1.getByRole('checkbox', { name: 'Select Row' }).check();
        await row2.getByRole('checkbox', { name: 'Select Row' }).check();

        await page.getByRole('button', { name: /Actions/i }).first().click();
        const bulkApprove = page
            .locator('#bulkApprove:visible, a:visible, button:visible')
            .filter({ hasText: /^\s*(Bulk\s*)?Approve(\s*Requests?)?\s*$/i })
            .first();
        await expect(bulkApprove).toBeVisible({ timeout: WAIT });
        await captureEvidence(page, testInfo, '01 - Đã chọn đúng 2 đơn cần Bulk Approve');

        await waitForLeaveListUpdate(page, async () => {
            await bulkApprove.click();
            await confirmPromptIfPresent(page, { confirm: true });
        });

        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(await findLeaveRow(page, { employee: req1.employee, startDate: req1.startDate })).toContainText(/Approved/i);
        await expect(await findLeaveRow(page, { employee: req2.employee, startDate: req2.startDate })).toContainText(/Approved/i);
        await expect(await findLeaveRow(page, { employee: control.employee, startDate: control.startDate })).toContainText(/Requested/i);
    } finally {
        await safeCleanupLeave(page, req1);
        await safeCleanupLeave(page, req2);
        await safeCleanupLeave(page, control);
    }
});

test('LEAVE_REQ_Approve_70: Reject approval with insufficient balance at decision time', async ({ page }, testInfo) => {
    test.skip(
        !LEAVE_CFG.oneDayEmployee || !LEAVE_CFG.oneDayType,
        'Cần cấu hình nhân viên có số phép khả dụng = 1 ngày (HORILLA_LEAVE_ONE_DAY_EMPLOYEE / HORILLA_LEAVE_ONE_DAY_TYPE).'
    );

    const startDate = pickWorkday(31);
    const endDate = pickWorkday(32);
    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.oneDayEmployee,
        leaveType: LEAVE_CFG.oneDayType,
        startDate,
        endDate,
        reason: 'QA_INSUFFICIENT_APPROVE_70',
    });

    try {
        await approveLeaveRow(page, fixture.row, { expectApproved: false });
        const errorAlert = page.locator('.oh-alert--danger:visible, .oh-alert--warning:visible, .errorlist:visible').first();
        await expect(errorAlert).toBeVisible({ timeout: WAIT });
        await captureEvidence(page, testInfo, '01 - Chặn duyệt khi số phép không đủ');

        await page.reload({ waitUntil: 'domcontentloaded' });
        const rowAfter = await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate });
        await expect(rowAfter).not.toContainText(/Approved/i);
    } finally {
        await safeCleanupLeave(page, fixture);
    }
});

test('LEAVE_REQ_Access_72: Prevent decision on another manager team request', async ({ page, browser }, testInfo) => {
    test.skip(
        !restrictedManager.username || !restrictedManager.password || !LEAVE_CFG.otherTeamEmployee,
        'Cần cấu hình tài khoản Manager giới hạn team (HORILLA_RESTRICTED_MANAGER_USERNAME / PASSWORD) và HORILLA_LEAVE_OTHER_TEAM_EMPLOYEE.'
    );

    const fixture = await createLeaveFixture(page, {
        employee: LEAVE_CFG.otherTeamEmployee,
        startDate: pickWorkday(34),
        reason: 'QA_OTHER_TEAM_72',
    });

    const context = await createRecordedContext(browser, testInfo, { storageState: { cookies: [], origins: [] } });
    try {
        const mgrPage = await context.newPage();
        await signIn(mgrPage, restrictedManager);
        await openLeaveRequests(mgrPage);

        const leakedRows = leaveRows(mgrPage).filter({ hasText: LEAVE_CFG.otherTeamEmployee });
        if ((await leakedRows.count()) > 0) {
            await expect(leakedRows.first().locator('a:has(img[alt="Approve"]):visible, button[title="Approve"]:visible')).toHaveCount(0);
        }
        await captureEvidence(mgrPage, testInfo, '01 - Manager team khác không thể duyệt đơn ngoài phạm vi');
    } finally {
        await closeRecordedContext(context, testInfo, 'restricted-manager');
        await openLeaveRequests(page);
        await expect(await findLeaveRow(page, { employee: fixture.employee, startDate: fixture.startDate })).toContainText(/Requested/i);
        await safeCleanupLeave(page, fixture);
    }
});