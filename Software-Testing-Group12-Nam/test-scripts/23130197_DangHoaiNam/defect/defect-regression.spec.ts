import { test, expect, type TestData } from '../Preconditions/fixtures/auth.fixture';
import { localDate, meetingDate } from '../Preconditions/utils/data-generator';
import type { TestInfo, Page, Locator } from '@playwright/test';
import type { CandidatesPage } from '../Preconditions/pages/candidates.page';
import type { AssetsPage } from '../Preconditions/pages/assets.page';
import type { PerformancePage } from '../Preconditions/pages/performance.page';
import { assess, fieldWarnings, observeFormAction, saveForm } from './assessment';

async function chooseFirstSelect2(page: Page, form: Locator, name: string, preferredText?: string) {
  const select = form.locator(`select[name="${name}"]`).first();
  const container = select.locator('xpath=following-sibling::span[contains(@class,"select2-container")]').first();
  await container.click();
  const search = page.locator('.select2-container--open .select2-search__field').last();
  if (await search.isVisible()) await search.fill(preferredText ? preferredText.split(' ')[0] : 'a');
  let option = page.locator('.select2-container--open [role="option"]')
    .filter({ hasNotText: /Searching|Loading|No results found|Please enter/i });
  if (preferredText) option = option.filter({ hasText: preferredText });
  const selected = option.first();
  await expect(selected, `Có lựa chọn hợp lệ cho ${name}`).toBeVisible();
  const text = (await selected.innerText()).replace(/\s+/g, ' ').trim();
  await selected.click();
  if (await page.locator('.select2-container--open').count()) await page.keyboard.press('Escape');
  const ids = await select.locator('option:checked').evaluateAll(options =>
    options.map(option => (option as HTMLOptionElement).value).filter(Boolean).sort());
  expect(ids, 'Cần chọn đúng một bản ghi cho ' + name).toHaveLength(1);
  return { text, ids };
}

async function createOwnedMeeting(
  data: TestData,
  page: Page,
  meetings: PerformancePage,
  date: string,
  preferred?: { employee: { text: string; ids: string[] }; manager: { text: string; ids: string[] } },
) {
  const record = data.prepareMeeting({ date });
  await meetings.openCreate();
  await meetings.meetingForm.locator('[name="title"]').fill(record.title);
  await meetings.meetingForm.locator('[name="date"]').fill(date);
  const employee = await chooseFirstSelect2(page, meetings.meetingForm, 'employee_id', preferred?.employee.text);
  const manager = await chooseFirstSelect2(page, meetings.meetingForm, 'manager', preferred?.manager.text);
  if (preferred) {
    expect(employee.ids, 'Hai ca phải dùng cùng ID nhân viên').toEqual(preferred.employee.ids);
    expect(manager.ids, 'Hai ca phải dùng cùng ID quản lý').toEqual(preferred.manager.ids);
  }
  const save = await saveForm(page, meetings.meetingForm, ['date', 'employee_id', 'manager']);
  await meetings.goto();
  await meetings.search(record.title);
  const row = meetings.row(record.title);
  const count = await row.count();
  expect(count, 'Tên tạo cho lượt kiểm thử phải định danh được một cuộc họp').toBeLessThanOrEqual(1);
  let displayedDate: string | undefined;
  if (count === 1) {
    record.id = await row.getAttribute('data-instance-id') || undefined;
    const column = await page.getByRole('columnheader', { name: /\bDate$/ })
      .evaluate(header => (header as HTMLTableCellElement).cellIndex);
    displayedDate = (await row.getByRole('cell').nth(column).innerText()).trim();
  }
  return { title: record.title, date, displayedDate, employee, manager, created: count === 1, id: record.id, save };
}

async function probeCandidate(
  data: TestData,
  page: Page,
  candidates: CandidatesPage,
  field: 'dob' | 'mobile',
  value: string,
) {
  const record = data.prepareCandidate({ [field]: value });
  await candidates.openCreate();
  await candidates.fill(record);
  await expect(candidates.candidateForm.locator('[name="' + field + '"]')).toHaveValue(value);
  const save = await saveForm(page, candidates.candidateForm, [field]);
  await candidates.findEmail(record.email);
  const row = candidates.row(record.email);
  const count = await row.count();
  let persisted: string | undefined;
  if (count === 1) {
    record.id = await row.getAttribute('data-instance-id') || undefined;
    await candidates.edit(record.email);
    persisted = await candidates.candidateForm.locator('[name="' + field + '"]').inputValue();
  }
  return { field, input: value, persisted, email: record.email, id: record.id, count, fieldWarnings: fieldWarnings(save, field), save };
}

