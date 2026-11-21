import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';

export const BASE_URL = process.env.HORILLA_BASE_URL || 'https://hr.demo.horilla.com';
export const LOGIN_URL = new URL('/login/', BASE_URL).href;
export const LEAVE_REQUESTS_URL = new URL('/leave/request-view/', BASE_URL).href;
export const MY_LEAVE_REQUESTS_URL = new URL('/leave/user-request-view/', BASE_URL).href;
export const WAIT = 15000;

export const admin = {
    username: process.env.HORILLA_USERNAME || 'admin',
    password: process.env.HORILLA_PASSWORD || 'admin',
};

export const restrictedEmployee = {
    username: process.env.HORILLA_RESTRICTED_USERNAME || '',
    password: process.env.HORILLA_RESTRICTED_PASSWORD || '',
    name: process.env.HORILLA_RESTRICTED_EMPLOYEE_NAME || '',
};

export const restrictedManager = {
    username: process.env.HORILLA_RESTRICTED_MANAGER_USERNAME || '',
    password: process.env.HORILLA_RESTRICTED_MANAGER_PASSWORD || '',
};

export const LEAVE_CFG = {
    employeeA: process.env.HORILLA_LEAVE_EMPLOYEE_A || 'Emily Carter',
    employeeB: process.env.HORILLA_LEAVE_EMPLOYEE_B || 'Priya Raman',
    leaveType: process.env.HORILLA_LEAVE_TYPE || 'Annual Leave',
    unassignedType: process.env.HORILLA_LEAVE_UNASSIGNED_TYPE || 'QA Restricted Type',
    oneDayEmployee: process.env.HORILLA_LEAVE_ONE_DAY_EMPLOYEE || '',
    oneDayType: process.env.HORILLA_LEAVE_ONE_DAY_TYPE || '',
    clashEnabled: process.env.HORILLA_LEAVE_CLASH_ENABLED === '1',
    protectedHistoryEmployee: process.env.HORILLA_LEAVE_PROTECTED_EMPLOYEE || '',
    protectedHistoryDate: process.env.HORILLA_LEAVE_PROTECTED_DATE || '',
    otherTeamEmployee: process.env.HORILLA_LEAVE_OTHER_TEAM_EMPLOYEE || '',
};

export function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function pickWorkday(offsetWorkdays = 1, baseDateStr = '2026-11-23') {
    return addWorkdays(baseDateStr, offsetWorkdays);
}

export function nextWorkday(isoDate) {
    return addWorkdays(isoDate, 1);
}

export function addWorkdays(isoDate, count = 1) {
    const date = new Date(`${isoDate}T00:00:00Z`);
    let remaining = count;
    while (remaining > 0) {
        date.setUTCDate(date.getUTCDate() + 1);
        const day = date.getUTCDay();
        if (day !== 0 && day !== 6) remaining -= 1;
    }
    return date.toISOString().slice(0, 10);
}

export function formatDateVariants(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthsLong = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return [
        isoDate,
        `${dd}/${mm}/${y}`,
        `${mm}/${dd}/${y}`,
        `${dd}-${mm}-${y}`,
        `${monthsShort[m - 1]}. ${d}, ${y}`,
        `${monthsShort[m - 1]} ${d}, ${y}`,
        `${monthsShort[m - 1]} ${dd}, ${y}`,
        `${monthsLong[m - 1]} ${d}, ${y}`,
    ];
}

export async function captureEvidence(page, testInfo, stepLabel) {
    await testInfo.attach(`${testInfo.title} - ${stepLabel}`, {
        body: await page.screenshot({ fullPage: true, timeout: 5000 }),
        contentType: 'image/png',
    });
}

export async function attachFinalScreenshot(page, testInfo) {
    if (page.isClosed()) return;
    try {
        await testInfo.attach(`Result - ${testInfo.title}`, {
            body: await page.screenshot({ fullPage: true, timeout: 5000 }),
            contentType: 'image/png',
        });
    } catch {
        // Playwright vẫn giữ ảnh lỗi và trace theo cấu hình.
    }
}

