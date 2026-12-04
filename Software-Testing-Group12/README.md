# Automation Testing Project - Group 12

Dự án kiểm thử chức năng Horilla HRMS bằng Playwright trên Chromium. Các bộ kiểm thử dùng chung cấu hình, bước ghi báo cáo và giới hạn một worker trên tài khoản demo.

| Project Playwright | Thành viên | Thư mục dưới `test-scripts/` | Ca nghiệp vụ đăng ký |
| --- | --- | --- | ---: |
| `nam` | Đặng Hoài Nam | `23130197_DangHoaiNam` | 105 |
| `loc` | Trần Bửu Lộc | `23130175_TranBuuLoc` | 80 |
| `hoa` | Lại Thị Hoa | `23130111_LaiThiHoa` | 124 |
| `hieu` | Nguyễn Đình Hiếu | `23130107_NguyenDinhHieu` | 72 |
| `anh` | Đoàn Ngọc Ánh | `23130017_DoanNgocAnh` | 33 |

Mã Nam đồng bộ từ commit `42f9ec2`. Dữ liệu mẫu của từng thành viên nằm trong thư mục tương ứng dưới `test-data/`.

## Cài đặt và chạy

Mở terminal tại `Software-Testing-Group12` với Node.js 22 trở lên. Tạo `.env` từ `.env.example` nếu cần tài khoản hoặc URL riêng. Phiên đăng nhập được tạo khi chạy.

```powershell
npm ci
npx playwright install chromium
npm run typecheck
npm run check:coverage
npm run test:list
$env:BASE_URL = 'https://hr.demo.horilla.com'
$env:PLAYWRIGHT_CHANNEL = 'chromium'
$env:ALLOW_MUTATIONS = 'true'
$env:RUN_ID = "GROUP12_$(Get-Date -Format 'yyyyMMdd_HHmmssfff')"
npm test
```

`npm test` chạy các project nghiệp vụ và bước setup tương ứng. Dùng `npm run test:nam`, `npm run test:loc`, `npm run test:hoa`, `npm run test:hieu` hoặc `npm run test:anh` để chạy từng thành viên. Dùng `npm run test:defects` để chạy riêng 14 ca tái kiểm defect của Nam.

`ALLOW_MUTATIONS` điều khiển các ca `@write` của Nam. Chỉ chạy các ca ghi dữ liệu với tài khoản và dữ liệu thử phù hợp. Trên demo dùng chung, cấu hình loại ca đổi quyền hoặc thông báo tài khoản, phụ cấp áp dụng hàng loạt, xóa bản ghi bảo vệ và thao tác lên cấu hình dùng chung. Các ca kiểm tra XSS được để ngoài cấu hình thực thi. Biến `GROUP12_INVENTORY=1` cho phép kiểm kê đủ cả ca đã loại bằng `npm run test:list`.

## Kết quả và minh chứng

- `reports/playwright-report/<RUN_ID>/index.html` hiển thị báo cáo của các project. Mở bằng `npx playwright show-report reports/playwright-report/<RUN_ID>`.
- `reports/test-results/<RUN_ID>/playwright-results.json` và `junit.xml` lưu kết quả Playwright. `assessment.json` lưu phân loại riêng của các ca Nam đã chạy.
- `reports/evidence/group/<RUN_ID>/` lưu log từng ca, ảnh và `summary.json` khi lượt chạy kết thúc. Nếu chỉ cần ảnh và log, đặt `GROUP12_VIDEO=off` trước khi chạy.
- Khi tổng hợp, đếm ca nghiệp vụ theo project và ghi riêng bước setup, ca bị chặn và ca bị loại khỏi lần chạy demo.
