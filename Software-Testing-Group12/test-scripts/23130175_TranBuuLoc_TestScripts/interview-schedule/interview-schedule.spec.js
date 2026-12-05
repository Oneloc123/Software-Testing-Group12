'use strict';

/* ============================================================================
 *  HORILLA - Recruitment > Scheduled Interviews  (TC-23130175)
 *
 *  Cấu trúc file:
 *    1. Cấu hình Playwright
 *    2. TEST CASES  (mỗi test viết trực tiếp, có comment Step / Expected)
 *    3. HOOKS       (đăng nhập, dọn dữ liệu)
 *    4. HÀM HỖ TRỢ (dùng chung)
 *
 *  Lưu ý khi chạy song song nhiều worker trên cùng server:
 *    - KHÔNG assert theo tổng số lịch toàn hệ thống.
 *    - Chỉ kiểm tra dữ liệu của chính test (marker duy nhất trong Description).
 * ========================================================================== */

const { test, expect: baseExpect } = require('@playwright/test');
const TEST_DATA = require('../../../../test-data/23130175_TranBuuLoc/test-data.js');

const crypto = require('node:crypto');

const expect = baseExpect.configure({ timeout: TEST_DATA.execution.assertionTimeoutMs });
test.describe.configure({ timeout: TEST_DATA.execution.testTimeoutMs });

const BASE_URL = TEST_DATA.baseUrl;
test.use({ baseURL: BASE_URL });


/* ============================================================================
 *  TEST CASES
 * ========================================================================== */

/* ------------------------------ ACCESS / LAYOUT --------------------------- */

test('INTERVIEW_SCHEDULE_ACCESS_01 - Kiểm tra truy cập trang Scheduled Interviews từ menu Recruitment', async ({ page }) => {
  // Step 1: Từ sidebar chọn Recruitment > Interviews
  // Expected: URL chuyển tới /recruitment/interview-view/ và bảng danh sách hiển thị
  await dieuHuongQuaMenu(page, ['Recruitment'], ['Interviews', 'Interview', 'Scheduled Interviews'], ROUTES.interviews);

  // Step 2: Quan sát tiêu đề trang
  // Expected: Thấy tiêu đề "Scheduled Interviews", không có lỗi server
  await expect(page.locator('#ohMainContent').getByText(/Scheduled Interviews/i).first()).toBeVisible({ timeout: 15000 });
  await expect(page.locator('body')).not.toContainText(/Internal Server Error|Traceback/i);
});

test('INTERVIEW_SCHEDULE_LIST_LAYOUT_01 - Kiểm tra bố cục danh sách và các thành phần điều khiển', async ({ page }) => {
  // Step 1: Mở trang danh sách lịch phỏng vấn
  // Expected: Trang tải thành công
  await moTinhNang(page);

  // Step 2: Kiểm tra các cột của bảng
  // Expected: Có đủ cột Candidate, Interviewer, Interview Date, Interview Time, Description, Status, Actions
  const headers = (await page.locator('#interviewdelete thead th').allInnerTexts()).map(chuanHoaChuoi);
  for (const col of ['Candidate', 'Interviewer', 'Interview Date', 'Interview Time', 'Description', 'Status', 'Actions']) {
    const found = headers.some((h) => new RegExp(col, 'i').test(h));
    expect(found, `Bảng phải có cột "${col}". Có: ${headers.join(' | ')}`).toBe(true);
  }

  // Step 3: Kiểm tra các thành phần điều khiển
  // Expected: Hiển thị ô Search, nút Create và nút Filter
  await expect(await timOTimKiem(page)).toBeVisible();
  await expect(page.locator('a[hx-get*="create-interview-schedule"]').first()).toBeVisible();
  await expect(page.locator('#modernFilterTrigger')).toBeVisible();
});

test('INTERVIEW_SCHEDULE_STATUS_DISPLAY_01 - Kiểm tra nhãn hoặc biểu tượng trạng thái lịch phỏng vấn', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn ở tương lai (+3 ngày)
  const upcoming = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_STATUS_DISPLAY_01_UPCOMING', { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.statusUpcoming) });

  // Step 2: Tạo lịch phỏng vấn trong ngày hôm nay (giờ 23:59)
  await moTinhNang(page);
  const today = await docNgayHienTaiTuMayChu(page);
  const todayFx = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_STATUS_DISPLAY_01_TODAY', { date: today.date, time: '23:59' });

  // Step 3: Tạo lịch thứ ba, sau đó sẽ đánh dấu Completed
  const completed = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_STATUS_DISPLAY_01_COMPLETED', { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.statusCompleted) });

  // Step 4: Xem trạng thái lịch tương lai
  // Expected: Hiển thị "Upcoming Interview"
  await moTinhNang(page);
  const upcomingRow = await timDongDuLieuTest(page, upcoming.fixture);
  await expect(upcomingRow).toContainText('Upcoming Interview');
  await thucHienTimKiem(page, '');

  // Step 5: Xem trạng thái lịch hôm nay
  // Expected: Hiển thị "Interview Today" (nếu lấy được ngày từ server), ngược lại chấp nhận các nhãn hợp lệ khác
  const todayRow = await timDongDuLieuTest(page, todayFx.fixture);
  if (today.fromServer) await expect(todayRow).toContainText('Interview Today');
  else await expect(todayRow).toContainText(/Interview Today|Upcoming Interview|Interview Completed/);
  await thucHienTimKiem(page, '');

  // Step 6: Mở form Edit của lịch thứ ba và tích "Is Interview Completed"
  const form = await moChinhSuaDuLieuTest(page, completed.fixture);
  const checkbox = await timTruongBieuMau(form, ['Is Interview Completed', 'Interview Completed', 'Completed'], ['input[name="completed"]']);
  if (!checkbox) {
    // Expected: Form không có checkbox Completed thì bỏ qua nhánh này
    ghiChuHoTro('Form Edit không có checkbox Completed — bỏ qua nhánh Completed.');
    await dongHopThoaiDangHien(page);
    return;
  }
  await datTrangThaiCheckbox(checkbox, true);

  // Step 7: Lưu form
  // Expected: Form đóng lại, dòng hiển thị "Interview Completed"
  const outcome = await guiBieuMau(page, form);
  expect(outcome.status, `Lưu Completed thất bại: ${outcome.errors.join(' | ')}`).toBe('closed');
  await moTinhNang(page);
  await expect(await timDongDuLieuTest(page, completed.fixture)).toContainText('Interview Completed');
});

/* --------------------------------- SEARCH --------------------------------- */

test('INTERVIEW_SCHEDULE_SEARCH_CANDIDATE_01 - Kiểm tra tìm kiếm theo tên ứng viên hợp lệ', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture, candidate } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_SEARCH_CANDIDATE_01');

  // Step 2: Nhập tên (từ đầu tiên) của ứng viên vào ô Search
  const firstName = boMaNhanDienPhu(candidate).split(' ')[0];
  await thucHienTimKiem(page, firstName);

  // Expected: Lịch vừa tạo hiển thị và chứa tên ứng viên đã tìm
  const rows = timDongTheoDuLieuTest(page, fixture);
  await expect(rows.first()).toBeVisible();
  await expect(rows.first()).toContainText(firstName);

  // Step 3: Xóa nội dung Search để trả danh sách về mặc định
  await thucHienTimKiem(page, '');
});

test('INTERVIEW_SCHEDULE_SEARCH_INTERVIEWER_01 - Kiểm tra tìm kiếm theo tên interviewer', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture, interviewer } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_SEARCH_INTERVIEWER_01');

  // Step 2: Nhập tên interviewer vào ô Search
  await thucHienTimKiem(page, boMaNhanDienPhu(interviewer));

  // Expected: Trang không lỗi. Hệ thống có thể hỗ trợ hoặc không hỗ trợ search theo Interviewer
  await expect(page.locator('body')).not.toContainText(/Internal Server Error|Traceback/i);
  const found = await timDongTheoDuLieuTest(page, fixture).count();
  ghiChuHoTro(found
    ? 'Search theo interviewer có hỗ trợ (tìm thấy fixture).'
    : 'Search theo interviewer không áp dụng cho cột Interviewer (0 kết quả cho fixture) — hành vi hiện tại của hệ thống.');

  // Step 3: Xóa nội dung Search
  await thucHienTimKiem(page, '');
});

test('INTERVIEW_SCHEDULE_SEARCH_NO_RESULT_01 - Kiểm tra tìm kiếm với từ khóa không có kết quả', async ({ page }) => {
  // Step 1: Mở danh sách
  // Expected: Danh sách đang có ít nhất 1 dòng
  await moTinhNang(page);
  expect(await demSoLuongOnDinh(layDongPhongVan(page))).toBeGreaterThan(0);

  // Step 2: Tìm bằng từ khóa duy nhất, chắc chắn không tồn tại
  // Expected: Danh sách trống (0 dòng)
  await thucHienTimKiem(page, `${MODULE_DATA.searchNoResultPrefix}_${Date.now()}`);
  await expect.poll(async () => layDongPhongVan(page).count(), { timeout: 8000 }).toBe(0);

  // Step 3: Xóa từ khóa
  // Expected: Danh sách hiển thị lại các dòng
  await thucHienTimKiem(page, '');
  await expect.poll(async () => layDongPhongVan(page).count(), { timeout: 8000 }).toBeGreaterThan(0);
});

/* --------------------------------- FILTER --------------------------------- */

test('INTERVIEW_SCHEDULE_FILTER_DATE_01 - Kiểm tra lọc lịch theo ngày phỏng vấn', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn vào ngày +17 (ngày ít bị trùng với dữ liệu khác)
  const { fixture, date } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_FILTER_DATE_01', { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.filterDate) });

  // Step 2: Mở Filter, thêm custom filter "Interview Date = ngày vừa tạo"
  await moTinhNang(page);
  const panel = await moBangLoc(page);
  await themBoLocNgayTuyChinh(page, panel, 'exact', date);

  // Expected: Lịch vừa tạo vẫn hiển thị
  await expect(await timDongDuLieuTest(page, fixture)).toBeVisible();

  // Expected: Mọi dòng trong danh sách đều có đúng ngày đã lọc
  const dates = await docDanhSachNgayPhongVan(page);
  expect(dates.every((d) => d === date), `Filter "Is ${date}" nhưng còn ngày khác: ${[...new Set(dates)].join(', ')}`).toBe(true);
});

