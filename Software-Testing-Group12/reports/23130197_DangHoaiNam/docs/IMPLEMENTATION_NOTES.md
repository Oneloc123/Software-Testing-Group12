# Ghi chú đối chiếu khi triển khai

Ngày: 31/10/2026. Đây là bổ sung cho bản khảo sát UI ban đầu; không thay đổi ba tài liệu gốc của người dùng tại `chia test case`.

## Recruitment bắt buộc tệp theo cấu hình server

Lượt kiểm tra tối thiểu đầu tiên gửi form Candidate với Name, Recruitment, Job Position và Email. HTTP POST trả 200 nhưng trả lại form có:

```html
<ul class="errorlist" id="id_profile_error"><li>This field is required</li></ul>
<ul class="errorlist" id="id_resume_error"><li>This field is required</li></ul>
```

Vì vậy HTTP 200 không đủ để coi tạo thành công. HTML của Profile/Resume có required=false không phản ánh đầy đủ điều kiện của đợt tuyển dụng đã chọn.

Ảnh hưởng: fixture Candidate cung cấp Profile PNG và Resume PDF hợp lệ. CAN-V2-02 kiểm tra tối thiểu theo yêu cầu hiệu lực này. Các case kiểm tra riêng Name/Email/Portfolio cũng chuẩn bị tệp để tránh lẫn nhiều nguyên nhân validation. CAN-V2-03 vẫn để form mới trống để kiểm tra browser chặn Name trước submit.

Đây là điều chỉnh dữ liệu đầu vào theo phản hồi server đã quan sát, không phải bỏ assertion tạo mới. Test tạo vẫn bắt buộc tìm lại đúng bản ghi và đọc các giá trị sau reload. Nếu cần đánh giá tính nhất quán required của UI và server, nên có một mã case mới riêng; không đổi mã V2 hiện có thành kiểm tra khác mà không ghi lại.

## Các điều chỉnh kỹ thuật

- Single-select Select2 tự đóng sau lựa chọn. Không nhấn Escape vô điều kiện vì có thể đóng luôn modal Asset; chỉ Escape nếu dropdown vẫn mở.
- Playwright test phải đăng ký tại file `.spec.ts` để report, bộ lọc theo file và VS Code trỏ đúng source. Helper chỉ tạo title/tag, không đứng ra đăng ký thay mọi test.
- `USERNAME` có sẵn trên Windows; đọc tài khoản từ `.env` hoặc `HORILLA_USERNAME` rõ ràng, tránh đăng nhập bằng tên user Windows.
- Dùng `video: { mode: 'on', ... }` để giữ video cả Passed. Tên file theo mã case chỉ là bản sao có thể nộp; video gốc vẫn được HTML report liên kết.
- Search mặc định của Candidates không được dùng để tìm email. Fixture dùng Filter Email để tìm đúng bản ghi; case Search theo tên vẫn dùng ô Search.
- Panel Filter có thể CSS-visible nhưng đang trượt ra ngoài viewport. Kiểm tra vị trí panel trước khi nhấn Apply, không chỉ dùng `isVisible()`.
- Website lưu lựa chọn Candidates List/Card theo tài khoản. `CandidatesPage.goto()` đưa về List và chờ danh sách HTMX ban đầu; context mới không đủ để khôi phục kiểu xem.
- Generic Delete đặt nút Cancel, ba checkbox và Delete ở tab Summary. Nhãn Action Required thuộc tab dữ liệu liên quan, không phải nút mở các checkbox.
- Chọn Select2 theo ranh giới nhãn: `No` không được khớp `Unknown`, `Available` không được khớp `Not-Available`. AJAX Meeting Employee/Manager cần tìm bằng tên riêng rồi đối chiếu cả họ tên trong kết quả.
- Allocation và History mặc định Search theo nhân viên; fixture tìm qua bộ lọc Asset, tìm dropdown bằng Name và chọn đúng Serial. Chờ endpoint `hx-get` thực tế của từng form.
- Export Candidates dùng form riêng `/candidate-info-export/`. UI ẩn các accordion lọc và submit `instance_ids`; script kiểm tra đúng tập ID rồi chọn cột Name/Email. Export Assets dùng `hlv_export_format` và danh sách `ids` lấy từ selection store. Cả hai chọn chính xác fixture, kiểm tra nội dung XLSX và bản ghi đối chứng ngoài phạm vi; không điền các bộ lọc đã bị UI ẩn.
- MoM được thao tác từ Details → Add MoM để đi đúng luồng chi tiết đã khảo sát. Nút trên hàng danh sách có `stopPropagation()`; cần đánh giá riêng vấn đề mở modal từ hàng danh sách nếu muốn bao phủ cả hai lối vào.
- Không mặc định fixture đã có trạng thái chỉ vì đã chọn ở Create. Asset đối chứng khai báo Not-Available thực tế vẫn là Available trong các lượt phát triển. AST-V2-21/22 dùng fixture In Use qua Allocation, đúng tiền điều kiện trong tài liệu chuẩn hóa, và đọc lại trước khi lọc. CAN-V2-21 thử lưu Canceled qua Edit rồi đọc lại; nếu trạng thái không lưu, case Failed ở tiền điều kiện, chưa được kết luận bộ lọc Canceled bị lỗi.
- Một số modal vẫn giữ `aria-hidden=true` khi đã hiển thị bằng CSS. Với các nút/heading đó, script dùng `includeHidden:true` kết hợp kiểm tra visible thực tế; không sửa thuộc tính của website để ép test chạy.

## Cleanup và Delete qua UI là hai mục tiêu khác nhau

Trong phiên phát triển, nút Delete của danh sách Assets có form `hx-target="#assetCategory1"`. Cần kiểm tra target này có tồn tại trong layout mới hay không; test Delete giữ kiểm tra UI và báo lỗi nếu target thiếu, không ép submit để tạo kết quả Passed.

Cleanup chỉ xử lý bản ghi riêng đã đăng ký: lấy phản hồi HTML danh sách bằng GET, tìm đúng marker email/serial/title trong hàng dữ liệu, đối chiếu ID và endpoint thật của nút/form Delete, lấy CSRF cùng phiên rồi POST và đọc lại để xác nhận hàng đã mất. Các request teardown dùng chung cookie với browser. Đây là thao tác dọn dữ liệu, không thay thế bước UI của case Delete. Không dùng fallback API để che lỗi nút Delete của sản phẩm. Allocation đang hoạt động vẫn được Return qua UI trước khi dọn Asset.

Generic Delete của Candidates có phần Action Required và các checkbox xác nhận. Case kiểm tra Delete phải thao tác đúng hộp thoại này; teardown dùng endpoint xác định đúng `model=recruitment.Candidate` và `pk` fixture. Không dọn Candidate đã Converted thành Employee.

Asset đã từng cấp phát bị endpoint Delete từ chối dù Return đã thành công: cookie thông báo của response ghi `Asset is used in allocation!.`. Teardown xác nhận Returned rồi giữ bản ghi audit và ghi `retained-resources.json`; không coi việc website giữ lịch sử là lỗi nghiệp vụ Allocation. Chỉ lỗi khôi phục ngoài dự kiến mới mang annotation `cleanup-failure`.

## Phạm vi xác nhận

Xem từng lượt trong `test-results/<RUN_ID>/case-summary.json` và HTML report tương ứng. Bản ghi chú này không tự gán kết quả cho những case chưa chạy. Những lỗi selector/fixture phát hiện trong lượt phát triển được giữ bằng chứng tại lượt đó, không được báo thành lỗi website đã xác nhận.
