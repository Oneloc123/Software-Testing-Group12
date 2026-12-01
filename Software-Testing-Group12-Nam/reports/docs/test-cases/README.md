# Bộ test case chuẩn hóa theo khảo sát website Horilla

Ngày khảo sát: **31/10/2026**, múi giờ người lập tài liệu: **Asia/Saigon**. Website hiển thị phiên bản **2.2.0**. Đăng nhập bằng tài khoản demo công khai `admin`. Phạm vi: Recruitment Candidates, Assets và Performance Meetings.

## Tài liệu bàn giao

- [Recruitment Candidates](Recruitment%20Candidates.md): 35 test case, `CAN-V2-01` đến `CAN-V2-35`.
- [Assets](Assets.md): 35 test case, `AST-V2-01` đến `AST-V2-35`.
- [Performance Meetings](Performance%20Meetings.md): 35 test case, `MTG-V2-01` đến `MTG-V2-35`.
- [Đối chiếu 105 case gốc](DOI_CHIEU_CASE_GOC.md): giữ khả năng truy vết; ghi rõ case giữ, sửa, thay phạm vi hoặc chờ làm rõ.
- [Nhật ký khảo sát](KHAO_SAT_THUC_TE.md): URL, trường dữ liệu, ràng buộc đã quan sát và giới hạn của bằng chứng.

Ba file nguồn tại `chia test case/CN 1`, `CN 2`, `CN 3` được giữ nguyên. Dùng mã V2 để tránh hiểu nhầm rằng một case đã đổi mục tiêu vẫn là case gốc. Số lượng 35/module là phạm vi thiết kế của bản này; bảng đối chiếu không tính là test case bổ sung.

## Cách đọc và thực thi

**Toàn bộ 105 case V2 có Result ban đầu là `Untested`.** Khảo sát giao diện và một vài phép thử validation không phải lượt chạy đầy đủ 105 case. Chưa tạo, cập nhật, xóa bản ghi nghiệp vụ; chưa thực hiện cấp phát, thu hồi, lưu MoM hoặc gửi mail trong đợt khảo sát này. Không chuyển kết quả chạy cũ trong dự án sang tài liệu mới.

Mỗi bảng có tiền điều kiện, dữ liệu, bước thực hiện, kết quả kỳ vọng và mức ưu tiên. `P1`: nghiệp vụ chính/validation bắt buộc; `P2`: truy vấn, cập nhật phụ trợ, biên; `P3`: trình bày/tiện ích. Các mức này là đề xuất thiết kế cho đồ án.

- **UI**: đã thấy trường/nút/trang; chưa chứng minh toàn bộ hành vi lưu và tác dụng phụ.
- **HTML**: đã đọc thuộc tính form như `maxlength`, `required`, `type`; không suy ra ràng buộc backend từ HTML.
- **Probe**: đã thực hiện một thao tác khảo sát và đọc được phản hồi, ghi riêng trong nhật ký.
- **Điều kiện dữ liệu**: case chỉ chạy khi fixture được chuẩn bị; thiếu dữ liệu là `Blocked` ở lượt chạy, không phải lỗi sản phẩm.
- **Chờ làm rõ**: chưa đủ đặc tả hoặc chưa thấy luồng tương ứng. Không đưa kỳ vọng chưa có căn cứ vào bộ hồi quy có tiêu chí Pass/Fail cố định.

Các expected output của case tạo/sửa/xóa là tiêu chí chức năng đề xuất từ thao tác UI đang có, **chưa phải kết quả đã quan sát**. Không ép khớp chuỗi toast giả định. Chỉ ghi thông báo nguyên văn khi đã quan sát trong nhật ký.

## Tiền điều kiện chung và dữ liệu

1. Đăng nhập đúng website demo; ghi tài khoản/vai trò, công ty đang chọn, phiên bản trình duyệt, Playwright và thời điểm chạy. Không áp dụng kết luận phân quyền của Admin cho tài khoản Nhân viên.
2. Trước mỗi case, mở đúng URL gốc của module, kiểm tra bộ lọc/nhóm đang áp dụng. Xóa điều kiện của case trước nhưng giữ hoặc ghi rõ mặc định của màn hình. Candidates đang có mặc định `Active: True`; Assets đang nhóm theo Category; Meetings có bộ lọc Active nhưng khảo sát không thấy trạng thái Scheduled/Completed.
3. `RUN` là mã duy nhất cho lượt chạy, ví dụ `CK261031A01`; thêm hậu tố theo case để tránh đụng dữ liệu. Email dùng miền `example.com`, không dùng địa chỉ cá nhân. Không dùng tên/email cố định của người khác để sửa hoặc xóa.
4. `D0`, `D1`, `D2` là ngày hiện tại, ngày kế tiếp và ngày sau nữa khi chạy. Tạo thời gian bằng quy tắc múi giờ ứng dụng đã xác nhận; không mặc nhiên coi `datetime-local` là UTC hoặc Asia/Saigon. Ghi chênh lệch nếu cấu hình server khác giờ máy test.
5. Fixture được tạo bằng helper riêng hoặc setup của từng test. Không bắt test B phải chờ test A chạy thành công. Bản ghi đọc có thể lấy từ seed hiện có, nhưng phải kiểm tra tiền điều kiện và lưu ID; bản ghi bị sửa/xóa phải thuộc `RUN`.
6. Sau mỗi case ghi `Actual`, `Result`, `Test date`, URL/ID bản ghi và ảnh/trace khi cần. Cleanup chỉ xử lý đúng bản ghi thuộc `RUN`; lưu danh sách còn lại nếu không dọn được. Khảo sát này chưa xác minh cơ chế khôi phục sau Delete.