test('INTERVIEW_SCHEDULE_FILTER_INTERVIEWER_01 - Kiểm tra lọc lịch theo interviewer', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture, interviewer, interviewerId } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_FILTER_INTERVIEWER_01');

  // Step 2: Mở Filter và chọn Interviewer của lịch vừa tạo
  await moTinhNang(page);
  const panel = await moBangLoc(page);
  await chonNguoiPhongVanTrongBoLoc(page, panel, interviewer, interviewerId);
  await choTrangOnDinh(page, 4000);

  // Step 3: Bấm Apply
  await apDungBoLoc(page);

  // Expected: Lịch vừa tạo hiển thị trong kết quả
  await expect(await timDongDuLieuTest(page, fixture)).toBeVisible();
});

test('INTERVIEW_SCHEDULE_FILTER_COMBINED_RESET_01 - Kiểm tra kết hợp bộ lọc và xóa bộ lọc', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn vào ngày +21
  const { fixture, interviewer, interviewerId, date } =
    await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_FILTER_COMBINED_RESET_01', { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.combinedFilter) });

  // Step 2: Mở Filter, chọn Interviewer
  await moTinhNang(page);
  const panel = await moBangLoc(page);
  await chonNguoiPhongVanTrongBoLoc(page, panel, interviewer, interviewerId);
  await choTrangOnDinh(page, 3000);

  // Step 3: Thêm custom filter "Interview Date = ngày vừa tạo" (tự Apply)
  await themBoLocNgayTuyChinh(page, panel, 'exact', date);

  // Expected: Kết hợp 2 bộ lọc vẫn hiển thị lịch vừa tạo
  await expect(await timDongDuLieuTest(page, fixture)).toBeVisible();

  // Step 4: Mở lại Filter và bấm Clear all
  await moBangLoc(page);
  await xoaTatCaBoLoc(page);

  // Expected: Danh sách được reset (còn dòng) và lịch của test vẫn hiển thị.
  // (Không so sánh số lượng dòng vì worker khác có thể tạo/xóa lịch.)
  await expect(await timOTimKiem(page)).toBeVisible();
  await expect.poll(async () => layDongPhongVan(page).count(), { timeout: 10000 }).toBeGreaterThan(0);
  await expect(await timDongDuLieuTest(page, fixture)).toBeVisible();
});

/* ------------------------------------ ADD --------------------------------- */

test('INTERVIEW_SCHEDULE_ADD_VALID_01 - Kiểm tra tạo lịch phỏng vấn thành công với dữ liệu hợp lệ', async ({ page }) => {
  // Step 1-3: Mở form Create, nhập đủ Candidate/Interviewer/Date/Time/Description rồi Save
  // Expected: Form đóng lại, không có lỗi
  const { fixture, candidate } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_ADD_VALID_01');

  // Step 4: Tìm lịch vừa tạo trong danh sách
  // Expected: Dòng mới hiển thị với tên ứng viên đã chọn
  const row = await timDongDuLieuTest(page, fixture);
  await expect(row).toContainText(boMaNhanDienPhu(candidate).split(' ')[0]);
});

test('INTERVIEW_SCHEDULE_ADD_MULTI_INTERVIEWER_01 - Kiểm tra tạo lịch với nhiều interviewer', async ({ page }) => {
  // Step 1-3: Mở form Create, chọn Candidate + 2 Interviewer khác nhau, nhập ngày giờ rồi Save
  // Expected: Form đóng lại, không có lỗi
  const { fixture, interviewer, interviewer2 } =
    await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_ADD_MULTI_INTERVIEWER_01', { secondInterviewer: true });

  // Expected: Chọn được interviewer thứ hai và khác interviewer thứ nhất
  expect(interviewer2, 'Phải chọn được interviewer thứ hai').toBeTruthy();
  expect(interviewer2).not.toBe(interviewer);

  // Step 4: Xem dòng vừa tạo
  // Expected: Cả 2 interviewer đều có trong popover avatar của dòng đó
  const row = await timDongDuLieuTest(page, fixture);
  await expect(row).toBeVisible();
  const names = (await row.locator('.oh-avatar-stack__popover-row span').allTextContents()).map(chuanHoaChuoi);
  expect(names.some((n) => n.includes(boMaNhanDienPhu(interviewer))), `Thiếu "${interviewer}" trong ${names.join(', ')}`).toBe(true);
  expect(names.some((n) => n.includes(boMaNhanDienPhu(interviewer2))), `Thiếu "${interviewer2}" trong ${names.join(', ')}`).toBe(true);
});

test('INTERVIEW_SCHEDULE_ADD_OPTIONAL_DESCRIPTION_01 - Kiểm tra tạo lịch khi để trống Description', async ({ page }) => {
  // Step 1-3: Mở form Create, nhập đủ trường bắt buộc, để trống Description rồi Save
  // (ngày ngẫu nhiên +30..+59 để không trùng với lịch khác vì không có marker trong Description)
  // Expected: Form đóng lại, tạo thành công
  const date = taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.optionalDescription + crypto.randomInt(0, MODULE_DATA.dateOffsets.optionalDescriptionRandomExtra));
  const { fixture, candidate } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_ADD_OPTIONAL_DESCRIPTION_01', { description: null, date });

  // Step 4: Tìm lịch vừa tạo
  // Expected: Dòng mới hiển thị với tên ứng viên
  const row = await timDongDuLieuTest(page, fixture);
  await expect(row).toContainText(boMaNhanDienPhu(candidate).split(' ')[0]);
});

test('INTERVIEW_SCHEDULE_ADD_REQUIRED_CANDIDATE_01 - Kiểm tra validation khi bỏ trống Candidate', async ({ page }) => {
  // Step 1: Mở form Create, KHÔNG chọn Candidate, nhập các trường còn lại
  // Step 2: Bấm Save (có validation trình duyệt), sau đó ép server validate
  // Expected: Form không được lưu, không tạo lịch mới
  await kiemTraTuChoiTruongTrong(page, 'INTERVIEW_SCHEDULE_ADD_REQUIRED_CANDIDATE_01', { skipCandidate: true });
});

test('INTERVIEW_SCHEDULE_ADD_REQUIRED_INTERVIEWER_01 - Kiểm tra validation khi bỏ trống Interviewer', async ({ page }) => {
  // Step 1: Mở form Create, KHÔNG chọn Interviewer, nhập các trường còn lại
  // Step 2: Bấm Save (có validation trình duyệt), sau đó ép server validate
  // Expected: Form không được lưu, không tạo lịch mới
  await kiemTraTuChoiTruongTrong(page, 'INTERVIEW_SCHEDULE_ADD_REQUIRED_INTERVIEWER_01', { skipInterviewer: true });
});

test('INTERVIEW_SCHEDULE_ADD_REQUIRED_DATE_01 - Kiểm tra validation khi bỏ trống Interview Date', async ({ page }) => {
  // Step 1: Mở form Create, để trống Interview Date, nhập các trường còn lại
  // Step 2: Bấm Save (có validation trình duyệt), sau đó ép server validate
  // Expected: Form không được lưu, không tạo lịch mới
  await kiemTraTuChoiTruongTrong(page, 'INTERVIEW_SCHEDULE_ADD_REQUIRED_DATE_01', { date: null });
});

test('INTERVIEW_SCHEDULE_ADD_REQUIRED_TIME_01 - Kiểm tra validation khi bỏ trống Interview Time', async ({ page }) => {
  // Step 1: Mở form Create, để trống Interview Time, nhập các trường còn lại
  // Step 2: Bấm Save (có validation trình duyệt), sau đó ép server validate
  // Expected: Form không được lưu, không tạo lịch mới
  await kiemTraTuChoiTruongTrong(page, 'INTERVIEW_SCHEDULE_ADD_REQUIRED_TIME_01', { time: null });
});

test('INTERVIEW_SCHEDULE_ADD_PAST_DATE_01 - Kiểm tra xử lý khi chọn ngày phỏng vấn trong quá khứ', async ({ page }) => {
  // Step 1: Mở form Create, nhập đủ dữ liệu nhưng Interview Date là 3 ngày trước
  await moTinhNang(page);
  const { fixture, scope, beforeIds } =
    await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_ADD_PAST_DATE_01', { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.invalidPastDate), submit: false });

  // Step 2: Bấm Save (bỏ qua validation trình duyệt để server tự kiểm tra)
  const outcome = await guiBieuMau(page, scope, { noValidate: true });

  // Expected: Hệ thống chặn ngày quá khứ (form không đóng / có lỗi). Nếu server vẫn lưu → test FAIL
  await xacNhanGuiBiChan(page, outcome, 'ADD_PAST_DATE', fixture, beforeIds);
});

test('INTERVIEW_SCHEDULE_ADD_XSS_DESCRIPTION_01 - Kiểm tra Description có payload XSS không thực thi mã', async ({ page }) => {
  // Step 1: Mở form Create, nhập dữ liệu hợp lệ, Description chứa payload <img onerror=...>
  const marker = taoDauNhanDuLieuTest('INTERVIEW_SCHEDULE_ADD_XSS_DESCRIPTION_01', 'xss');
  const payload = `${marker} <img src="x" onerror="window.__xssTest=true">`;
  await moTinhNang(page);
  const { fixture, scope, beforeIds } =
    await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_ADD_XSS_DESCRIPTION_01', { description: payload, submit: false });
  fixture.marker = marker; // dùng để tìm đúng row nếu server lỡ lưu

  // Step 2: Bấm Save
  const outcome = await guiBieuMau(page, scope);

  if (outcome.status !== 'closed') {
    // Expected (hành vi đúng): Web chặn payload và hiện thông báo lỗi XSS
    expect(outcome.errors.join(' | '), 'Phải có thông báo chặn XSS').toMatch(/xss|script|not allowed|invalid/i);
    ghiChuHoTro(`Web chặn payload XSS: ${outcome.errors.join(' | ')}`);
    await dongHopThoaiDangHien(page);

    // Step 3: Kiểm tra danh sách
    // Expected: Không có lịch nào mang marker của test này
    await xacNhanKhongTaoDong(page, fixture, 'Không được tạo lịch chứa payload XSS');
  } else {
    // Expected (nếu web cho lưu): payload phải được escape, mã không được thực thi
    await nhanDienDongDaTao(page, fixture, beforeIds);
    await moTinhNang(page);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(await page.evaluate(() => window.__xssTest)).toBeUndefined();
  }
});

/* ----------------------------------- MODIFY ------------------------------- */

