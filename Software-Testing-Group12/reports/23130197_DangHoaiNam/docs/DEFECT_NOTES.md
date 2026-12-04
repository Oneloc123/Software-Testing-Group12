# Ghi chú các kết quả chưa đạt

Đối chiếu ngày 01/11/2026. Kết quả/attempt và video gần nhất theo từng mã nằm trong `evidence/final/`; không dùng lỗi selector ở các lượt phát triển cũ làm bằng chứng lỗi website.

| Mã | Expected của case | Actual đã quan sát | Cách diễn giải |
|---|---|---|---|
| CAN-V2-20 | Filter Hired=Yes chỉ trả ứng viên có Hired=Yes khi xem About | Kết quả lọc có ứng viên mà About hiển thị Hired=No; đã tái hiện sau khi đưa trang về List và chờ dữ liệu | Khác biệt dữ liệu/ý nghĩa hiển thị giữa Filter và About; chưa kết luận nguyên nhân trong database |
| CAN-V2-21 | Chuẩn bị được hai fixture Canceled bật/tắt trước khi kiểm tra bộ lọc | POST Edit có `canceled=on`, HTTP 200 và không có errorlist, nhưng mở Edit lại checkbox vẫn không bật | Failed tại bước tiền điều kiện. Chưa thực thi được assertion lọc; không báo thành lỗi của bộ lọc Canceled |
| AST-V2-25, AST-V2-26 | Click Delete mở xác nhận, có thể Cancel hoặc xác nhận xóa đúng tài sản | Không mở được xác nhận; form trên hàng tham chiếu `hx-target="#assetCategory1"` không tồn tại trong layout danh sách đã khảo sát | Lỗi lối vào Delete qua UI. POST dọn fixture ở teardown không chứng minh nút Delete hoạt động |
| AST-V2-30 | Ảnh bàn giao là trường required; bỏ ảnh phải báo thiếu và không tạo allocation | HTML có `input[type=file][name=assign_images][required]`, nhưng Save không ảnh vẫn tạo allocation | Không nhất quán giữa required trên UI và kiểm tra khi lưu. Allocation do case tạo được Return và ghi trong danh sách retained-resources |

Các vấn đề trên không được sửa bằng cách đổi Expected thành Actual. Những khác biệt khác đã phát hiện khi chuẩn bị fixture, modal và export được giải thích ở [IMPLEMENTATION_NOTES.md](IMPLEMENTATION_NOTES.md).

Asset đã có lịch sử cấp phát bị demo chặn Delete với thông báo `Asset is used in allocation!.`. Teardown xác nhận Returned và giữ lịch sử đó, kèm marker/ID rõ ràng; đây là ràng buộc dọn dữ liệu đã ghi nhận, khác với lỗi của luồng cấp phát/thu hồi.