function rowIds(rows: Locator): Promise<(string | null)[]> {
  return rows.evaluateAll(items => items.map(row => row.getAttribute('data-instance-id')));
}

async function observeAssetEdit(
  assets: AssetsPage,
  page: Page,
  item: Awaited<ReturnType<TestData['asset']>>,
  name: string,
  input: string,
) {
  const field = assets.assetForm.locator('[name="' + name + '"]');
  await assets.edit(item);
  const before = await field.inputValue();
  const minimum = await field.getAttribute('min');
  await field.fill(input);
  await expect(field).toHaveValue(input);
  const save = await saveForm(page, assets.assetForm, [name]);
  await assets.edit(item);
  const persisted = await field.inputValue();
  return { serial: item.serial, before, input, persisted, minimum, fieldWarnings: fieldWarnings(save, name), save };
}

test.describe('Recruitment Candidates — 5 defects', () => {
  test('DEF-CAN-001 @write - Future Date of Birth must be rejected', async ({ candidatesPage, page, data }, info) => {
    const result = await probeCandidate(data, page, candidatesPage, 'dob', '2099-12-31');
    if (result.count > 0) {
      return assess(info, page, 'website-defect', result.persisted === result.input
        ? 'Ứng viên được tạo và ngày sinh tương lai vẫn hiển thị khi mở lại.'
        : 'Hệ thống tạo ứng viên sau khi nhập ngày sinh tương lai. Ngày đọc lại có trong log.', result);
    }
    return assess(info, page, result.fieldWarnings.length ? 'not-reproduced' : 'inconclusive',
      result.fieldWarnings.length ? 'Form báo lỗi tại Date of Birth và không tạo ứng viên.' : 'Không tạo bản ghi nhưng chưa xác nhận được thông báo tại Date of Birth.', result);
  });

  test('DEF-CAN-002 @write - Observe validation of alphabetic Mobile input', async ({ candidatesPage, page, data }, info) => {
    const result = await probeCandidate(data, page, candidatesPage, 'mobile', 'ABC-INVALID');
    if (result.count > 0) {
      return assess(info, page, 'needs-requirement', 'Tạo được ứng viên sau khi nhập chữ vào Mobile. Giá trị đọc lại có trong log. Cần quy tắc định dạng.', result);
    }
    return assess(info, page, 'not-reproduced', result.fieldWarnings.length
      ? 'Không tìm thấy ứng viên và có thông báo tại Mobile.'
      : 'Không tìm thấy ứng viên sau lưu. Chưa xác minh được thông báo riêng tại Mobile.', result);
  });

  test('DEF-CAN-003 - Reversed Candidate date range must show validation', async ({ candidatesPage, page }, info) => {
    await candidatesPage.goto();
    await candidatesPage.openFilter();
    const start = '2030-12-31';
    const end = '2020-01-01';
    await candidatesPage.filter.locator('input[name="start_date"]').fill(start);
    await candidatesPage.filter.locator('input[name="end_date"]').fill(end);
    const before = await rowIds(candidatesPage.rows);
    const filter = await observeFormAction(page, candidatesPage.filter,
      () => candidatesPage.filter.locator('#applyFilter').press('Enter'),
      response => {
        const url = new URL(response.url());
        return response.request().method() === 'GET' && /\/(list-candidate|card-candidate)\//.test(url.pathname)
          && url.searchParams.get('start_date') === start && url.searchParams.get('end_date') === end;
      }, ['start_date', 'end_date']);
    const after = await rowIds(candidatesPage.rows);
    const sentReversedRange = filter.submitted;
    const warning = [...fieldWarnings(filter, 'start_date'), ...fieldWarnings(filter, 'end_date'),
      ...filter.messages.filter(message => /start date|end date|date range|khoảng ngày|ngày bắt đầu|ngày kết thúc/i.test(message))];
    const sameVisibleRows = before.length === after.length && before.every((id, index) => id === after[index]);
    const observation = { start, end, warning, sameVisibleRows, beforeCount: before.length, afterCount: after.length, sentReversedRange,
      requestUrl: filter.requestUrl, httpStatus: filter.httpStatus };
    if (sentReversedRange && filter.httpStatus === 200 && !warning.length) {
      return assess(info, page, 'website-defect', 'Ứng dụng gửi và xử lý khoảng ngày đảo ngược mà không báo lỗi cho khoảng ngày.', observation);
    }
    return assess(info, page, warning.length && sameVisibleRows ? 'not-reproduced' : 'inconclusive',
      'Đối chiếu cảnh báo khoảng ngày và danh sách trước/sau Apply.', observation);
  });

  test('DEF-CAN-004 - Compare Active and visible results after Clear All', async ({ candidatesPage, page }, info) => {
    await candidatesPage.goto();
    await candidatesPage.openFilter();
    const active = candidatesPage.filter.locator('select[name="is_active"]');
    const initial = await active.inputValue();
    expect(initial, 'Candidates mặc định phải lọc Active=True').toBe('true');
    const defaultRows = await rowIds(candidatesPage.rows);
    expect(defaultRows.length, 'Cần danh sách mặc định để đối chiếu').toBeGreaterThan(0);
    await candidatesPage.select2(candidatesPage.filter, 'is_active', 'No');
    await candidatesPage.apply();
    const inactiveRows = await rowIds(candidatesPage.rows);
    await candidatesPage.openFilter();
    const response = await candidatesPage.update(
      () => page.locator('#modernFilterPanel .oh-filter-panel__clear').click(),
      /\/(list-candidate|card-candidate)\//,
    );
    await candidatesPage.openFilter();
    const afterClear = await active.inputValue();
    const clearedRows = await rowIds(candidatesPage.rows);
    const sameVisibleRows = defaultRows.length === clearedRows.length && defaultRows.every((id, index) => id === clearedRows[index]);
    const observation = { initial, selected: 'false', afterClear, defaultCount: defaultRows.length,
      inactiveCount: inactiveRows.length, clearedCount: clearedRows.length, sameVisibleRows,
      inactiveRowsAfterClear: clearedRows.filter(id => inactiveRows.includes(id)).length,
      requestActive: new URL(response.url()).searchParams.get('is_active') };
    return assess(info, page, afterClear === initial && sameVisibleRows ? 'not-reproduced' : 'needs-requirement',
      sameVisibleRows ? 'Đã so sánh cùng trang: các dòng trước lọc và sau Clear All giống nhau.' : 'Danh sách trước lọc và sau Clear All khác nhau. Cần xác nhận quy tắc mặc định.', observation);
  });

  test('DEF-CAN-005 @write - Canceled checkbox must persist after Edit', async ({ data, candidatesPage, page }, info) => {
    const candidate = await data.candidate();
    await candidatesPage.edit(candidate.email);
    const canceled = candidatesPage.candidateForm.locator('[name="canceled"]');
    await expect(canceled).not.toBeChecked();
    await canceled.check();
    await expect(canceled).toBeChecked();
    await candidatesPage.submit(candidatesPage.candidateForm);
    await candidatesPage.edit(candidate.email);
    const persisted = await candidatesPage.candidateForm.locator('[name="canceled"]').isChecked();
    return assess(info, page, persisted ? 'not-reproduced' : 'website-defect',
      persisted ? 'Canceled vẫn được chọn khi mở lại đúng ứng viên.' : 'Canceled trở về bỏ chọn sau khi Save và mở lại đúng ứng viên.',
      { email: candidate.email, requested: true, persisted });
  });
});

