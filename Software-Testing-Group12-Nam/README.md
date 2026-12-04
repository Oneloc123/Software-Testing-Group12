# Software Testing Group12

Dự án kiểm thử tự động Playwright cho hệ thống Horilla. `23130197_DangHoaiNam` là phần của Đặng Hoài Nam (23130197), gồm 105 ca kiểm thử nghiệp vụ. Các thành viên khác có thể bổ sung phần của mình khi có phân công và mã nguồn.

| Thư mục trong `test-scripts/23130197_DangHoaiNam` | Chức năng | Số ca | Lệnh chạy |
| --- | --- | ---: | --- |
| [Candidates](test-scripts/23130197_DangHoaiNam/Candidates/) | Recruitment Candidates | 35 | `npm run test:candidates` |
| [Assets](test-scripts/23130197_DangHoaiNam/Assets/) | Assets | 35 | `npm run test:assets` |
| [Meetings](test-scripts/23130197_DangHoaiNam/Meetings/) | Performance Meetings | 35 | `npm run test:meetings` |

[`Preconditions/`](test-scripts/23130197_DangHoaiNam/Preconditions/) nằm trong thư mục `23130197_DangHoaiNam/` và chứa bước đăng nhập, cấu hình môi trường, thao tác trên Horilla, dữ liệu chuẩn bị cho từng ca và công cụ xử lý báo cáo. `test-data/` chứa dữ liệu mẫu và danh mục ca kiểm thử. `group12.txt` ghi kho GitHub hiện có của nhóm.

## Cài đặt và demo

Dùng Node.js 22 trở lên. Mở terminal ở thư mục này và chạy:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npx playwright install chromium ffmpeg
npm run typecheck
npm run check:coverage
npm run test:list
```

Điền cấu hình môi trường và tài khoản vào `.env` cục bộ nếu cần. Playwright tạo phiên đăng nhập mới khi chạy bước setup. Để trình bày trên trình duyệt, chạy `npm run test:smoke -- --headed`. Mẫu `.env.example` đặt `ALLOW_MUTATIONS=false` để chặn các ca cần ghi dữ liệu. Nếu cần chạy đủ bộ bằng `npm test`, chỉ bật `ALLOW_MUTATIONS=true` trên môi trường kiểm thử được phép thay đổi dữ liệu. Dùng `npm run report` sau một lượt chạy để mở báo cáo Playwright mới.

## Kết quả đi kèm

- [Báo cáo HTML](reports/index.html) và [tóm tắt kết quả](reports/RESULTS.md) ghi 100 Passed và 5 Failed. Đây là kết quả tổng hợp đã lưu từ các lượt chạy trước.
- [Excel kiểm thử](reports/Group12_23130197_DangHoaiNam.xlsx) và [slide trình bày](reports/23130197_DangHoaiNam.pptx).
- [105 ảnh minh chứng](screenshots/) và [danh mục nguồn ảnh](reports/screenshot-index.json). Danh mục phân biệt ảnh chụp gốc với khung hình trích từ video.
- [Thiết kế 105 ca](reports/docs/test-cases/README.md) và [ghi chú các ca chưa đạt](reports/docs/DEFECT_NOTES.md).

## Kết quả của lần chạy mới

- Báo cáo HTML theo lượt nằm trong `reports/playwright-report/<RUN_ID>/`. JSON, trace và video theo lượt nằm trong `reports/test-results/<RUN_ID>/`.
- Với bộ 105 ca, `reports/test-results/<RUN_ID>/assessment.json` ghi kết quả từng ca. `website-defect` có sai lệch đã quan sát, `blocked-by-website-defect` ghi lỗi đã xác nhận làm hỏng tiền điều kiện, `script-or-environment` ghi lỗi thực thi, `cleanup-failure` ghi lỗi dọn dữ liệu và `needs-review` ghi kết quả cần đối chiếu thêm.
- Ảnh theo từng ca nằm trong `screenshots/runs/<RUN_ID>/`, log nằm trong `reports/evidence/runs/<RUN_ID>/`.
- Các công cụ gom nhiều lượt và lập báo cáo tổng hợp được lưu trong `Tai_lieu_bao_cao/Luu_tru/Group12_tools/`. Khi cần dùng lại, đưa các tệp về `test-scripts/23130197_DangHoaiNam/Preconditions/tools/` rồi chạy lần lượt `collect-videos.cjs`, `collect-execution-evidence.cjs` và `build-execution-report.cjs` bằng Node.js. `npm run report` mở báo cáo của một lượt chạy.
- `npm run test:defects` dùng [defect.playwright.config.ts](defect.playwright.config.ts) để chạy 14 ca kiểm tra lại lỗi trong [defect/](test-scripts/23130197_DangHoaiNam/defect/). Kết quả riêng nằm trong `reports/assignment9-evidence/`.
- Trong mỗi lượt chạy defect, xem `assessment.json` để phân biệt `website-defect` (quan sát đúng sai lệch), `not-reproduced` (chưa tái hiện), `needs-requirement` (thiếu quy tắc), `inconclusive` (thiếu bằng chứng), `script-or-environment` (không đến bước đánh giá) và `not-run`. `results.json` và báo cáo HTML giữ chi tiết lỗi, log quan sát và ảnh. Nếu thiếu FFmpeg, có thể đặt `DEFECT_VIDEO=false` để chỉ thu log và ảnh.