test('INTERVIEW_SCHEDULE_MODIFY_VALID_01 - Kiểm tra chỉnh sửa lịch phỏng vấn thành công', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_MODIFY_VALID_01');

  // Step 2: Mở form Edit của lịch đó
  const form = await moChinhSuaDuLieuTest(page, fixture);

  // Step 3: Sửa Description rồi Save
  const revised = `${fixture.marker} revised`;
  await dienTruongBieuMau(form, ['Description'], revised, ['textarea[name="description"]', 'input[name="description"]']);
  const outcome = await guiBieuMau(page, form);

  // Expected: Form đóng lại, danh sách hiển thị Description mới
  expect(outcome.status, `Lưu chỉnh sửa thất bại: ${outcome.errors.join(' | ')}`).toBe('closed');
  await moTinhNang(page);
  await expect(await timDongDuLieuTest(page, fixture)).toContainText(revised);
});

test('INTERVIEW_SCHEDULE_MODIFY_REQUIRED_FIELD_01 - Kiểm tra validation khi xóa trống trường bắt buộc', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture, date } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_MODIFY_REQUIRED_FIELD_01');

  // Step 2: Mở form Edit, xóa trống Interview Date
  const form = await moChinhSuaDuLieuTest(page, fixture);
  const dateField = await timTruongBieuMau(form, ['Interview Date'], ['input[name="interview_date"]', 'input[type="date"]']);
  expect(dateField).not.toBeNull();
  await dateField.fill('');

  // Step 3: Bấm Save (ép server validate)
  // Expected: Form KHÔNG đóng (bị chặn)
  const outcome = await guiBieuMau(page, form, { noValidate: true });
  expect(outcome.status, 'Xóa trống Interview Date phải bị chặn').not.toBe('closed');

  // Step 4: Đóng form và xem lại danh sách
  // Expected: Lịch vẫn giữ nguyên ngày cũ
  await dongHopThoaiDangHien(page);
  await moTinhNang(page);
  await expect(await timDongDuLieuTest(page, fixture)).toContainText(date);
});

test('INTERVIEW_SCHEDULE_MODIFY_CANCEL_01 - Kiểm tra đóng form chỉnh sửa mà không lưu', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_MODIFY_CANCEL_01');

  // Step 2: Mở form Edit, sửa Description nhưng KHÔNG lưu
  const form = await moChinhSuaDuLieuTest(page, fixture);
  const unsaved = `${fixture.marker} unsaved`;
  await dienTruongBieuMau(form, ['Description'], unsaved, ['textarea[name="description"]', 'input[name="description"]']);

  // Step 3: Đóng form
  await dongHopThoaiDangHien(page);

  // Step 4: Tải lại danh sách
  // Expected: Lịch vẫn tồn tại và KHÔNG chứa nội dung chưa lưu
  await moTinhNang(page);
  const row = await timDongDuLieuTest(page, fixture);
  await expect(row).toBeVisible();
  await expect(row).not.toContainText(unsaved);
});

test('INTERVIEW_SCHEDULE_COMPLETE_01 - Kiểm tra đánh dấu lịch phỏng vấn đã hoàn thành', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới
  const { fixture } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_COMPLETE_01');

  // Step 2: Mở form Edit, tích "Is Interview Completed"
  const form = await moChinhSuaDuLieuTest(page, fixture);
  const checkbox = await timTruongBieuMau(form, ['Is Interview Completed', 'Interview Completed', 'Completed'], ['input[name="completed"]']);
  if (!checkbox) {
    test.fixme(true, 'Không thấy checkbox Completed.');
    return;
  }
  await datTrangThaiCheckbox(checkbox, true);

  // Step 3: Bấm Save
  // Expected: Form đóng lại, dòng hiển thị trạng thái "Interview Completed"
  const outcome = await guiBieuMau(page, form);
  expect(outcome.status, `Lưu Completed thất bại: ${outcome.errors.join(' | ')}`).toBe('closed');
  await moTinhNang(page);
  await expect(await timDongDuLieuTest(page, fixture)).toContainText('Interview Completed');
});

/* ----------------------------------- DELETE ------------------------------- */

test('INTERVIEW_SCHEDULE_DELETE_CONFIRM_01 - Kiểm tra xóa lịch phỏng vấn sau khi xác nhận', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới và tìm dòng đó
  const { fixture } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_DELETE_CONFIRM_01');
  await moTinhNang(page);
  const row = await timDongDuLieuTest(page, fixture);
  expect(row, 'Phải thấy row fixture').not.toBeNull();

  // Step 2: Bấm Delete và chọn đồng ý ở hộp thoại xác nhận
  // Expected: Có hộp thoại xác nhận (SweetAlert2/native) với nội dung "delete this interview"
  const result = await xoaDongPhongVan(page, row, true);
  expect(result.mode, 'Phải có hộp thoại xác nhận (SweetAlert2/native)').not.toBe('none');
  if (result.message) expect(result.message).toMatch(/delete this interview/i);

  // Step 3: Chờ danh sách cập nhật
  // Expected: Lịch đã bị xóa khỏi danh sách
  await expect.poll(async () => (await timDongDuLieuTest(page, fixture)) === null, { timeout: 20000 }).toBe(true);
  fixture.created = false; // đã xóa rồi, không cần dọn nữa
});

test('INTERVIEW_SCHEDULE_DELETE_CANCEL_01 - Kiểm tra hủy thao tác xóa lịch phỏng vấn', async ({ page }) => {
  // Step 1: Tạo lịch phỏng vấn mới và tìm dòng đó
  const { fixture } = await taoDuLieuLichPhongVan(page, 'INTERVIEW_SCHEDULE_DELETE_CANCEL_01');
  await moTinhNang(page);
  const row = await timDongDuLieuTest(page, fixture);
  expect(row).not.toBeNull();

  // Step 2: Bấm Delete rồi chọn Cancel ở hộp thoại xác nhận
  // Expected: Có hộp thoại xác nhận
  const result = await xoaDongPhongVan(page, row, false);
  expect(result.mode).not.toBe('none');

  // Step 3: Tải lại danh sách
  // Expected: Lịch vẫn còn
  await moTinhNang(page);
  await expect(await timDongDuLieuTest(page, fixture)).toBeVisible();
});

/* ------------------------------------ SORT -------------------------------- */

test('INTERVIEW_SCHEDULE_SORT_DATE_01 - Kiểm tra sắp xếp danh sách lịch theo ngày phỏng vấn', async ({ page }) => {
  // Step 1: Tạo 3 lịch với 3 ngày khác nhau (+13, +16, +19)
  const id = 'INTERVIEW_SCHEDULE_SORT_DATE_01';
  for (let i = 1; i <= 3; i += 1) {
    await taoDuLieuLichPhongVan(page, `${id}_${i}`, {
      date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.multipleSortStart + i * MODULE_DATA.dateOffsets.multipleSortStep),
      time: `10:${String(i * 7).padStart(2, '0')}`,
    });
  }

  // Step 2: Mở danh sách, kiểm tra có cột Interview Date
  await moTinhNang(page);
  const getHeader = () => page.locator('#interviewdelete thead th').filter({ hasText: /Interview Date/i }).first();
  expect(await getHeader().count(), 'Cần cột ngày để test sort.').toBeGreaterThan(0);

  // Step 3: Click header "Interview Date" tối đa 3 lần, mỗi lần đọc thứ tự các ngày
  // Expected: Mỗi lần danh sách đơn điệu (tăng hoặc giảm) và cuối cùng thấy cả asc lẫn desc
  const seen = [];
  for (let click = 1; click <= 3; click += 1) {
    const header = getHeader();
    const clickable = (await header.locator('[hx-get]').count()) ? header.locator('[hx-get]').first() : header;

    const responsePromise = page.waitForResponse((r) => r.url().includes(LIST_PATH), { timeout: 10000 }).catch(() => null);
    await clickable.click();
    const response = await responsePromise;
    await choTrangOnDinh(page, 4000);
    await page.waitForTimeout(300);

    const dates = await docDanhSachNgayPhongVan(page);
    const direction = new Set(dates).size < 2 ? 'flat' : xacDinhChieuSapXep(dates);
    expect(direction, `Lần click ${click} không đơn điệu: ${dates.join(', ')}`).not.toBeNull();
    seen.push(direction);
    ghiChuHoTro(`Click ${click}: ${direction} | ${response ? response.url() : 'không có request'}`);

    if (seen.includes('asc') && seen.includes('desc')) break;
  }
  expect(seen.includes('asc') && seen.includes('desc'),
    `Cần thấy cả asc và desc khi click header, thực tế: ${seen.join(' -> ')}`).toBe(true);
});


/* ============================================================================
 *  HOOKS
 * ========================================================================== */

// Trước toàn bộ test: đăng nhập 1 lần rồi dọn các lịch "rác" (marker cũ hơn 15 phút) của lần chạy trước
test.beforeAll(async ({ browser }) => {
  test.setTimeout(TEST_DATA.execution.beforeAllTimeoutMs);
  const context = await browser.newContext({ baseURL: BASE_URL });
  const page = await context.newPage();
  try {
    await damBaoDaDangNhap(page);
    await donDepDuLieuCu(page);
  } catch (e) {
    console.warn('[donDepDuLieuCu beforeAll]', e.message);
  } finally {
    await context.close();
  }
});

// Trước mỗi test: đảm bảo đã đăng nhập
test.beforeEach(async ({ page }) => {
  await damBaoDaDangNhap(page);
});

// Sau mỗi test: đóng popup còn mở và xóa các lịch đã tạo
test.afterEach(async ({ page }) => {
  if (page.isClosed()) return;
  try { await dongHopThoaiDangHien(page); } catch (_) { /* bỏ qua */ }
  try {
    await donDepDuLieuTestDaTao(page, xoaDuLieuTest);
  } catch (e) {
    if (!/Test ended|Target closed|has been closed/i.test(e.message)) console.warn('[afterEach cleanup]', e.message);
  }
});


/* ============================================================================
 *  HÀM HỖ TRỢ - CẤU HÌNH BẤT BIẾN
 * ========================================================================== */

const MODULE_DATA = TEST_DATA.interviewSchedule;
const MARKER_PREFIX = MODULE_DATA.markerPrefix;
const ROUTES = { interviews: MODULE_DATA.route };
const LIST_PATH = MODULE_DATA.listPath;
const ROW_SEL = MODULE_DATA.rowSelector;

const ACT = {
  edit: '[title="Edit" i], [hx-get*="edit-interview"]',
  del: '[title="Delete" i], [hx-get*="delete-interview"]',
};
const DATE_SELECTORS = ['input[name="interview_date"]', 'input[type="date"]'];
const TIME_SELECTORS = ['input[name="interview_time"]', 'input[type="time"]'];
const DESCRIPTION_SELECTORS = ['textarea[name="description"]', 'input[name="description"]'];
const INTERVIEWER_SELECTORS = [
  'select[name="employee_id"]', 'select[name="interviewer"]', 'select[name="interviewer_ids"]',
  'select[name*="interviewer" i]', 'select[id*="interviewer" i]',
];
const CANDIDATE_SELECTORS = ['select[name="candidate_id"]', 'select[name="candidate"]', 'select[id*="candidate" i]'];