Các giá trị seed trong tài liệu chỉ là ví dụ đã thấy ngày khảo sát. Nếu demo reset, chọn lại giá trị thực tế cùng vai trò nghiệp vụ và ghi vào log; không đổi ý nghĩa expected output để làm case pass.

## Quy tắc áp dụng Playwright

- Dùng locator theo label/role khi truy cập được; form dùng Select2 cần scope đúng form và chọn control đúng loại. Một số ID có UUID hoặc mã view thay đổi giữa lượt tải, không hard-code chúng.
- Scope rõ form Create/Edit so với Filter: có các trường trùng tên. Chờ form, option động và bảng sau HTMX tải xong rồi mới đọc; tránh `waitForTimeout` cố định.
- Với ô Search, điền rồi nhấn Enter và chờ kết quả cập nhật. Đừng kiểm tra bảng cũ ngay sau `fill()`.
- Với `maxlength`, dùng thao tác gõ/paste thực tế cho case giới hạn UI. Nếu `fill()` không tuân theo tương tác người dùng mong muốn, chọn phương thức nhập phù hợp. Kiểm thử backend vượt giới hạn phải là case riêng, có yêu cầu riêng.
- Với email sai, có thể kiểm tra `validity.typeMismatch`/`validity.valid` thay vì câu thông báo phụ thuộc ngôn ngữ trình duyệt. Với form HTMX, kiểm tra lỗi trả về trong form sau Save.
- Dùng giá trị hiển thị để chọn dropdown và đọc ID tại runtime. Đối chiếu tất cả bản ghi trong phạm vi lọc, không chỉ hàng đầu. Kết quả rỗng không tự chứng minh bộ lọc đúng; cần fixture dương và âm.
- Với phân trang/sort, cố định bộ lọc, so sánh ID và giá trị có kiểu đúng; ngày phải được parse. Khi Assets còn Group by Category, phân trang thuộc từng nhóm.
- Với Download/Export, bắt sự kiện tải, kiểm tra tệp không rỗng, định dạng thực và dữ liệu/phạm vi cột đã chọn. Tên tệp hoặc đuôi mở rộng không đủ làm bằng chứng nội dung đúng.
- Với an toàn đầu vào và phân quyền: giữ các mục chờ làm rõ trong bảng đối chiếu. Không kết luận chống SQL injection/XSS chỉ từ việc không có lỗi 500/alert.

## Những thay đổi quan trọng

| Module | Nội dung bản gốc cần sửa | Căn cứ khảo sát |
|---|---|---|
| Candidates | First Name/Last Name, Name 255, vị trí Python Developer cố định | Một trường Name, `maxlength=100`; có Recruitment; lựa chọn vị trí phụ thuộc Recruitment. |
| Candidates | Đường dẫn `/recruitment/candidates`, `/candidates/detail/123` | Danh sách `/recruitment/candidate-view/`; chi tiết đã thấy `/recruitment/candidate-view/1/`. |
| Assets | Asset Code đồng nhất Batch, thiếu Purchase Date/Cost, Batch bắt buộc | Serial No. và Batch Number là hai trường khác nhau; Batch tùy chọn; có Purchase Date, Cost, Quantity. |
| Assets | Assigned/Damaged/Under Maintenance và ảnh tại form tạo | Status: Available, In Use, Not-Available; ảnh nằm ở Allocation/Return đã khảo sát, không thấy tại Asset Creation. |
| Meetings | Lịch họp Start/End, link online, vòng đời Scheduled/Completed | Một Date dạng datetime-local; Manager, Employees, Question Template; thao tác Archive, MoM, Answer. |
| Meetings | Rating 5/10, giới hạn title 200, Calendar/Export mặc định | Title `maxlength=100`; chưa thấy rating trực tiếp, Calendar hoặc Export trong màn hình khảo sát. |

## Phần còn cần đặc tả hoặc quyền truy cập bổ sung

Giới hạn/loại file CV, xử lý file rỗng, quy tắc email duy nhất, số điện thoại, Cost âm và Quantity 0; ngày Return trước Assigned Date; từ chối lịch quá khứ/trùng lịch; giới hạn thang điểm theo Question Template; tác dụng phụ mail; ma trận phân quyền. Các vấn đề này được giữ trong bảng đối chiếu, không gán thành lỗi website và cũng không bị âm thầm loại bỏ.

Việc chưa thấy một nút trong màn hình đã khảo sát chỉ cho phép ghi **chưa quan sát thấy trong phạm vi/vai trò này**, không chứng minh tính năng không tồn tại trên mọi cấu hình hoặc phiên bản Horilla.