test.describe('Assets — 5 defects', () => {
  test('DEF-AST-001 @write - Negative Purchase Cost must be rejected', async ({ data, assetsPage, page }, info) => {
    const item = await data.asset();
    const result = await observeAssetEdit(assetsPage, page, item, 'asset_purchase_cost', '-1');
    expect(result.before, 'Giá mua ban đầu phải đọc được').not.toBe('');
    expect(Number(result.before), 'Giá mua ban đầu phải hợp lệ').toBeGreaterThanOrEqual(0);
    const unchanged = result.persisted !== '' && Number(result.persisted) === Number(result.before);
    if (Number(result.persisted) < 0) {
      return assess(info, page, 'website-defect', 'Giá mua âm được lưu trên đúng tài sản.', result);
    }
    return assess(info, page, unchanged && result.fieldWarnings.length ? 'not-reproduced' : 'inconclusive',
      'Đã đối chiếu thông báo tại Purchase Cost và giá mua hợp lệ ban đầu.', { ...result, unchanged });
  });

  test('DEF-AST-002 @write - Observe how Asset Edit handles Quantity=0', async ({ data, assetsPage, page }, info) => {
    const item = await data.asset();
    const result = await observeAssetEdit(assetsPage, page, item, 'quantity', '0');
    expect(Number(result.before), 'Số lượng ban đầu cần lớn hơn 0 để đối chiếu').toBeGreaterThan(0);
    return assess(info, page, 'needs-requirement', 'Đã ghi nhận giá trị trước và sau lưu. Cần quy tắc xác định Quantity=0 có hợp lệ không.', result);
  });

  test('DEF-AST-003 @write - Warranty Expiry before Purchase Date must be rejected', async ({ data, assetsPage, page }, info) => {
    const item = await data.asset({ purchaseDate: '2026-12-01', expiry: localDate(30) });
    const invalidExpiry = '2020-01-01';
    const result = await observeAssetEdit(assetsPage, page, item, 'expiry_date', invalidExpiry);
    expect(result.before > item.purchaseDate, 'Ngày hết bảo hành ban đầu cần sau ngày mua').toBe(true);
    const observation = { ...result, purchaseDate: item.purchaseDate };
    if (result.persisted && result.persisted < item.purchaseDate) {
      return assess(info, page, 'website-defect', 'Ngày hết bảo hành trước ngày mua vẫn được lưu trên đúng tài sản.', observation);
    }
    return assess(info, page, result.persisted === result.before && result.fieldWarnings.length ? 'not-reproduced' : 'inconclusive',
      'Đã đối chiếu thông báo ngày bảo hành và giá trị ban đầu sau khi mở lại.', observation);
  });

  test('DEF-AST-004 @write - Not-Available status must persist', async ({ data, assetsPage, page }, info) => {
    const requestedStatus = 'Not-Available';
    const item = await data.asset({ status: requestedStatus }, { verifyStatus: false });
    const row = assetsPage.row(item.serial);
    await expect(row).toHaveCount(1);
    await expect(row).toHaveAttribute('data-instance-id', item.id!);
    const displayedStatus = (await row.locator('td').nth(3).innerText()).trim();
    expect(displayedStatus, 'Cần đọc được trạng thái của đúng tài sản').toMatch(/^(Available|In Use|Not-Available|Expired)$/i);
    return assess(info, page, displayedStatus === requestedStatus ? 'not-reproduced' : 'website-defect',
      'Trạng thái đã chọn: ' + requestedStatus + '. Trạng thái hiển thị: ' + displayedStatus + '.',
      { serial: item.serial, id: item.id, requestedStatus, displayedStatus });
  });

  test('DEF-AST-005 @write - Delete Asset must remove the selected record', async ({ data, assetsPage, page }, info) => {
    const item = await data.asset();
    const row = await assetsPage.find(item);
    await expect(row).toHaveCount(1);
    await expect(row).toHaveAttribute('data-instance-id', item.id!);
    const endpoint = await row.locator('form[hx-post*="/asset-delete/"]').getAttribute('hx-post');
    expect(endpoint, 'Cần xác định được thao tác Delete của tài sản thử nghiệm').toBeTruthy();
    const url = new URL(endpoint!, page.url());
    const [response] = await Promise.all([
      page.waitForResponse(reply => reply.request().method() === 'POST'
        && new URL(reply.url()).origin === url.origin && new URL(reply.url()).pathname === url.pathname),
      assetsPage.confirmAction(() => row.getByTitle('Delete', { exact: true }).click(), true),
    ]);
    await response.finished();
    expect(response.ok(), 'Chỉ đối chiếu sau khi thao tác xóa được xác nhận và có phản hồi thành công').toBe(true);
    const remaining = await (await assetsPage.find(item)).count();
    return assess(info, page, remaining === 0 ? 'not-reproduced' : 'website-defect',
      remaining === 0 ? 'Đã xác nhận xóa và không còn dòng đúng Serial No.' : 'Đã xác nhận xóa nhưng dòng đúng Serial No. vẫn còn sau tải lại.',
      { serial: item.serial, id: item.id, confirmed: true, httpStatus: response.status(), remaining });
  });
});

