# Software Testing Project — Group 12

## 1. Project Overview

Đây là dự án kiểm thử phần mềm (Manual & Automation Testing) của **Group 12** cho hệ thống quản lý nhân sự **Horilla HRMS**.

Dự án sử dụng **Playwright** (JavaScript và TypeScript) để tự động hóa kiểm thử các chức năng nghiệp vụ chính của hệ thống Horilla HRMS, dùng chung cấu hình, phụ thuộc và dữ liệu kiểm thử cho cả 5 thành viên trong nhóm.

---

## 2. Website được kiểm thử & Liên kết bàn giao

- **Website:** [Horilla HRMS Demo](https://hr.demo.horilla.com/)
- **GitHub Repository:** https://github.com/Oneloc123/Software-Testing-Group12.git
- **Google Sheets – Test Cases:** https://docs.google.com/spreadsheets/d/1wrkdcNGu5r3Na2aPEN8ZU6CQ93wlo7zulGoj2DNdjzI/edit?usp=sharing
- **Google Sheets – Task Assignment & Progress:** https://docs.google.com/spreadsheets/d/1n4Jcsyh-vxERjSx_KGfO5XCVH_Ihrq8x0nRvg4ppaOw/edit?usp=sharing
- **Google Sheets – Defect List:** https://docs.google.com/spreadsheets/d/1LEBGlcBryalgWaWaH9Bt6E18jNVLXyKYQsfebIS0IvU/edit?usp=sharing
- **Google Slides – Final Presentation:** https://docs.google.com/presentation/d/19SPFgLznO44bAOZ-iQJLkUYpql2HK2ySrZDe3754cxg/edit
- **Google Drive – Test Report & Evidence:** https://drive.google.com/drive/folders/1MvSpcXnamGw4wk8RoEGZ9umwyX2-Rk3t?usp=sharing

---

## 3. Danh sách thành viên

| STT | MSSV | Họ và tên | GitHub | Thư mục trong `test-scripts/` | Phạm vi phụ trách | Số ca |
| :-: | :--- | :--- | :--- | :--- | :--- | ---: |
| 1 | `23130017` | Đoàn Ngọc Ánh | `NgocAnh998` | `23130175_DoanNgocAnh_TestScripts/` | Attendance, Onboarding, Offboarding | 33 |
| 2 | `23130107` | Nguyễn Đình Hiếu | `hieuquenbt` | `23130197_NguyenDinhHieu_TestScripts/` | Bonus Points, Projects, Tickets Configuration | 84 |
| 3 | `23130111` | Lại Thị Hoa | `LaiThiHoa01` | `23130111_LaiThiHoa_TestScripts/` | Employees, Payroll Allowances, Leave Requests | 124 |
| 4 | `23130175` | Trần Bửu Lộc | `Oneloc123` | `23130175_TranBuuLoc_TestScripts/` | Scheduled Interviews, Rotating Shift Assign, Shift Requests | 80 |
| 5 | `23130197` | Đặng Hoài Nam | `23130197-Nam` | `23130197_DangHoaiNam_TestScripts/` | Recruitment Candidates, Assets, Performance Meetings & Defect Regression | 105 |

---

## 4. Công nghệ và công cụ sử dụng

- **Node.js (v20+, khuyến nghị v22 LTS) & npm:** Môi trường thực thi và quản lý gói phụ thuộc.
- **Playwright (`@playwright/test` `^1.64.1`) & Chromium:** Framework tự động hóa kiểm thử End-to-End trên trình duyệt.
- **JavaScript & TypeScript (`^5.9.3`, `@types/node` `^26.6.6`):** Ngôn ngữ viết test scripts, Page Objects, fixtures và helpers.
- **dotenv (`^17.4.2`) & fflate (`^0.8.3`):** Nạp biến môi trường và hỗ trợ xử lý dữ liệu/báo cáo.
- **GitHub & GitHub Actions:** Quản lý mã nguồn và cấu hình CI (`.github/workflows/playwright.yml`).
- **Google Sheets & Google Drive:** Quản lý test cases, defect list, báo cáo và minh chứng chạy test.

---

## 5. Cấu trúc thư mục

```text
Software-Testing-Group12/
├── group12.txt                                        # Tổng hợp liên kết bàn giao và danh sách thành viên
├── README.md                                          # Tài liệu hướng dẫn dự án (file này)
├── .gitignore                                         # Quy tắc bỏ qua file tạm, kết quả chạy và node_modules
├── package.json                                       # Khai báo dependencies và các lệnh npm scripts
├── package-lock.json                                  # Khóa phiên bản các gói phụ thuộc
├── tsconfig.json                                      # Cấu hình TypeScript
├── SETUP-Windows.cmd                                  # Script cài đặt nhanh môi trường trên Windows
├── auth.json                                          # Dữ liệu phiên đăng nhập dùng cho kiểm thử
├── .github/
│   └── workflows/
│       └── playwright.yml                             # Workflow chạy Playwright trên GitHub Actions
│
├── test-scripts/                                      # Mã nguồn automation test của 5 thành viên
│   ├── 23130111_LaiThiHoa_TestScripts/                # allowances-all.spec.js, employees-all.spec.js, leave-requests-all.spec.js
│   ├── 23130175_DoanNgocAnh_TestScripts/              # Attendence, Onboarding, Offboarding, Support
│   ├── 23130175_TranBuuLoc_TestScripts/               # Rotating-Shift-Assign, interview-schedule, shift-request
│   ├── 23130197_DangHoaiNam_TestScripts/              # Assets, Candidates, Meetings, Preconditions, defect
│   └── 23130197_NguyenDinhHieu_TestScripts/           # auth.setup.ts, bonus-points.spec.ts, projects.spec.ts, tickets-config-fixed.spec.ts
│
└── test-data/                                         # Dữ liệu mẫu và danh mục test case (JSON)
    ├── 23130111_LaiThiHoa/                            # allowance-data, employee-data, leave-request-data, test-case-catalog
    └── 23130197_DangHoaiNam/                          # asset-data, candidate-data, meeting-data, test-case-catalog
```

---

## 6. Hướng dẫn cài đặt và cấu hình

### Yêu cầu môi trường
- **Node.js** từ phiên bản `20` trở lên (khuyến nghị **Node.js 22 LTS**).
- **npm** đi kèm Node.js.
- Kết nối mạng tới `https://hr.demo.horilla.com`.

### Cài đặt dependencies và trình duyệt

Mở terminal tại thư mục `Software-Testing-Group12/`:

```bash
cd Software-Testing-Group12
npm ci
npx playwright install chromium
```

> Trên **Windows**, có thể chạy file `SETUP-Windows.cmd` trong `Software-Testing-Group12/` để cài đặt `npm install` và `chromium` nhanh.

### Cấu hình biến môi trường (`.env`)

Nếu sử dụng file `.env` cục bộ trong `Software-Testing-Group12/`, thiết lập các biến chính sau:

```env
HORILLA_BASE_URL=https://hr.demo.horilla.com
BASE_URL=https://hr.demo.horilla.com
HORILLA_USERNAME=admin
HORILLA_PASSWORD=admin
USERNAME=admin
PASSWORD=admin
ADMIN_USER=admin
ADMIN_PASS=admin
HEADLESS=true
WORKERS=1
RETRIES=0
ALLOW_MUTATIONS=true
```

> **Lưu ý:** Không commit file `.env` chứa thông tin tài khoản thật lên Git (`WORKERS=1` giúp tránh xung đột dữ liệu trên tài khoản demo dùng chung).

---

## 7. Hướng dẫn chạy Test Scripts

Tất cả lệnh dưới đây được chạy từ thư mục `Software-Testing-Group12/`:

### Liệt kê và chạy toàn bộ Test Suite

```bash
cd Software-Testing-Group12

# Liệt kê các test cases được nhận diện
npm run test:list

# Chạy toàn bộ test suite
npm test

# Chạy nhóm projects Chromium đã cấu hình
npm run test:chromium
```

### Chạy theo từng thành viên (`package.json`)

```bash
npm run test:lai-thi-hoa
npm run test:doan-ngoc-anh
npm run test:tran-buu-loc
npm run test:dang-hoai-nam
npm run test:nguyen-dinh-hieu
```

### Chạy trực tiếp theo đường dẫn file/thư mục

```bash
# Bộ test của Lại Thị Hoa
npx playwright test test-scripts/23130111_LaiThiHoa_TestScripts/

# Bộ test của Đoàn Ngọc Ánh
npx playwright test test-scripts/23130175_DoanNgocAnh_TestScripts/

# Bộ test của Trần Bửu Lộc
npx playwright test test-scripts/23130175_TranBuuLoc_TestScripts/

# Bộ test của Đặng Hoài Nam
npx playwright test test-scripts/23130197_DangHoaiNam_TestScripts/

# Bộ test của Nguyễn Đình Hiếu
npx playwright test test-scripts/23130197_NguyenDinhHieu_TestScripts/
```

---

## 8. Xem Test Reports và Minh chứng

Sau khi chạy test trong `Software-Testing-Group12/`, mở báo cáo HTML của Playwright bằng lệnh:

```bash
cd Software-Testing-Group12
npm run report
```

- Báo cáo chi tiết và minh chứng (screenshots, logs, videos) của cả nhóm được tổng hợp trên Google Drive:  
  https://drive.google.com/drive/folders/1MvSpcXnamGw4wk8RoEGZ9umwyX2-Rk3t?usp=sharing