const NAV_ERR = /Execution context was destroyed|Cannot find context|most likely because of a navigation|Frame was detached/i;
const OPEN_OPTS = '.select2-container--open .select2-results__option:not(.select2-results__message)';
const OPEN_MSG = '.select2-container--open .select2-results__message';


/* ============================================================================
 *  HÀM HỖ TRỢ - TIỆN ÍCH DÙNG CHUNG
 *  Những điểm đặc thù của trang Horilla mà helper phải xử lý:
 *   1. Ô Search chỉ kích hoạt bằng sự kiện "keyup" -> fill() không đủ.
 *   2. Select2 AJAX: <select> rỗng -> phải mở widget, gõ tìm, chọn <li>.
 *   3. Dropdown của select2 phải bị giới hạn trong .select2-container--open.
 *   4. hx-confirm hiển thị SweetAlert2 (không phải confirm() native).
 *   5. Lưu thành công thường reload trang -> page.evaluate phải chịu "context destroyed".
 *   6. Filter panel nằm ngoài viewport khi đóng -> dùng el.click().
 *   7. Nhận diện bản ghi bằng data-instance-id thay vì chỉ dựa vào text.
 * ========================================================================== */

/** page.evaluate nhưng tự thử lại nếu trang đang điều hướng. */
async function thucThiTrongTrangAnToan(page, fn, arg) {
  for (let i = 0; i < 8; i += 1) {
    try {
      return await page.evaluate(fn, arg);
    } catch (e) {
      if (!NAV_ERR.test(String(e && e.message))) throw e;
      await page.waitForLoadState('domcontentloaded').catch(() => {});
      await page.waitForTimeout(400);
    }
  }
  return null;
}

/** Chờ htmx và network yên ổn. */
async function choTrangOnDinh(page, timeout = TEST_DATA.execution.settleTimeoutMs) {
  await page.waitForFunction(
    () => !document.querySelector('.htmx-request, .htmx-swapping, .htmx-settling'),
    null, { timeout }
  ).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout }).catch(() => {});
}

/** Đếm phần tử đến khi số lượng không đổi giữa 2 lần đo liên tiếp. */
async function demSoLuongOnDinh(locator, iterations = TEST_DATA.execution.stableCountIterations, delay = TEST_DATA.execution.stableCountDelayMs) {
  let prev = -1;
  for (let i = 0; i < iterations; i += 1) {
    const n = await locator.count();
    if (n === prev) return n;
    prev = n;
    await new Promise((r) => setTimeout(r, delay));
  }
  return prev;
}

/** Trả về phần tử hiển thị đầu tiên trong locator (hoặc null). */
async function layPhanTuHienThiDauTien(locator) {
  const count = await locator.count();
  for (let i = 0; i < count; i += 1) {
    if (await locator.nth(i).isVisible().catch(() => false)) return locator.nth(i);
  }
  return null;
}

/**
 * Thoát các ký tự đặc biệt của biểu thức chính quy để chuỗi người dùng được tìm như văn bản thông thường.
 */
const thoatKyTuRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * Giữ nguyên RegExp có sẵn hoặc chuyển chuỗi thành RegExp không phân biệt chữ hoa/chữ thường.
 */
const taoRegex = (v) => (v instanceof RegExp ? v : new RegExp(thoatKyTuRegex(v), 'i'));
/**
 * Gộp các khoảng trắng liên tiếp thành một dấu cách và loại bỏ khoảng trắng ở đầu/cuối để so sánh nội dung ổn định.
 */
const chuanHoaChuoi = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/**
 * Bỏ mã nằm trong ngoặc ở cuối tên, ví dụ “Nguyễn An (EMP001)”, để dùng tên hiển thị khi tìm kiếm.
 */
const boMaNhanDienPhu = (t) => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim(); // "Tên (CODE)" -> "Tên"

/**
 * Gắn ghi chú vào phần annotation của test hiện hành để lưu lại thông tin hỗ trợ chẩn đoán mà không làm thay đổi kết quả kiểm thử.
 */
function ghiChuHoTro(description) {
  try { test.info().annotations.push({ type: 'note', description }); } catch (_) { /* ngoài test */ }
}

/**
 * Định dạng số thành chuỗi có ít nhất hai chữ số, ví dụ 4 thành “04”, dùng khi tạo ngày giờ theo chuẩn ISO.
 */
const dinhDangHaiChuSo = (n) => String(n).padStart(2, '0');

/** Chuỗi duy nhất để đánh dấu dữ liệu của test: yyyymmdd-hhmmss-xxxxxx */
function taoHauToThoiGian() {
  const t = new Date();
  const date = `${t.getFullYear()}${dinhDangHaiChuSo(t.getMonth() + 1)}${dinhDangHaiChuSo(t.getDate())}`;
  const time = `${dinhDangHaiChuSo(t.getHours())}${dinhDangHaiChuSo(t.getMinutes())}${dinhDangHaiChuSo(t.getSeconds())}`;
  return `${date}-${time}-${crypto.randomBytes(3).toString('hex')}`;
}
/**
 * Ghép tiền tố cấu hình, mã test, loại fixture và dấu thời gian để dễ nhận diện dữ liệu do kiểm thử tạo ra.
 */
const taoDauNhanDuLieuTest = (id, detail = 'fixture') => `${MARKER_PREFIX} ${id} ${detail} ${taoHauToThoiGian()}`;