test.describe('Performance Meetings — 4 defects', () => {
  test('DEF-MTG-001 - Date ascending sort must follow chronological order', async ({ meetingsPage, page }, info) => {
    await meetingsPage.goto();
    const dateHeader = page.getByRole('columnheader', { name: /\bDate$/ });
    const dateColumn = await dateHeader.evaluate(header => (header as HTMLTableCellElement).cellIndex);
    const readRows = () => meetingsPage.rows.evaluateAll((rows, column) => rows.map(element => {
      const row = element as HTMLTableRowElement;
      return { id: row.dataset.instanceId, date: row.cells[column].innerText.trim() };
    }), dateColumn);
    const before = await readRows();

    const sortControl = dateHeader.locator('[hx-get]');
    const upArrow = dateHeader.locator('.fa-arrow-up');
    const downArrow = dateHeader.locator('.fa-arrow-down');
    const clickSort = () => meetingsPage.update(() => sortControl.click(), /\/pms\/meetings-list\//);
    const alreadyAscending = await dateHeader.evaluate(header =>
      Boolean(header.querySelector('.fa-arrow-up') && !header.querySelector('.fa-arrow-down')),
    );
    if (alreadyAscending) {
      await clickSort();
      await expect(upArrow).toHaveCount(0);
      await expect(downArrow).toBeVisible();
    }
    await clickSort();
    await expect(downArrow).toHaveCount(0);
    await expect(upArrow).toBeVisible();

    const after = await readRows();
    const dates = after.map(({ date }) => {
      const normalized = date
        .replace(/\bnoon\b/i, '12:00 PM')
        .replace(/\bmidnight\b/i, '12:00 AM')
        .replace(/\b(\d{1,2})(?::(\d{2}))?\s+([ap])\.m\./gi, (_, hour, minute, period) =>
          hour + ':' + (minute ?? '00') + ' ' + period + 'm',
        );
      return { date, timestamp: Date.parse(normalized) };
    });
    expect(dates.every(({ timestamp }) => Number.isFinite(timestamp)), 'Các ngày hiển thị phải đọc được').toBe(true);
    expect(new Set(dates.map(({ timestamp }) => timestamp)).size, 'Cần ít nhất hai thời điểm họp khác nhau').toBeGreaterThan(1);
    expect(after.map(row => row.id).sort(), 'Sắp xếp phải giữ nguyên tập cuộc họp').toEqual(before.map(row => row.id).sort());

    const actualDates = dates.map(({ date }) => date);
    const expectedDates = [...dates].sort((left, right) => left.timestamp - right.timestamp).map(({ date }) => date);
    const ordered = actualDates.every((date, index) => date === expectedDates[index]);
    return assess(info, page, ordered ? 'not-reproduced' : 'website-defect',
      ordered ? 'Danh sách thực sự xếp ngày tăng dần.' : 'Cột Date hiện mũi tên tăng dần nhưng các ngày sai thứ tự.',
      { direction: 'ascending', before, after, actualDates, expectedDates });
  });

  test('DEF-MTG-002 @write - Observe creation of a Meeting in the past', async ({ data, meetingsPage, page }, info) => {
    const result = await createOwnedMeeting(data, page, meetingsPage, '2020-01-01T10:00');
    return assess(info, page, 'needs-requirement',
      (result.created ? 'Tìm thấy cuộc họp có ngày nhập trong quá khứ. ' : 'Không tìm thấy cuộc họp sau thao tác lưu. ')
      + 'Cần quy tắc nghiệp vụ để đánh giá hành vi này.', { ...result, dateWarnings: fieldWarnings(result.save, 'date') });
  });

  test('DEF-MTG-003 @write - Observe saving two Meetings at the same time', async ({ data, meetingsPage, page }, info) => {
    const date = '2026-12-03T11:00';
    const first = await createOwnedMeeting(data, page, meetingsPage, date);
    expect(first.id, 'Cuộc họp đối chứng đầu tiên phải được tạo').toMatch(/^\d+$/);
    const second = await createOwnedMeeting(data, page, meetingsPage, date, first);
    if (second.created) {
      expect(second.id, 'Phải đọc được ID cuộc họp thứ hai').toMatch(/^\d+$/);
      expect(second.id).not.toBe(first.id);
    }
    return assess(info, page, 'needs-requirement',
      (second.created ? 'Tạo được hai ID riêng với cùng nhân viên, quản lý và giờ. ' : 'Không tìm thấy cuộc họp thứ hai sau Save. ')
      + 'Cần quy tắc quy định phải cảnh báo hay phải chặn trùng lịch.', { first, second });
  });

  test('DEF-MTG-004 @write - Meeting Details must open using only the keyboard', async ({ data, meetingsPage, page }, info) => {
    const meeting = await createOwnedMeeting(data, page, meetingsPage, meetingDate(1, 12));
    expect(meeting.id, 'Cần tạo được cuộc họp thử trước khi đánh giá bàn phím').toMatch(/^\d+$/);
    const { id: rowId, title, date } = meeting;
    const row = meetingsPage.row(title);
    await expect(row, 'Đối chiếu đúng cuộc họp thử vừa tạo').toHaveCount(1);
    await expect(row).toHaveAttribute('data-instance-id', rowId!);
    const titleCell = row.getByRole('cell', { name: title, exact: true });
    const search = page.getByRole('textbox', { name: 'Search Input' });
    const details = meetingsPage.modal.getByText('Minutes of Meeting', { exact: true });

    await search.focus();
    const tabStops = [];
    let detailsControlFocused = false;
    let reachedEnd = false;
    for (let step = 0; step < 100; step++) {
      await page.keyboard.press('Tab');
      const focus = await search.evaluate((input, meetingId) => {
        const active = document.activeElement;
        const meeting = active?.closest<HTMLTableRowElement>('tr[data-instance-id]');
        const name = active?.getAttribute('aria-label') || active?.getAttribute('title') || active?.textContent?.trim().slice(0, 60);
        const opensDetails = meeting?.dataset.instanceId === meetingId && (
          active === meeting || meeting?.cells[1]?.contains(active) || /\b(?:view )?details\b/i.test(name || '')
        );
        return { element: active?.localName, name, rowId: meeting?.dataset.instanceId, opensDetails, end: active === document.body || active === input };
      }, rowId);
      tabStops.push(focus);
      if (focus.opensDetails || focus.end) {
        detailsControlFocused = Boolean(focus.opensDetails);
        reachedEnd = focus.end;
        break;
      }
    }
    expect(detailsControlFocused || reachedEnd, 'Đã tìm được thao tác Details hoặc đi hết vòng Tab').toBe(true);

    if (detailsControlFocused) await page.keyboard.press('Enter');
    else await row.getByRole('checkbox', { name: 'Select Row' }).press('Enter');
    const didOpen = () => details.waitFor({ state: 'visible', timeout: 3_000 }).then(() => true, () => false);
    let openedWithKeyboard = await didOpen();
    if (!openedWithKeyboard && detailsControlFocused) {
      await page.keyboard.press('Space');
      openedWithKeyboard = await didOpen();
    }
    if (openedWithKeyboard) await expect(meetingsPage.modal).toContainText(title);
    await info.attach('keyboard-attempt', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    if (openedWithKeyboard) await meetingsPage.closeModal();

    await meetingsPage.update(() => titleCell.click(), new RegExp('/pms/meetings-detail-view/' + rowId + '/$'));
    await expect(details).toBeVisible();
    await expect(meetingsPage.modal).toContainText(title);
    return assess(info, page, openedWithKeyboard ? 'not-reproduced' : 'website-defect',
      openedWithKeyboard ? 'Có thao tác bàn phím mở được chi tiết trong cùng danh sách.' : 'Trong luồng danh sách đã thử, bàn phím không mở chi tiết nhưng chuột mở được đúng cuộc họp.',
      { title, rowId, date, displayedDate: meeting.displayedDate, tabStops, detailsControlFocused, openedWithKeyboard, openedWithMouse: true });
  });
});
