import { caseTitle, test, expect } from '../Preconditions/utils/test-case';
import type { AssetRecord } from '../Preconditions/fixtures/auth.fixture';
import type { AssetsPage } from '../Preconditions/pages/assets.page';
import { fieldWarnings, saveForm } from '../Preconditions/utils/form-observation';

async function verifyRejectedAllocation(p: AssetsPage, item: AssetRecord, field: 'assigned_to_employee_id' | 'assign_images') {
    item.allocated = true;
    const saved = await saveForm(p.page, p.allocationForm, [field]);
    const warnings = fieldWarnings(saved, field);
    const row = await p.find(item);
    await expect(row).toHaveCount(1);
    await expect(row).toHaveAttribute('data-instance-id', item.id!);
    const status = (await row.locator('td').nth(3).innerText()).trim();
    if (status === 'Available' && warnings.length) item.allocated = false;
    const info = test.info();
    await info.attach('allocation-validation-observation', { contentType: 'application/json',
        body: JSON.stringify({ serial: item.serial, field, warnings, status, saved }, null, 2) });
    if (status === 'In Use') info.annotations.push({ type: 'website-defect',
        description: `Horilla đã cấp phát tài sản dù thiếu ${field === 'assign_images' ? 'ảnh bàn giao' : 'người nhận'}. Đúng Serial No. chuyển sang In Use.` });
    expect(status, 'An invalid allocation must leave the owned asset available').toBe('Available');
    expect(warnings, `Missing ${field} must show its own validation message`).not.toHaveLength(0);
}
test(caseTitle('AST-V2-28', 'Cấp phát tài sản có ảnh bàn giao', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.allocation();
    await expect(p.row(item.serial)).toContainText('Daniel Nguyen');
    await p.find(item);
    await expect(p.row(item.serial).locator('td').nth(3)).toHaveText('In Use');
});
test(caseTitle('AST-V2-29', 'Allocation thiếu Assigned To', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.asset();
    await p.openAllocate();
    await p.fillAllocation(item, '', true);
    await verifyRejectedAllocation(p, item, 'assigned_to_employee_id');
});
test(caseTitle('AST-V2-30', 'Allocation thiếu ảnh bàn giao', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.asset();
    await p.openAllocate();
    await p.fillAllocation(item, 'Daniel Nguyen (NTI0002)', false);
    await verifyRejectedAllocation(p, item, 'assign_images');
});
test(caseTitle('AST-V2-31', 'Tài sản In Use không thể cấp phát lại', { write: true }), async ({ data, assetsPage: p }) => {
    const assigned = await data.allocation();
    const available = await data.asset();
    await p.openAllocate();
    const options = await p.allocationForm.locator('[name="asset_id"] option').allTextContents();
    expect(options.some(s => s.includes(assigned.serial))).toBe(false);
    expect(options.some(s => s.includes(available.serial))).toBe(true);
});
test(caseTitle('AST-V2-32', 'Return Healthy và tài sản sẵn sàng cấp phát lại', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.returned('Healthy');
    await p.history(item);
    await expect(p.row(item.serial)).toContainText('Healthy');
    await p.find(item);
    await expect(p.row(item.serial).locator('td').nth(3)).toHaveText('Available');
    await p.openAllocate();
    expect((await p.allocationForm.locator('[name="asset_id"] option').allTextContents()).some(s => s.includes(item.serial))).toBe(true);
});
test(caseTitle('AST-V2-33', 'Return Major damage được lưu vào lịch sử', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.returned('Major damage');
    await p.history(item);
    await expect(p.row(item.serial)).toHaveCount(1);
    await expect(p.row(item.serial)).toContainText('Major damage');
});
test(caseTitle('AST-V2-34', 'Asset History liên kết đúng người và Serial', { write: true }), async ({ data, assetsPage: p }) => {
    const item = await data.returned();
    await p.history(item);
    await expect(p.row(item.serial)).toHaveCount(1);
    await expect(p.row(item.serial)).toContainText('Daniel Nguyen');
    await expect(p.row(item.serial)).toContainText('Healthy');
});
test(caseTitle('AST-V2-35', 'Assigned By mặc định là Admin hiện tại', { smoke: true }), async ({ assetsPage: p }) => {
    await p.openAllocate();
    await expect(p.allocationForm.locator('[name="assigned_by_employee_id"] option:checked')).toHaveText('Adam Admin');
    await p.closeModal();
});