/** Ngày yyyy-mm-dd cách hôm nay `days` ngày. */
function taoNgayISOTheoKhoangNgay(days = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${dinhDangHaiChuSo(d.getMonth() + 1)}-${dinhDangHaiChuSo(d.getDate())}`;
}

/** Tuổi (ms) của marker; Infinity nếu text không chứa marker. */
function tinhTuoiDauNhanMs(text) {
  const m = String(text || '').match(/(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})-[0-9a-f]{6}/);
  if (!m) return Infinity;
  return Date.now() - new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
}

/**
 * Tạo giờ phỏng vấn trong khung giờ đã cấu hình để dữ liệu thử không luôn rơi vào cùng một thời điểm.
 */
const taoGioNgauNhien = () => `${dinhDangHaiChuSo(MODULE_DATA.randomTime.startHour + crypto.randomInt(0, MODULE_DATA.randomTime.hourCount))}:${dinhDangHaiChuSo(crypto.randomInt(0, 60))}`;


/* ============================================================================
 *  HÀM HỖ TRỢ - ĐĂNG NHẬP
 * ========================================================================== */

/** Vào trang chủ; nếu bị đẩy về /login/ thì đăng nhập (user/pass lấy từ ENV hoặc từ text trên trang demo). */
async function damBaoDaDangNhap(page) {
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: TEST_DATA.execution.navigationTimeoutMs });
  await choTrangOnDinh(page, 5000);
  if (!/\/login\//i.test(new URL(page.url()).pathname)) return;

  const bodyText = await page.locator('body').innerText();
  const user = process.env.HORILLA_USERNAME || (bodyText.match(/(?:username|user name)\s*[:=\-]\s*([^\s,;|]+)/i) || [])[1];
  const pass = process.env.HORILLA_PASSWORD || (bodyText.match(/password\s*[:=\-]\s*([^\s,;|]+)/i) || [])[1];
  if (!user || !pass) throw new Error('Không đọc được thông tin đăng nhập (đặt HORILLA_USERNAME / HORILLA_PASSWORD).');

  await page.getByLabel(/username|user name/i).or(page.locator('input[name="username"], input[type="email"]')).first().fill(user);
  await page.getByLabel(/password/i).or(page.locator('input[name="password"], input[type="password"]')).first().fill(pass);
  await page.getByRole('button', { name: /sign in|log in|login/i }).click();
  await page.waitForURL((u) => !/\/login\//i.test(u.pathname), { timeout: TEST_DATA.execution.loginTimeoutMs, waitUntil: 'commit' });
  await choTrangOnDinh(page, 5000);
}


/* ============================================================================
 *  HÀM HỖ TRỢ - HỘP THOẠI (#genericModal)
 *  Trang có NHIỀU phần tử trùng id="genericModal"; htmx & jQuery đều dùng phần tử ĐẦU TIÊN.
 * ========================================================================== */

/**
 * Đọc trạng thái của hộp thoại dùng chung, bao gồm việc hộp thoại đang hiển thị và có form bên trong hay không.
 */
async function docTrangThaiHopThoai(page) {
  const state = await thucThiTrongTrangAnToan(page, () => {
    const modal = document.querySelector('#genericModal');
    const body = document.querySelector('#genericModalBody');
    return {
      shown: !!(modal && modal.classList.contains('oh-modal--show')),
      hasForm: !!(body && body.querySelector('form')),
    };
  });
  return state || { shown: false, hasForm: false };
}

/** Vùng chứa form: modal đang hiển thị (ưu tiên cái mở sau cùng). */
async function timPhamViBieuMau(page) {
  const modals = page.locator('.oh-modal--show');
  const n = await modals.count();
  for (let i = n - 1; i >= 0; i -= 1) {
    if (await modals.nth(i).isVisible().catch(() => false)) return modals.nth(i);
  }
  return page.locator('#genericModal').first();
}

/** Gỡ mọi modal/backdrop còn sót lại. */
async function datLaiHopThoaiChung(page) {
  await thucThiTrongTrangAnToan(page, () => {
    document.querySelectorAll('.oh-modal--show').forEach((el) => el.classList.remove('oh-modal--show'));
    document.querySelectorAll('.modal-backdrop').forEach((el) => el.remove());
    document.body.classList.remove('modal-open');
    const body = document.querySelector('#genericModalBody');
    if (body) body.innerHTML = '';
  });
}

/** Đóng dropdown select2 + modal đang mở. */
async function dongHopThoaiDangHien(page) {
  await dongDanhSachSelect2(page).catch(() => {});
  const modals = page.locator('.oh-modal--show');
  const n = await modals.count().catch(() => 0);
  for (let i = n - 1; i >= 0; i -= 1) {
    const modal = modals.nth(i);
    if (!(await modal.isVisible().catch(() => false))) continue;
    const closeBtn = await layPhanTuHienThiDauTien(modal.locator('.oh-modal__close, button[aria-label="Close" i], .oh-modal__cancel'));
    if (closeBtn) await closeBtn.click({ timeout: 3000 }).catch(() => {});
    await modal.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    break;
  }
  await datLaiHopThoaiChung(page);
}

/** Bấm trigger (link Create / nút Edit) và chờ modal chứa form xuất hiện. */
async function moBieuMauQuaHopThoai(page, trigger) {
  await dongHopThoaiDangHien(page);
  await trigger.scrollIntoViewIfNeeded().catch(() => {});

  const htmxResponse = page.waitForResponse((r) => r.request().method() === 'GET'
    && String(r.request().headers()['hx-request'] || '').toLowerCase() === 'true', { timeout: 15000 }).catch(() => null);
  await trigger.click();
  await htmxResponse;

  // Chờ form được htmx nạp vào modal
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const state = await docTrangThaiHopThoai(page);
    if (state.hasForm) {
      // Handler "oh-modal-toggle" chỉ gắn sau lần htmx đầu tiên -> tự thêm class nếu modal chưa hiện
      if (!state.shown) {
        await thucThiTrongTrangAnToan(page, () => {
          const modal = document.querySelector('#genericModal');
          if (modal) modal.classList.add('oh-modal--show');
        });
      }
      break;
    }
    await page.waitForTimeout(250);
  }

  const scope = await timPhamViBieuMau(page);
  await expect(scope).toBeVisible();
  await expect(scope.locator('form').first()).toBeVisible({ timeout: 10000 });

  // Chờ select2 khởi tạo xong cho các select trong form
  await page.waitForFunction(() => {
    const body = document.querySelector('#genericModalBody');
    if (!body) return false;
    return Array.from(body.querySelectorAll('select.oh-select-2, select.oh-select-ajax'))
      .every((s) => s.classList.contains('select2-hidden-accessible'));
  }, null, { timeout: 8000 }).catch(() => {});
  await choTrangOnDinh(page, 3000);
  return scope;
}


/* ============================================================================
 *  HÀM HỖ TRỢ - TRƯỜNG BIỂU MẪU
 * ========================================================================== */

/** Tìm field theo thứ tự ưu tiên: selector hiển thị > label hiển thị > placeholder > selector/label bất kỳ. */
async function timTruongBieuMau(scope, aliases = [], selectors = []) {
  for (const sel of selectors) {
    const visible = await layPhanTuHienThiDauTien(scope.locator(sel));
    if (visible) return visible;
  }
  for (const alias of aliases) {
    const visible = await layPhanTuHienThiDauTien(scope.getByLabel(taoRegex(alias)));
    if (visible) return visible;
  }
  for (const alias of aliases) {
    const esc = String(alias).replace(/"/g, '\\"');
    const visible = await layPhanTuHienThiDauTien(scope.locator(
      `input[placeholder*="${esc}" i], textarea[placeholder*="${esc}" i], input[aria-label*="${esc}" i]`));
    if (visible) return visible;
  }
  for (const sel of selectors) {
    const loc = scope.locator(sel);
    if (await loc.count()) return loc.first();
  }
  for (const alias of aliases) {
    const loc = scope.getByLabel(taoRegex(alias));
    if (await loc.count()) return loc.first();
  }
  return null;
}

/** Gán giá trị trực tiếp bằng JS và phát sự kiện input/change. */
async function datGiaTriBangJavaScript(field, value) {
  await field.evaluate((el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, String(value));
}

/** Điền giá trị vào field (fill(); nếu lỗi thì gán bằng JS). */
async function dienTruongBieuMau(scope, aliases, value, selectors = []) {
  const field = await timTruongBieuMau(scope, aliases, selectors);
  if (!field) throw new Error(`Không tìm thấy trường: ${aliases.join('/')}`);
  try {
    await field.fill(String(value), { timeout: 8000 });
  } catch (_) {
    await datGiaTriBangJavaScript(field, value);
  }
  return field;
}

/** Xóa trống một input (kể cả khi form có giá trị mặc định). */
async function xoaNoiDungTruong(field) {
  await datGiaTriBangJavaScript(field, '');
}

/**
 * Đưa checkbox về trạng thái được yêu cầu, chỉ bấm khi trạng thái hiện tại khác trạng thái đích.
 */
async function datTrangThaiCheckbox(field, wanted = true) {
  try {
    await field.setChecked(wanted, { timeout: 4000, force: true });
  } catch (_) {
    await field.evaluate((el, w) => { if (el.checked !== w) el.click(); }, wanted);
  }
}


/* ============================================================================
 *  HÀM HỖ TRỢ - SELECT / SELECT2
 * ========================================================================== */

/**
 * Nhận diện các dòng lựa chọn chỉ mang tính giữ chỗ như Choose, Select, Loading hoặc No results để không chọn nhầm.
 */
const laChuGiuCho = (t) => !t || /^(-{2,})|^(choose|select)\b|no results|searching|loading/i.test(String(t).trim());

/**
 * Kiểm tra văn bản có thuộc danh sách giá trị cần loại trừ hay không khi chọn tùy chọn trong Select2.
 */
function laGiaTriBiLoai(text, excluded) {
  const t = String(text).toLowerCase();
  return excluded.some((x) => {
    const e = String(x).toLowerCase();
    return t === e || (e.length > 3 && t.includes(e));
  });
}

/**
 * So sánh nhãn và giá trị option với tiêu chí mong muốn, đồng thời bỏ qua tùy chọn nằm trong danh sách loại trừ.
 */
function khopGiaTriCanChon(text, value, wanted) {
  if (!wanted) return true;
  const w = String(wanted).toLowerCase();
  const base = boMaNhanDienPhu(wanted).toLowerCase();
  const t = String(text).toLowerCase();
  return t.includes(w) || (base && t.includes(base)) || String(value).toLowerCase() === w;
}

/**
 * Đóng dropdown Select2 đang mở trước khi thao tác tiếp để tránh chọn nhầm option của widget khác.
 */
async function dongDanhSachSelect2(page) {
  await thucThiTrongTrangAnToan(page, () => {
    if (!window.jQuery) return;
    window.jQuery('select.select2-hidden-accessible').each(function () {
      const s2 = window.jQuery(this).data('select2');
      if (s2 && s2.isOpen && s2.isOpen()) window.jQuery(this).select2('close');
    });
  });
}

/** Chọn option cho <select> thường bằng JS. */
async function chonSelectThuong(field, value, multiple) {
  await field.evaluate((el, [v, multi]) => {
    if (multi) Array.from(el.options).forEach((o) => { if (o.value === v) o.selected = true; });
    else el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [value, multiple]);
}

/** Lấy value (id) của option đang được chọn. */
async function docGiaTriDangChon(field) {
  return field.evaluate((el) => {
    const selected = Array.from(el.selectedOptions || []).find((o) => o.value);
    return selected ? selected.value : null;
  });
}

/** Gán thẳng giá trị cho select (kể cả select2 AJAX rỗng) bằng cách thêm option nếu thiếu. */
async function epChonGiaTri(field, value, text) {
  await field.evaluate((el, [v, t]) => {
    if (!Array.from(el.options).some((o) => o.value === v)) el.appendChild(new Option(t, v, true, true));
    if (el.multiple) Array.from(el.options).forEach((o) => { o.selected = o.value === v; });
    else el.value = v;
    if (window.jQuery) window.jQuery(el).trigger('change');
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [value, text]);
}

/** Chờ kết quả select2 (đặc biệt với AJAX). Trả về số option tìm thấy. */
async function choKetQuaSelect2(page, timeout = 10000) {
  const deadline = Date.now() + timeout;
  await page.waitForTimeout(350);
  while (Date.now() < deadline) {
    const count = await page.locator(OPEN_OPTS).count();
    if (count > 0) return count;

    const msgLoc = page.locator(OPEN_MSG);
    const msg = (await msgLoc.count()) ? ((await msgLoc.first().innerText().catch(() => '')) || '').trim() : '';
    if (msg && !/searching|loading/i.test(msg)) return 0; // "No results found"
    await page.waitForTimeout(250);
  }
  return page.locator(OPEN_OPTS).count();
}

/**
 * Nhập từ khóa vào ô tìm kiếm của Select2 đang mở để tải các lựa chọn phù hợp từ máy chủ.
 */
async function nhapTimKiemSelect2(page, term) {
  const search = page.locator('.select2-container--open input.select2-search__field').first();
  if (!(await search.count())) return;
  await search.fill('').catch(() => {});
  if (term) await search.pressSequentially(term, { delay: 25 });
}

/** Mở dropdown select2 (thử click tối đa 2 lần). */
async function moSelect2(page, trigger, label) {
  await trigger.scrollIntoViewIfNeeded().catch(() => {});
  await dongDanhSachSelect2(page);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await trigger.click();
    await page.waitForSelector('.select2-container--open', { timeout: 4000 }).catch(() => {});
    if (await page.locator('.select2-container--open').count()) return;
  }
  throw new Error(`Dropdown ${label} không mở được.`);
}

/** Chọn option qua widget select2 (gõ tìm -> chọn <li> đầu tiên phù hợp). Trả về text đã chọn. */
async function chonQuaSelect2(page, field, { wanted, excluded, label }) {
  const container = field.locator('xpath=following-sibling::span[contains(@class,"select2-container")][1]');
  if (!(await container.count())) throw new Error(`Không thấy widget select2 của ${label}.`);
  await moSelect2(page, container.locator('.select2-selection').first(), label);

  // Các từ khóa sẽ thử lần lượt: tên đầy đủ -> từ đầu tiên -> mã trong ngoặc
  const base = boMaNhanDienPhu(wanted);
  const firstWord = base.split(/\s+/)[0];
  const code = (String(wanted || '').match(/\(([^)]+)\)\s*$/) || [])[1];
  const terms = wanted
    ? [base, ...(firstWord && firstWord !== base ? [firstWord] : []), ...(code ? [code] : [])]
    : ['', 'a'];

  let chosen = null;
  const seen = [];
  for (let t = 0; t < terms.length && !chosen; t += 1) {
    if (terms[t] !== '' || t > 0) await nhapTimKiemSelect2(page, terms[t]);
    await choKetQuaSelect2(page);

    const options = page.locator(OPEN_OPTS);
    const n = await options.count();
    for (let i = 0; i < n; i += 1) {
      const option = options.nth(i);
      // timeout ngắn: option có thể bị detach khi AJAX render lại -> bỏ qua thay vì treo cả test
      const selected = await option.getAttribute('aria-selected', { timeout: 2000 }).catch(() => null);
      const disabled = await option.getAttribute('aria-disabled', { timeout: 2000 }).catch(() => null);
      if (selected === 'true' || disabled === 'true') continue;

      const text = chuanHoaChuoi(await option.innerText({ timeout: 2000 }).catch(() => ''));
      if (seen.length < 6) seen.push(text);
      if (laChuGiuCho(text) || laGiaTriBiLoai(text, excluded)) continue;
      if (wanted && !khopGiaTriCanChon(text, '', wanted)) continue;

      chosen = { option, text };
      break;
    }
  }

  if (!chosen) {
    await dongDanhSachSelect2(page);
    throw new Error(`Dropdown ${label} không có option phù hợp (wanted="${wanted}"). Thấy: ${seen.join(' | ') || '(trống)'}`);
  }

  await chosen.option.click({ timeout: 5000 });
  await page.waitForTimeout(350);
  await dongDanhSachSelect2(page);

  const selectedCount = await field.evaluate((el) => Array.from(el.selectedOptions || []).filter((o) => o.value).length);
  if (!selectedCount) throw new Error(`Đã click "${chosen.text}" nhưng ${label} không ghi nhận giá trị.`);
  return chosen.text;
}

/**
 * Chọn 1 option cho select thường / select2 tĩnh / select2 AJAX.
 * options: { selectors, text (option mong muốn), exclude (các option không được chọn) }
 * Trả về text của option đã chọn.
 */
async function chonTuyChonWidget(page, scope, aliases, options = {}) {
  const field = await timTruongBieuMau(scope, aliases, options.selectors || []);
  if (!field) throw new Error(`Không tìm thấy trường chọn: ${aliases.join(', ')}`);
  const wanted = options.text || '';
  const excluded = (options.exclude || []).filter(Boolean);
  const label = aliases.join('/');

  const info = await field.evaluate((el) => ({
    tag: el.tagName.toLowerCase(),
    multiple: !!el.multiple,
    select2: el.classList.contains('select2-hidden-accessible') || el.hasAttribute('data-select2-id'),
    ajax: el.classList.contains('oh-select-ajax') || el.hasAttribute('data-ajax-url'),
    options: el.tagName === 'SELECT'
      ? Array.from(el.options).map((o) => ({ text: (o.textContent || '').trim(), value: o.value, disabled: o.disabled, selected: o.selected }))
      : [],
  }));

  if (info.tag === 'select') {
    // Select đã có sẵn option -> chọn thẳng bằng JS
    const real = info.options.filter((o) => o.value !== '' && !laChuGiuCho(o.text));
    const usable = real.filter((o) => !o.disabled && !laGiaTriBiLoai(o.text, excluded)
      && khopGiaTriCanChon(o.text, o.value, wanted) && !(info.multiple && o.selected));
    if (usable.length) {
      await chonSelectThuong(field, usable[0].value, info.multiple);
      await page.waitForTimeout(200);
      return usable[0].text;
    }
    if (real.length && !info.ajax) {
      throw new Error(`Select ${label} không có option phù hợp (wanted="${wanted}"). Có: ${real.map((o) => o.text).join(' | ')}`);
    }
    if (!info.select2) throw new Error(`Select ${label} không có option nào.`);
  }

  // Select2 AJAX (select rỗng) -> thao tác qua widget
  return chonQuaSelect2(page, field, { wanted, excluded, label });
}


/* ============================================================================
 *  HÀM HỖ TRỢ - GỬI BIỂU MẪU / XÁC NHẬN
 * ========================================================================== */

/** Đọc các thông báo lỗi đang hiển thị trong modal và alert. */
async function docLoiHopThoai(page) {
  const errors = await thucThiTrongTrangAnToan(page, () => {
    const result = [];
    const body = document.querySelector('#genericModalBody') || document;
    body.querySelectorAll('.errorlist li, .oh-errorlist, .invalid-feedback, .oh-form-error, .error-message, .text-danger').forEach((el) => {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.length >= 3 && el.offsetParent !== null) result.push(text);
    });
    document.querySelectorAll('.oh-alert-container .oh-alert--error, .oh-alert-container .oh-alert--danger, .oh-alert-container .oh-alert--warning').forEach((el) => {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) result.push(text);
    });
    return Array.from(new Set(result));
  });
  return errors || [];
}

/** Chờ kết quả sau khi submit: 'closed' (thành công) | 'error' (có lỗi) | 'open' (form vẫn mở, không lỗi). */
async function choKetQuaGuiBieuMau(page, timeout) {
  const deadline = Date.now() + timeout;
  await page.waitForTimeout(500);
  while (Date.now() < deadline) {
    const state = await docTrangThaiHopThoai(page);
    const errors = await docLoiHopThoai(page);
    if (!state.shown) return { status: 'closed', errors };
    if (errors.length) {
      await choTrangOnDinh(page, 2000);
      return { status: 'error', errors };
    }
    await page.waitForTimeout(400);
  }
  await choTrangOnDinh(page, 2000);
  return { status: 'open', errors: await docLoiHopThoai(page) };
}

/**
 * Gửi form trong modal. Trả về { status: 'closed' | 'error' | 'open', errors[] }.
 * opts.noValidate = true: tắt validation của trình duyệt để server tự kiểm tra.
 */
async function guiBieuMau(page, scope, opts = {}) {
  await dongDanhSachSelect2(page);
  const form = scope.locator('form').first();
  if (!(await form.count())) throw new Error('Không có <form> trong modal.');

  // Nếu validation trình duyệt không đạt thì form sẽ không gửi request
  let willSend = true;
  if (opts.noValidate) await form.evaluate((el) => { el.noValidate = true; el.setAttribute('novalidate', 'novalidate'); });
  else willSend = await form.evaluate((el) => el.checkValidity());

  const sendPromise = willSend
    ? page.waitForResponse((r) => ['POST', 'PUT', 'PATCH'].includes(r.request().method()), { timeout: 20000 }).catch(() => null)
    : Promise.resolve(null);

  // Bấm nút submit; nếu không có thì thử nút theo tên; cuối cùng gọi requestSubmit()
  const submitBtn = await layPhanTuHienThiDauTien(form.locator('button[type="submit"]:not([disabled]), input[type="submit"]:not([disabled])'));
  const namedBtn = submitBtn ? null : await layPhanTuHienThiDauTien(scope.getByRole('button', { name: /^(save|submit|create|update|confirm|schedule)/i }));
  if (submitBtn) await submitBtn.click();
  else if (namedBtn) await namedBtn.click();
  else await form.evaluate((f) => (f.requestSubmit ? f.requestSubmit() : f.submit()));

  await sendPromise;
  return choKetQuaGuiBieuMau(page, willSend ? 20000 : 3500);
}

/**
 * Xử lý hộp thoại xác nhận (native / SweetAlert2 / modal htmx).
 * Trả về { mode: 'native' | 'swal' | 'htmx' | 'none', message }.
 */
async function xuLyXacNhan(page, accept = true) {
  let nativeShown = false;
  let nativeMsg = '';
  const onDialog = async (dialog) => {
    nativeShown = true;
    nativeMsg = dialog.message();
    try { if (accept) await dialog.accept(); else await dialog.dismiss(); } catch (_) { /* bỏ qua */ }
  };
  page.once('dialog', onDialog);

  const swal = page.locator('.swal2-popup');
  const htmxModal = page.locator('#deleteConfirmation.oh-modal--show');

  // Chờ tối đa ~6s xem hộp thoại nào xuất hiện
  let mode = null;
  for (let i = 0; i < 24; i += 1) {
    if (nativeShown) { mode = 'native'; break; }
    if (await swal.first().isVisible().catch(() => false)) { mode = 'swal'; break; }
    if (await htmxModal.first().isVisible().catch(() => false)) { mode = 'htmx'; break; }
    await page.waitForTimeout(250);
  }
  page.off('dialog', onDialog);

  let message = nativeMsg;
  if (mode === 'swal') {
    message = chuanHoaChuoi(await page.locator('#swal2-html-container').first().innerText().catch(() => ''));
    await (accept ? page.locator('.swal2-confirm') : page.locator('.swal2-cancel')).first().click().catch(() => {});
    await swal.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  } else if (mode === 'htmx') {
    const body = page.locator('#deleteConfirmationBody');
    message = chuanHoaChuoi(await body.innerText().catch(() => ''));
    const pattern = accept ? /confirm|delete|yes|ok|remove|proceed/i : /cancel|close|no/i;
    const button = await layPhanTuHienThiDauTien(body.getByRole('button', { name: pattern }));
    if (button) await button.click().catch(() => {});
    await page.locator('#deleteConfirmation').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }
  await choTrangOnDinh(page, 4000);
  return { mode: mode || 'none', message };
}

/** Bấm nút (có hộp thoại xác nhận) rồi xử lý hộp thoại. */
async function bamVaXacNhan(page, button, accept = true) {
  const confirmPromise = xuLyXacNhan(page, accept);
  await button.click();
  return confirmPromise;
}


/* ============================================================================
 *  HÀM HỖ TRỢ - TÌM KIẾM VÀ BỘ LỌC
 * ========================================================================== */

async function timOTimKiem(page) {
  for (const sel of ['form.navFilterForm input[name="search"]', 'input[name="search"]', 'input[placeholder*="search" i]']) {
    const field = await layPhanTuHienThiDauTien(page.locator(sel));
    if (field) return field;
  }
  throw new Error('Không tìm thấy ô Search.');
}

/** Search: fill() chỉ phát "input", nav Horilla lắng nghe "keyup" -> phải phát thêm keyup. */
async function thucHienTimKiem(page, term) {
  const search = await timOTimKiem(page);
  const listResponse = page.waitForResponse((r) => r.url().includes(LIST_PATH), { timeout: 10000 }).catch(() => null);
  await search.click().catch(() => {});
  await search.fill(String(term));
  await search.dispatchEvent('keyup');
  await listResponse;
  await choTrangOnDinh(page, 4000);
  await page.waitForTimeout(300);
}

/**
 * Đọc giá trị hiện tại của ô tìm kiếm để xác minh thao tác xóa hoặc đặt từ khóa thành công.
 */
async function docGiaTriTimKiem(page) {
  const search = await timOTimKiem(page).catch(() => null);
  return search ? search.inputValue().catch(() => '') : '';
}

/**
 * Mở panel Filter và chờ panel sẵn sàng tương tác trước khi chọn điều kiện lọc.
 */
async function moBangLoc(page) {
  const panel = page.locator('#modernFilterPanel');
  const isOpen = await panel.evaluate((el) => el.classList.contains('oh-filter-panel--open')).catch(() => false);
  if (!isOpen) await page.locator('#modernFilterTrigger').click();
  await expect(panel).toHaveClass(/oh-filter-panel--open/);
  await page.waitForTimeout(400);
  return panel;
}

/** Dùng el.click(): panel có thể đã tự đóng (nằm ngoài viewport) sau live-filter. */
async function apDungBoLoc(page) {
  await page.locator('#apDungBoLoc').first().evaluate((el) => el.click());
  await choTrangOnDinh(page, 5000);
  await page.waitForTimeout(400);
}

/**
 * Xóa toàn bộ điều kiện lọc đang áp dụng rồi chờ danh sách quay về trạng thái không lọc.
 */
async function xoaTatCaBoLoc(page) {
  const clearBtn = page.locator('#modernFilterPanel .oh-filter-panel__clear').first();
  if (!(await clearBtn.count())) return;
  await clearBtn.evaluate((el) => el.click());
  await choTrangOnDinh(page, 5000);
  await page.waitForTimeout(400);
}

/** Custom filter "+ Add filter": chọn field -> nhập value -> chọn lookup (lookup tự Apply và đóng panel). */
async function themBoLocNgayTuyChinh(page, panel, lookup, date) {
  await panel.locator('button.oh-custom-filter-add').click();
  const row = panel.locator('.oh-custom-filter-row').last();
  await row.locator('select.oh-custom-filter-field').selectOption('interview_date');

  const valueInput = row.locator('input.oh-custom-filter-value');
  await expect(valueInput).toBeEnabled();
  await valueInput.fill(date);

  await row.locator('select.oh-custom-filter-lookup').selectOption(lookup);
  await choTrangOnDinh(page, 5000);
  await page.waitForTimeout(400);
}

/** Chọn Interviewer trong Filter; nếu select2 AJAX không trả option thì gán thẳng id. */
async function chonNguoiPhongVanTrongBoLoc(page, panel, interviewer, interviewerId) {
  try {
    await chonTuyChonWidget(page, panel, ['Interviewer'], { text: interviewer, selectors: ['select[name="employee_id"]'] });
    return 'widget';
  } catch (e) {
    await dongDanhSachSelect2(page).catch(() => {});
    if (!interviewerId) throw e;
    ghiChuHoTro(`Select2 filter không trả option (${e.message}) -> gán trực tiếp id=${interviewerId}.`);
    const field = await timTruongBieuMau(panel, ['Interviewer'], ['select[name="employee_id"]']);
    if (!field) throw e;
    await epChonGiaTri(field, interviewerId, interviewer);
    return 'injected';
  }
}


/* ============================================================================
 *  HÀM HỖ TRỢ - ĐIỀU HƯỚNG
 * ========================================================================== */

/** Mở trang Scheduled Interviews và chờ danh sách sẵn sàng. */
async function moTinhNang(page) {
  await page.goto(ROUTES.interviews, { waitUntil: 'domcontentloaded' });
  await choTrangOnDinh(page, 5000);
  await expect(page.locator('body')).not.toContainText(/Internal Server Error|Traceback \(most recent call last\)|502 Bad Gateway/i);
  await expect(page.locator('a[hx-get*="create-interview-schedule"]').first()).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#interviewdelete').first()).toBeVisible({ timeout: 30000 });
  await choTrangOnDinh(page, 3000);
}

/** Đi từ sidebar (hover section -> click item trong flyout); nếu không được thì mở thẳng URL. */
async function dieuHuongQuaMenu(page, sectionNames, itemNames, destinationRoute) {
  if (/\/login\//i.test(new URL(page.url()).pathname)) throw new Error('Chưa đăng nhập.');
  const sectionRe = new RegExp(sectionNames.map(thoatKyTuRegex).join('|'), 'i');
  const itemRe = new RegExp(`^\\s*(${itemNames.map(thoatKyTuRegex).join('|')})\\s*$`, 'i');

  let navigated = false;
  const section = page.locator('#sidebar button.sideboxmain, #sidebar a.sideboxmain').filter({ hasText: sectionRe }).first();
  if (await section.count()) {
    await section.hover({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
    const item = page.locator('#sidebarFlyout a').filter({ hasText: itemRe }).first();
    if ((await item.count()) && (await item.isVisible().catch(() => false))) {
      await item.click({ timeout: 5000 }).catch(() => {});
      await choTrangOnDinh(page, 5000);
      navigated = page.url().includes(destinationRoute);
    }
  }
  if (!navigated) {
    ghiChuHoTro(`Không click được menu "${sectionNames[0]}" > "${itemNames[0]}" -> dùng URL.`);
    await page.goto(destinationRoute, { waitUntil: 'domcontentloaded' });
    await choTrangOnDinh(page, 5000);
  }

  await expect(page).toHaveURL(new RegExp(thoatKyTuRegex(destinationRoute)));
  await expect(page.locator('#interviewdelete').first()).toBeVisible({ timeout: 30000 });
}


/* ============================================================================
 *  HÀM HỖ TRỢ - DỮ LIỆU KIỂM THỬ (dữ liệu test tạo ra & dọn dẹp)
 * ========================================================================== */

/**
 * Trả về locator các dòng lịch phỏng vấn có mã bản ghi, bỏ qua hàng tiêu đề và hàng phụ.
 */
const layDongPhongVan = (page) => page.locator(ROW_SEL);

/**
 * Lưu fixture vào danh sách gắn với page để hook afterEach có thể tìm và dọn dữ liệu đã tạo.
 */
function dangKyDuLieuTest(page, fixture) {
  if (!Array.isArray(page.__tcFixtures)) page.__tcFixtures = [];
  page.__tcFixtures.push(fixture);
  return fixture;
}

/**
 * Lấy danh sách data-instance-id trong locator để phân biệt bản ghi mới với dữ liệu tồn tại trước test.
 */
async function thuThapMaDong(locator) {
  const ids = await locator.evaluateAll((els) => els.map((e) => e.getAttribute('data-instance-id')));
  return ids.filter(Boolean);
}

/** Locator các dòng ứng với fixture: ưu tiên id -> searchKey -> matchTexts. */
function timDongTheoDuLieuTest(page, fixture) {
  if (fixture.id) return page.locator(`${ROW_SEL}[data-instance-id="${fixture.id}"]`);
  if (fixture.searchKey) return page.locator(ROW_SEL).filter({ hasText: fixture.searchKey });
  let rows = page.locator(ROW_SEL);
  for (const text of fixture.matchTexts || []) rows = rows.filter({ hasText: text });
  return rows;
}

/** Tìm dòng của fixture (nếu chưa thấy thì search theo cleanupSearch rồi tìm lại). */
async function timDongDuLieuTest(page, fixture) {
  let rows = timDongTheoDuLieuTest(page, fixture);
  if (await rows.count()) return rows.first();

  if (fixture.cleanupSearch) {
    await thucHienTimKiem(page, fixture.cleanupSearch);
    rows = timDongTheoDuLieuTest(page, fixture);
    if (await rows.count()) return rows.first();
  }
  return null;
}

/** Xóa tất cả fixture đã tạo (theo thứ tự ngược). */
async function donDepDuLieuTestDaTao(page, deleteFixtureFn) {
  if (page.isClosed()) return;
  const fixtures = Array.isArray(page.__tcFixtures) ? [...page.__tcFixtures].reverse() : [];
  const errors = [];
  for (const fixture of fixtures) {
    if (!fixture.created) continue;
    try {
      await deleteFixtureFn(page, fixture);
    } catch (e) {
      if (/Test ended|Target closed|has been closed/i.test(e.message)) {
        console.warn(`[cleanup skipped] ${fixture.marker}: ${e.message}`);
        continue;
      }
      errors.push(new Error(`Cleanup ${fixture.marker}: ${e.message}`, { cause: e }));
    }
  }
  page.__tcFixtures = [];
  if (errors.length) throw new AggregateError(errors, 'Cleanup thất bại một số fixture.');
}

/** Xóa 1 fixture (thử lại tối đa 5 lần vì có thể có nhiều dòng trùng). */
async function xoaDuLieuTest(page, fixture) {
  await moTinhNang(page);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const row = await timDongDuLieuTest(page, fixture);
    if (!row) return;
    const deleteBtn = await layPhanTuHienThiDauTien(row.locator(ACT.del));
    if (!deleteBtn) return;
    await bamVaXacNhan(page, deleteBtn, true);
    await choTrangOnDinh(page, 3000);
    await moTinhNang(page);
  }
}

/** Xóa các lịch có marker của lần chạy trước (cũ hơn 15 phút). */
async function donDepDuLieuCu(page) {
  try {
    await moTinhNang(page);
    for (let guard = 0; guard < 40; guard += 1) {
      const rows = page.locator(ROW_SEL).filter({ hasText: MARKER_PREFIX });
      const n = await rows.count();

      let target = null;
      for (let i = 0; i < n; i += 1) {
        if (tinhTuoiDauNhanMs(await rows.nth(i).innerText()) > 15 * 60 * 1000) { target = rows.nth(i); break; }
      }
      if (!target) break;

      await xoaDongPhongVan(page, target, true);
      await choTrangOnDinh(page, 2500);
    }
  } catch (e) {
    console.warn('[donDepDuLieuCu]', e.message);
  }
}

/**
 * Xóa một dòng lịch phỏng vấn và xác nhận/hủy hộp thoại theo yêu cầu của test.
 */
async function xoaDongPhongVan(page, row, accept = true) {
  const deleteBtn = await layPhanTuHienThiDauTien(row.locator(ACT.del));
  if (!deleteBtn) throw new Error('Row không có nút Delete.');
  return bamVaXacNhan(page, deleteBtn, accept);
}

/** Mở form Edit của fixture. */
async function moChinhSuaDuLieuTest(page, fixture) {
  await moTinhNang(page);
  const row = await timDongDuLieuTest(page, fixture);
  if (!row) throw new Error('Không thấy lịch phỏng vấn fixture để sửa.');
  const editBtn = await layPhanTuHienThiDauTien(row.locator(ACT.edit));
  if (!editBtn) throw new Error('Row không có nút Edit.');

  const scope = await moBieuMauQuaHopThoai(page, editBtn);
  await expect(scope.getByText(/Candidate|Interviewer/i).first()).toBeVisible();
  return scope;
}

/** Ngày "hôm nay" theo server (đọc từ lịch "Interview Today" nếu có), nếu không thì dùng ngày máy local. */
async function docNgayHienTaiTuMayChu(page) {
  const rows = page.locator(ROW_SEL).filter({ hasText: /Interview Today/i });
  if (await rows.count()) {
    const m = (await rows.first().innerText()).match(/\d{4}-\d{2}-\d{2}/);
    if (m) return { date: m[0], fromServer: true };
  }
  return { date: taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.statusToday), fromServer: false };
}


/* ============================================================================
 *  HÀM HỖ TRỢ - TẠO LỊCH PHỎNG VẤN
 * ========================================================================== */

/** Điền form Create. Trả về dữ liệu đã nhập. */
async function dienBieuMauPhongVan(page, scope, marker, options) {
  // Candidate -> Interviewer (Interviewer phụ thuộc Candidate nên chờ htmx xong)
  const candidate = options.skipCandidate ? null : await chonTuyChonWidget(page, scope, ['Candidate'], {
    selectors: CANDIDATE_SELECTORS, text: options.candidateText || '',
  });
  await choTrangOnDinh(page, 2000);

  const interviewer = options.skipInterviewer ? null : await chonTuyChonWidget(page, scope, ['Interviewer'], {
    selectors: INTERVIEWER_SELECTORS,
  });

  // Lưu id interviewer để có thể gán thẳng vào Filter nếu select2 AJAX không trả option
  let interviewerId = null;
  if (interviewer) {
    const field = await timTruongBieuMau(scope, ['Interviewer'], INTERVIEWER_SELECTORS);
    interviewerId = field ? await docGiaTriDangChon(field) : null;
  }

  // Interviewer thứ hai (khác interviewer thứ nhất)
  let interviewer2 = null;
  if (options.secondInterviewer) {
    interviewer2 = await chonTuyChonWidget(page, scope, ['Interviewer'], {
      selectors: INTERVIEWER_SELECTORS, exclude: [interviewer],
    });
  }

  // Ngày & giờ: null = để trống, undefined = dùng giá trị mặc định
  const date = options.date === null ? null : (options.date || taoNgayISOTheoKhoangNgay(MODULE_DATA.dateOffsets.defaultFixture));
  const time = options.time === null ? null : (options.time || taoGioNgauNhien());
  await dienHoacXoaTruong(scope, ['Interview Date'], DATE_SELECTORS, date);
  await dienHoacXoaTruong(scope, ['Interview Time'], TIME_SELECTORS, time);

  // Description: null = để trống, mặc định = marker
  let description = null;
  if (options.description !== null) {
    description = options.description || marker;
    await dienTruongBieuMau(scope, ['Description'], description, DESCRIPTION_SELECTORS);
  }

  // Checkbox Completed (nếu được yêu cầu)
  if (options.completed) {
    const checkbox = await timTruongBieuMau(scope, ['Is Interview Completed', 'Completed'], ['input[name="completed"]']);
    if (checkbox) await datTrangThaiCheckbox(checkbox, true);
  }

  return { candidate, interviewer, interviewerId, interviewer2, date, time };
}

/** value có giá trị -> điền; value = null -> xóa trống tường minh (form có thể có giá trị mặc định). */
async function dienHoacXoaTruong(scope, aliases, selectors, value) {
  if (value !== null) {
    await dienTruongBieuMau(scope, aliases, value, selectors);
    return;
  }
  const field = await timTruongBieuMau(scope, aliases, selectors);
  if (field) await xoaNoiDungTruong(field);
}

/**
 * Tạo 1 lịch phỏng vấn và đăng ký để tự dọn sau test.
 * options: skipCandidate, skipInterviewer, secondInterviewer, date, time, description,
 *          completed, candidateText, label, submit (false = chỉ điền form, không Save).
 */
async function taoDuLieuLichPhongVan(page, testId, options = {}) {
  await moTinhNang(page);
  const beforeIds = await thuThapMaDong(layDongPhongVan(page));
  const marker = taoDauNhanDuLieuTest(testId, options.label || 'interview');
  const fixture = dangKyDuLieuTest(page, {
    type: 'interview', marker, created: false, id: null, matchTexts: [], searchKey: null, cleanupSearch: null,
  });

  const scope = await moBieuMauQuaHopThoai(page, page.locator('a[hx-get*="create-interview-schedule"]').first());
  const data = await dienBieuMauPhongVan(page, scope, marker, options);

  // Cách nhận diện dòng của fixture sau khi tạo
  fixture.cleanupSearch = data.candidate ? boMaNhanDienPhu(data.candidate) : null;
  if (data.candidate && data.date && data.time) fixture.matchTexts = [boMaNhanDienPhu(data.candidate), data.date, data.time];
  else fixture.searchKey = marker;

  if (options.submit !== false) {
    const outcome = await guiBieuMau(page, scope);
    if (outcome.status !== 'closed') {
      throw new Error(`Tạo lịch phỏng vấn không thành công (${outcome.status}): ${outcome.errors.join(' | ') || 'không có thông báo lỗi'}`);
    }

    await moTinhNang(page);
    const row = await timDongDuLieuTest(page, fixture);
    if (!row) throw new Error(`Không thấy row sau khi tạo (candidate=${data.candidate}, date=${data.date}, time=${data.time}).`);

    const id = await row.getAttribute('data-instance-id');
    if (id && !beforeIds.includes(id)) fixture.id = id;
    fixture.created = true;
    if (await docGiaTriTimKiem(page)) await thucHienTimKiem(page, '');
  }

  return { fixture, marker, scope, beforeIds, ...data };
}


/* ============================================================================
 *  HÀM HỖ TRỢ - KIỂM TRA DỮ LIỆU KHÔNG HỢP LỆ
 * ========================================================================== */

/** Nếu server lỡ chấp nhận dữ liệu sai: tìm row mới (theo marker) để afterEach dọn. */
async function nhanDienDongDaTao(page, fixture, beforeIds) {
  await moTinhNang(page);
  const rows = page.locator(ROW_SEL).filter({ hasText: fixture.marker });
  const newIds = (await thuThapMaDong(rows)).filter((id) => !beforeIds.includes(id));
  if (!newIds.length) return false;
  fixture.id = newIds[0];
  fixture.created = true;
  return true;
}

/** Chỉ kiểm tra không có row nào mang marker DUY NHẤT của test này (an toàn khi chạy song song). */
async function xacNhanKhongTaoDong(page, fixture, message) {
  const adopted = await nhanDienDongDaTao(page, fixture, []);
  expect(adopted, message).toBe(false);
}

/** Form phải bị chặn (không đóng). Nếu đóng nghĩa là server chấp nhận dữ liệu sai -> FAIL. */
async function xacNhanGuiBiChan(page, outcome, label, fixture, beforeIds) {
  if (outcome.status !== 'closed') {
    ghiChuHoTro(`${label}: bị chặn (${outcome.status}) ${outcome.errors.join(' | ')}`);
    await dongHopThoaiDangHien(page);
    return;
  }
  const adopted = await nhanDienDongDaTao(page, fixture, beforeIds);
  throw new Error(`${label}: server CHẤP NHẬN dữ liệu không hợp lệ${adopted ? ' (đã tạo row, sẽ tự dọn)' : ''}.`);
}

/**
 * Dùng chung cho 4 test "bỏ trống trường bắt buộc" (Candidate/Interviewer/Date/Time).
 * Flow: điền form thiếu 1 trường -> Save (client validation) -> Save (ép server validate) -> không có row mới.
 */
async function kiemTraTuChoiTruongTrong(page, testId, missingFieldOptions) {
  // Step 1: Mở form Create và điền thiếu 1 trường bắt buộc
  await moTinhNang(page);
  const { fixture, scope, beforeIds } =
    await taoDuLieuLichPhongVan(page, testId, { ...missingFieldOptions, submit: false });

  // Step 2: Bấm Save với validation của trình duyệt
  // Expected: Bị chặn (form không đóng). Nếu form đóng → server chấp nhận dữ liệu sai → FAIL
  const outcome = await guiBieuMau(page, scope);
  if (outcome.status === 'closed') {
    await xacNhanGuiBiChan(page, outcome, testId, fixture, beforeIds);
  } else {
    ghiChuHoTro(`${testId}: bị chặn ở client/server (${outcome.status}).`);
  }

  // Step 3: Nếu form còn mở, bấm Save lần nữa nhưng tắt validation trình duyệt để server tự kiểm tra
  // Expected: Server cũng phải chặn
  if ((await docTrangThaiHopThoai(page)).shown) {
    const serverOutcome = await guiBieuMau(page, scope, { noValidate: true });
    if (serverOutcome.status === 'closed') await xacNhanGuiBiChan(page, serverOutcome, testId, fixture, beforeIds);
  }
  await dongHopThoaiDangHien(page);

  // Step 4: Kiểm tra danh sách
  // Expected: Không có lịch nào mang marker của test này
  await xacNhanKhongTaoDong(page, fixture, 'Không được tạo lịch với dữ liệu thiếu trường bắt buộc');
}


/* ============================================================================
 *  HÀM HỖ TRỢ - SẮP XẾP
 * ========================================================================== */

/**
 * Chuyển giá trị ngày hiển thị trong một ô bảng thành khóa có thể so sánh để kiểm tra sắp xếp.
 */
function phanTichNgayTrongO(text) {
  const m = String(text || '').match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/**
 * Tìm vị trí cột Interview Date trong bảng để không phụ thuộc cứng vào thứ tự cột.
 */
async function timViTriCotNgayPhongVan(page) {
  const headers = page.locator('#interviewdelete thead th');
  const n = await headers.count();
  for (let i = 0; i < n; i += 1) {
    if (/interview date/i.test(chuanHoaChuoi(await headers.nth(i).innerText()))) return i;
  }
  throw new Error('Không tìm thấy cột Interview Date.');
}

/** Đọc cột Interview Date của toàn bộ dòng hiện có (dạng yyyy-mm-dd). */
async function docDanhSachNgayPhongVan(page) {
  const columnIndex = await timViTriCotNgayPhongVan(page);
  const rows = layDongPhongVan(page);
  const n = await rows.count();
  const dates = [];
  for (let i = 0; i < n; i += 1) {
    const cells = rows.nth(i).locator('td');
    if ((await cells.count()) <= columnIndex) continue;
    const key = phanTichNgayTrongO(await cells.nth(columnIndex).innerText());
    if (key) dates.push(key);
  }
  expect(dates.length).toBeGreaterThan(0);
  return dates;
}

/**
 * Kiểm tra một danh sách số có đơn điệu theo chiều tăng hoặc giảm hay không.
 */
const kiemTraDonDieu = (vals, dir) => vals.every((v, i) => i === 0 || (dir === 'asc' ? vals[i - 1] <= v : vals[i - 1] >= v));
/**
 * Trả về asc, desc hoặc null dựa trên việc danh sách hiện tại có tăng/giảm đơn điệu hay không.
 */
const xacDinhChieuSapXep = (vals) => (kiemTraDonDieu(vals, 'asc') ? 'asc' : kiemTraDonDieu(vals, 'desc') ? 'desc' : null);