export async function signIn(page, { username, password } = admin) {
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded' });
    await page.getByRole('textbox', { name: 'Username' }).fill(username);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/dashboard/**', { timeout: 30000 });
}

export function activeModal(page) {
    return page
        .locator('dialog:visible, #genericModal:visible, .oh-modal--show:visible, .modal.show:visible, [role="dialog"]:visible')
        .last();
}

export function leaveRows(page) {
    return page.locator(
        '#view-container tbody tr:visible, .oh-sticky-table__tbody .oh-sticky-table__tr:visible, table tbody tr:visible'
    );
}

export function searchInput(page) {
    return page
        .getByRole('textbox', { name: 'Search Input' })
        .or(page.getByRole('textbox', { name: /Search/i }))
        .or(page.locator('input[name="search"]:visible, input[placeholder*="Search" i]:visible'))
        .first();
}

export async function openLeaveRequests(page) {
    await page.goto(LEAVE_REQUESTS_URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/leave\/request-view\//, { timeout: WAIT });
    const ready = leaveRows(page)
        .first()
        .or(page.getByText(/No records found|No leave requests|Nothing to show/i).first())
        .or(page.getByText('Create', { exact: true }).first());
    await expect(ready.first()).toBeVisible({ timeout: WAIT });
}

export async function openMyLeaveRequests(page) {
    await page.goto(MY_LEAVE_REQUESTS_URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/leave\/user-request-view\//, { timeout: WAIT });
}

export async function waitForLeaveListUpdate(page, action) {
    const responsePromise = page
        .waitForResponse(
            (res) => res.url().includes('/leave/') && res.status() < 400,
            { timeout: 6000 }
        )
        .catch(() => null);
    await action();
    await responsePromise;
}

export async function clearFilters(page) {
    const hasFilterBanner = await page.getByText(/Filters:/i).first().isVisible().catch(() => false);
    const input = searchInput(page);
    const hasSearchText = (await input.isVisible().catch(() => false))
        ? Boolean((await input.inputValue()).trim())
        : false;

    if (!hasFilterBanner && !hasSearchText) return;
    await openLeaveRequests(page);
}

export async function searchLeaveRequests(page, keyword) {
    const input = searchInput(page);
    await expect(input).toBeVisible({ timeout: WAIT });
    await input.fill(keyword);
    await waitForLeaveListUpdate(page, () => input.press('Enter'));
}

async function setSelectValueWithChange(select, value) {
    await select.selectOption(value, { force: true });
    await select.evaluate((el) => {
        if (window.jQuery) {
            window.jQuery(el).trigger('change');
        } else {
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
}

export async function selectDropdown(page, scope, fieldName, labelOrValue, { waitForOption = false } = {}) {
    const select = scope.locator(`select[name="${fieldName}"]`).first();
    await expect(select).toBeAttached({ timeout: WAIT });

    const findOption = async () =>
        select.evaluate((el, target) => {
            const currentValue = el.value;
            if (!target) {
                return { found: true, alreadySelected: currentValue === '', value: '', label: '' };
            }
            const norm = target.trim().toLowerCase();
            const opts = Array.from(el.options).map((o) => ({
                value: o.value,
                label: o.textContent.trim(),
            }));
            const match =
                opts.find((o) => o.value.toLowerCase() === norm) ||
                opts.find((o) => o.label.toLowerCase() === norm) ||
                opts.find((o) => o.label.toLowerCase().includes(norm));

            return {
                found: Boolean(match),
                alreadySelected: Boolean(match && currentValue === match.value),
                value: match?.value ?? null,
                label: match?.label ?? target,
            };
        }, labelOrValue);

    if (waitForOption && labelOrValue) {
        await expect
            .poll(async () => (await findOption()).found, { timeout: WAIT, intervals: [200, 300, 500] })
            .toBe(true);
    }

    const resolved = await findOption();
    if (resolved.alreadySelected) return;

    const select2Trigger = select
        .locator('xpath=following-sibling::span[contains(@class, "select2")][1]//span[contains(@class, "select2-selection")]')
        .first();

    if (labelOrValue && (await select2Trigger.isVisible({ timeout: 2000 }).catch(() => false))) {
        const openResults = page.locator(
            '.select2-container--open .select2-results__option:not(.select2-results__message):not(.loading-results):visible'
        );

        for (let attempt = 0; attempt < 2; attempt++) {
            await select2Trigger.click();
            const opened = await openResults.first().isVisible({ timeout: 2000 }).catch(() => false);
            if (!opened) continue;

            const targetText = resolved.label || labelOrValue;
            const pattern = new RegExp(escapeRegex(targetText), 'i');
            let option = openResults.filter({ hasText: pattern }).first();

            if (!(await option.isVisible({ timeout: 1000 }).catch(() => false))) {
                const searchField = page.locator('.select2-container--open .select2-search__field:visible').first();
                if (await searchField.isVisible({ timeout: 1000 }).catch(() => false)) {
                    await searchField.fill(targetText);
                    option = openResults.filter({ hasText: pattern }).first();
                }
            }

            if (await option.isVisible({ timeout: 2000 }).catch(() => false)) {
                await option.click({ timeout: 5000 });
                return;
            }
            await page.keyboard.press('Escape');
            break;
        }
    }

    const latest = await findOption();
    if (!labelOrValue) {
        await setSelectValueWithChange(select, { value: '' }).catch(() => {});
    } else if (latest.value !== null) {
        await setSelectValueWithChange(select, latest.value);
    } else {
        throw new Error(`Không tìm thấy lựa chọn "${labelOrValue}" trong select[name="${fieldName}"]`);
    }
}

export async function openCreateLeaveModal(page) {
    const createBtn = page
        .getByRole('button', { name: /^Create$/i })
        .or(page.getByRole('link', { name: /^Create$/i }))
        .or(page.locator('[hx-get*="request-creation"]:visible'))
        .or(page.getByText('Create', { exact: true }))
        .first();
    await expect(createBtn).toBeVisible({ timeout: WAIT });
    await createBtn.click();

    const modal = activeModal(page);
    await expect(modal.locator('input[name="start_date"]')).toBeVisible({ timeout: WAIT });
    return modal;
}

export async function fillLeaveForm(
    page,
    modal,
    {
        employee,
        leaveType,
        startDate,
        startBreakdown = 'full_day',
        endDate,
        endBreakdown = 'full_day',
        reason,
    }
) {
    if (employee !== undefined) {
        const empSelect = modal.locator('select[name="employee_id"]');
        if (await empSelect.count()) {
            const prevEmpVal = await empSelect.inputValue();
            await selectDropdown(page, modal, 'employee_id', employee);
            const nextEmpVal = await empSelect.inputValue();

            if (prevEmpVal !== nextEmpVal) {
                await page
                    .waitForResponse(
                        (res) => /\/leave\/.*(type|alloc|avail|balance|get-)/i.test(res.url()) && res.status() < 400,
                        { timeout: 3000 }
                    )
                    .catch(() => null);
                await expect
                    .poll(
                        () => modal.locator('select[name="leave_type_id"] option').count(),
                        { timeout: WAIT, intervals: [150, 250, 400] }
                    )
                    .toBeGreaterThan(1);
            }
        }
    }

    if (leaveType !== undefined) {
        await selectDropdown(page, modal, 'leave_type_id', leaveType, { waitForOption: Boolean(leaveType) });
    }

    if (startDate !== undefined) {
        await modal.locator('input[name="start_date"]').fill(startDate);
    }

    if (startBreakdown !== undefined) {
        const startBreakEl = modal.locator('select[name="start_date_breakdown"]');
        if (await startBreakEl.count()) {
            await selectDropdown(page, modal, 'start_date_breakdown', startBreakdown);
        }
    }

    if (endDate !== undefined) {
        await modal.locator('input[name="end_date"]').fill(endDate);
    }

    if (endBreakdown !== undefined) {
        const endBreakEl = modal.locator('select[name="end_date_breakdown"]');
        if (await endBreakEl.count()) {
            await selectDropdown(page, modal, 'end_date_breakdown', endBreakdown);
        }
    }

    if (reason !== undefined) {
        const desc = modal.locator('textarea[name="description"], input[name="description"]').first();
        if (await desc.isVisible().catch(() => false)) {
            await desc.fill(reason);
        }
    }

    if (leaveType) {
        const ltVal = await modal.locator('select[name="leave_type_id"]').inputValue();
        if (!ltVal) {
            await selectDropdown(page, modal, 'leave_type_id', leaveType, { waitForOption: true });
        }
    }
}

export function modalSubmitButton(modal) {
    return modal
        .locator('button:visible')
        .filter({ hasText: /^\s*(Save|Submit|Apply|Create)\s*$/i })
        .or(modal.locator('input[type="submit"]:visible'))
        .last();
}

export function modalCloseButton(modal) {
    return modal
        .locator(
            '.oh-modal__close:visible, button[aria-label="Close"]:visible, button[data-dismiss="modal"]:visible, button[data-bs-dismiss="modal"]:visible, h2 ~ button:visible'
        )
        .or(modal.locator('button:visible').filter({ hasText: /^\s*(Close|Cancel)\s*$/i }))
        .first();
}

export async function createLeaveFixture(
    page,
    {
        employee = LEAVE_CFG.employeeA,
        leaveType = LEAVE_CFG.leaveType,
        startDate = pickWorkday(Math.floor(Math.random() * 25) + 5),
        endDate,
        startBreakdown = 'full_day',
        endBreakdown = 'full_day',
        reason,
        avoidHoliday = true,
        avoidOverlap = true,
    } = {}
) {
    const id = randomUUID().slice(0, 6);
    let currentStart = startDate;
    let currentEnd = endDate || startDate;
    const finalReason = reason || `QA_LEAVE_${id}`;

    const modal = await openCreateLeaveModal(page);
    await fillLeaveForm(page, modal, {
        employee,
        leaveType,
        startDate: currentStart,
        startBreakdown,
        endDate: currentEnd,
        endBreakdown,
        reason: finalReason,
    });

    const maxAttempts = avoidHoliday || avoidOverlap ? 15 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (avoidHoliday) {
            const holidayWarning = modal.locator('text=/company holiday/i').first();
            if (await holidayWarning.isVisible({ timeout: 400 }).catch(() => false)) {
                currentStart = nextWorkday(currentStart);
                currentEnd = nextWorkday(currentEnd);
                await modal.locator('input[name="start_date"]').fill(currentStart);
                await modal.locator('input[name="end_date"]').fill(currentEnd);
                continue;
            }
        }

        await modalSubmitButton(modal).click();
        const closed = await modal.isHidden({ timeout: 4000 }).catch(() => false);
        if (closed) break;

        if (avoidOverlap) {
            const conflictError = modal
                .locator('text=/already|overlap|exist|conflict|holiday/i')
                .first();
            if (await conflictError.isVisible({ timeout: 1000 }).catch(() => false)) {
                currentStart = nextWorkday(currentStart);
                currentEnd = nextWorkday(currentEnd);
                await modal.locator('input[name="start_date"]').fill(currentStart);
                await modal.locator('input[name="end_date"]').fill(currentEnd);
                continue;
            }
        }
        break;
    }

    await expect(modal).toBeHidden({ timeout: WAIT });

    const row = await findLeaveRow(page, { employee, startDate: currentStart, leaveType });
    return { id, employee, leaveType, startDate: currentStart, endDate: currentEnd, reason: finalReason, row };
}

export async function findLeaveRow(page, { employee, startDate, leaveType, status } = {}) {
    await clearFilters(page);
    if (employee) {
        await searchLeaveRequests(page, employee);
    }

    let locator = leaveRows(page);
    if (employee) locator = locator.filter({ hasText: employee });
    if (leaveType) locator = locator.filter({ hasText: leaveType });
    if (status) locator = locator.filter({ hasText: new RegExp(escapeRegex(status), 'i') });

    if (startDate) {
        const formattedVariants = formatDateVariants(startDate);
        const datePattern = new RegExp(formattedVariants.map(escapeRegex).join('|'), 'i');
        locator = locator.filter({ hasText: datePattern });
    }

    await expect(locator.first()).toBeVisible({ timeout: WAIT });
    return locator.first();
}

export async function openLeaveDetails(page, row) {
    const viewBtn = row
        .locator('[hx-get*="one-request-view"], [hx-get*="request-view-details"], a[title="View"], button[title="View"]')
        .first();
    if (await viewBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await viewBtn.click();
    } else {
        const cells = row.locator('td, .oh-sticky-table__td');
        const targetCell = (await cells.count()) > 1 ? cells.nth(1) : cells.first();
        await targetCell.click();
    }
    const modal = activeModal(page);
    await expect(modal).toBeVisible({ timeout: WAIT });
    await expect.poll(async () => (await modal.innerText()).trim().length, { timeout: WAIT }).toBeGreaterThan(10);
    return modal;
}

export async function openLeaveEdit(page, row) {
    const editBtn = row
        .getByRole('button', { name: /^Edit$/i })
        .or(row.getByRole('link', { name: /^Edit$/i }))
        .or(row.locator('button[title="Edit"], a[title="Edit"], [hx-get*="request-update"]'))
        .first();
    await expect(editBtn).toBeVisible({ timeout: WAIT });
    await editBtn.click();

    const modal = activeModal(page);
    await expect(modal.locator('input[name="start_date"]')).toBeVisible({ timeout: WAIT });
    return modal;
}

async function clickAndConfirm(page, targetLocator, { confirm = true } = {}) {
    let nativeDialogHandled = false;
    const onDialog = async (dialog) => {
        nativeDialogHandled = true;
        if (confirm) await dialog.accept();
        else await dialog.dismiss();
    };

    page.on('dialog', onDialog);
    try {
        await expect(targetLocator).toBeVisible({ timeout: WAIT });
        await targetLocator.click();

        const deleteModal = page.locator('#deleteConfirmation:visible');
        const swalAction = page.locator(confirm ? '.swal2-confirm:visible' : '.swal2-cancel:visible').first();
        const modalAction = page
            .locator('dialog:visible, #genericModal:visible, #confirmModal:visible, .oh-modal--show:visible, .modal.show:visible, [role="dialog"]:visible')
            .locator('button:visible, a:visible')
            .filter({
                hasText: confirm
                    ? /^\s*(Confirm|Yes|Approve|OK|Proceed|Delete)\s*$/i
                    : /^\s*(Cancel|No|Close)\s*$/i,
            })
            .last();

        const detected = await Promise.race([
            deleteModal.waitFor({ state: 'visible', timeout: 3500 }).then(() => 'deleteModal'),
            swalAction.waitFor({ state: 'visible', timeout: 3500 }).then(() => 'swal'),
            modalAction.waitFor({ state: 'visible', timeout: 3500 }).then(() => 'modal'),
            new Promise((resolve) => setTimeout(() => resolve('none'), 1800)),
        ]).catch(() => 'none');

        if (nativeDialogHandled) return;

        if (detected === 'deleteModal') {
            if (!confirm) {
                const cancelBtn = deleteModal
                    .locator('button:visible')
                    .filter({ hasText: /^\s*(Cancel|No|Close)\s*$/i })
                    .first();
                if (await cancelBtn.isVisible().catch(() => false)) {
                    await cancelBtn.click();
                } else {
                    await page.keyboard.press('Escape');
                }
                await expect(deleteModal).toHaveCount(0, { timeout: WAIT });
                return;
            }
            const summary = deleteModal.getByText('Summary', { exact: true });
            if (await summary.isVisible({ timeout: 2000 }).catch(() => false)) {
                await summary.click();
            }
            for (const label of [
                'I have took manual action for the protected records',
                "I acknowledge, I won't be able to revert this",
                'Confirming to delete the related and protected records',
            ]) {
                const cb = deleteModal.getByLabel(label, { exact: true });
                if (await cb.isVisible({ timeout: 1500 }).catch(() => false)) {
                    await cb.check();
                }
            }
            const confirmDeleteBtn = deleteModal.locator('#deleteConfirmBtn');
            await expect(confirmDeleteBtn).toBeEnabled({ timeout: WAIT });
            await confirmDeleteBtn.click();
            await expect(deleteModal).toHaveCount(0, { timeout: WAIT });
            return;
        }

        if (detected === 'swal') {
            await swalAction.click();
            await expect(page.locator('.swal2-container:visible')).toHaveCount(0, { timeout: WAIT });
            return;
        }

        if (detected === 'modal') {
            await modalAction.click();
        }
    } finally {
        page.off('dialog', onDialog);
    }
}

export async function confirmPromptIfPresent(page, { confirm = true } = {}) {
    const swalAction = page.locator(confirm ? '.swal2-confirm:visible' : '.swal2-cancel:visible').first();
    if (await swalAction.isVisible({ timeout: 2000 }).catch(() => false)) {
        await swalAction.click();
        return;
    }
    const modalAction = page
        .locator('dialog:visible, #genericModal:visible, #confirmModal:visible, .oh-modal--show:visible, .modal.show:visible')
        .locator('button:visible, a:visible')
        .filter({ hasText: confirm ? /^\s*(Confirm|Yes|Approve|OK|Proceed)\s*$/i : /^\s*(Cancel|No|Close)\s*$/i })
        .last();
    if (await modalAction.isVisible({ timeout: 2000 }).catch(() => false)) {
        await modalAction.click();
    }
}

export async function approveLeaveRow(page, row, { expectApproved = true } = {}) {
    const approveBtn = row
        .locator('a:has(img[alt="Approve"]), button:has(img[alt="Approve"]), [title*="Approve" i]')
        .or(row.getByRole('link', { name: 'Approve' }))
        .or(row.getByAltText('Approve'))
        .first();

    await waitForLeaveListUpdate(page, () => clickAndConfirm(page, approveBtn, { confirm: true }));

    if (expectApproved) {
        await expect(row).toContainText(/Approved/i, { timeout: WAIT });
    }
}

export async function rejectLeaveRow(page, row, reason = 'Insufficient coverage') {
    const rejectBtn = row
        .locator('[title="Reject"], a:has(img[alt="Reject"]), button:has(img[alt="Reject"])')
        .or(row.getByAltText('Reject'))
        .first();

    await expect(rejectBtn).toBeVisible({ timeout: WAIT });

    let nativeHandled = false;
    const onDialog = async (dialog) => {
        nativeHandled = true;
        await dialog.accept();
    };
    page.on('dialog', onDialog);

    try {
        await rejectBtn.click();
        if (nativeHandled) return;

        const modal = activeModal(page);
        if (await modal.isVisible({ timeout: 3000 }).catch(() => false)) {
            const reasonField = modal.locator('textarea[name="reason"], input[name="reason"], textarea').first();
            if (await reasonField.isVisible({ timeout: 2000 }).catch(() => false)) {
                await reasonField.fill(reason);
            }
            const submitBtn = modal
                .locator('button:visible')
                .filter({ hasText: /^\s*(Reject|Confirm|Save|Submit)\s*$/i })
                .or(modal.locator('button[type="submit"]:visible, input[type="submit"]:visible'))
                .last();
            await waitForLeaveListUpdate(page, () => submitBtn.click());
            await expect(modal).toBeHidden({ timeout: WAIT });
        } else {
            await confirmPromptIfPresent(page, { confirm: true });
        }
    } finally {
        page.off('dialog', onDialog);
    }
}

export async function deleteLeaveRow(page, row, { confirm = true } = {}) {
    const deleteBtn = row
        .getByRole('button', { name: /^Delete$/i })
        .or(row.getByRole('link', { name: /^Delete$/i }))
        .or(row.locator('button[title="Delete"], a[title="Delete"], [hx-get*="request-delete"], [hx-get*="generic-delete"]'))
        .first();

    await expect(deleteBtn).toBeVisible({ timeout: WAIT });
    await clickAndConfirm(page, deleteBtn, { confirm });
}

export async function safeCleanupLeave(page, fixture) {
    try {
        await openLeaveRequests(page);
        const row = await findLeaveRow(page, {
            employee: fixture.employee,
            startDate: fixture.startDate,
            leaveType: fixture.leaveType,
        });
        const deleteBtn = row
            .getByRole('button', { name: /^Delete$/i })
            .or(row.locator('button[title="Delete"], a[title="Delete"], [hx-get*="request-delete"], [hx-get*="generic-delete"]'))
            .first();
        if ((await deleteBtn.count()) === 0 || (await deleteBtn.isDisabled().catch(() => false))) {
            return;
        }
        await clickAndConfirm(page, deleteBtn, { confirm: true });
    } catch {
    }
}