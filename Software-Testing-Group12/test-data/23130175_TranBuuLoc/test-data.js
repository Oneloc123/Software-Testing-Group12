/**
 * ============================================================================
 * TEST DATA & CẤU HÌNH PLAYWRIGHT
 * ============================================================================
 * Chỉnh các giá trị trong file này để thay đổi môi trường chạy và dữ liệu mẫu.
 * Không cần sửa trực tiếp trong các file *.spec.js đối với các mục đã cấu hình.
 *
 * Thứ tự ưu tiên URL: biến môi trường HORILLA_BASE_URL -> baseUrl bên dưới.
 * Thông tin đăng nhập vẫn lấy từ HORILLA_USERNAME / HORILLA_PASSWORD (hoặc
 * các biến tương đương đã được hỗ trợ trong từng module); không lưu mật khẩu ở đây.
 */
'use strict';

module.exports = {
  /** URL gốc của ứng dụng Horilla. Có thể ghi đè bằng biến môi trường. */
  baseUrl: process.env.HORILLA_BASE_URL || 'https://hr.demo.horilla.com',

  /** Các ngưỡng thời gian chung (đơn vị mili giây). */
  execution: {
    assertionTimeoutMs: 15000,
    testTimeoutMs: 240000,
    beforeAllTimeoutMs: 180000,
    shiftRequestTimeoutMs: 180000,
    navigationTimeoutMs: 60000,
    loginTimeoutMs: 45000,
    settleTimeoutMs: 6000,
    stableCountIterations: 15,
    stableCountDelayMs: 150,
  },

  /** Dữ liệu/cấu hình cho module lịch phỏng vấn. */
  interviewSchedule: {
    markerPrefix: '[TC-23130175]',
    route: '/recruitment/interview-view/',
    listPath: 'interview-list-view',
    rowSelector: '#interviewdelete table tbody tr[data-instance-id]',
    staleFixtureMinutes: 15,
    /** Giờ ngẫu nhiên bắt đầu từ startHour và chọn trong hourCount giờ kế tiếp. */
    randomTime: { startHour: 9, hourCount: 8 },
    /** Các mốc ngày dùng trong test, tính tương đối so với ngày hiện tại. */
    dateOffsets: {
      defaultFixture: 2,
      statusUpcoming: 3,
      statusToday: 0,
      statusCompleted: 2,
      filterDate: 17,
      combinedFilter: 21,
      optionalDescription: 30,
      optionalDescriptionRandomExtra: 30,
      invalidPastDate: -3,
      multipleSortStart: 10,
      multipleSortStep: 3,
    },
    searchNoResultPrefix: 'xyz_not_exist',
  },

  /** Dữ liệu/cấu hình cho module yêu cầu đổi ca. */
  shiftRequest: {
    markerPrefix: '[TC-SR]',
    route: '/employee/requests/',
    listSelector: '#shift-container.hlv-container',
    maxDateRetries: 6,
    /** Phạm vi ngày tạo ngẫu nhiên để hạn chế trùng yêu cầu mẫu trên máy chủ demo. */
    randomDate: {
      minimumDaysAhead: 150,
      additionalDaysRange: 2000,
      defaultSpanDays: 3,
      extendedSpanDays: 5,
    },
    searchNoResultPrefix: 'xyz_not_exist',
  },

  /** Dữ liệu/cấu hình cho module phân ca xoay. */
  rotatingShiftAssign: {
    markerPrefix: '[TC-RSA]',
    route: '/employee/work-schedules/',
    listPath: 'rotating-shift-request-list',
    rowSelector: '#rotating-shift-container.hlv-container table tbody tr[data-instance-id]',
    createLinkSelector: 'a[hx-get*="rotating-shift-assign-add"]',
    defaults: {
      basedOn: 'after',
      rotateDays: 7,
      startDateOffsetDays: 1,
    },
    dateOffsets: {
      validStartDate: 1,
      invalidPastDate: -5,
      missingRequiredField: 1,
    },
    maxCreateAttempts: 3,
    maxDeleteAttempts: 5,
    searchNoResultPrefix: 'xyz_does_not_exist',
  },
};
