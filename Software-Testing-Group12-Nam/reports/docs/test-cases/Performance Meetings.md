# Performance Meetings — Test cases V2

Ngày chuẩn hóa: 31/10/2026. Website: [Performance → Meetings](https://hr.demo.horilla.com/pms/view-meetings/). **35 case; Result của từng case: Untested.** Áp dụng [quy ước chung](README.md).

## Căn cứ và fixture

- `E-MTG-01`: danh sách có Title, Employees, Managers, Date, MoM, Actions; Create; filter Employee, Manager, Question Template, Date, Active, các trường Work Information và Date greater than or equal / Date less than or equal. Date có biểu tượng sort.
- `E-MTG-02`: form Create có Title (`maxlength=100`, required), Date (`datetime-local`, required, không thấy min/max), Employees (multi-select), Manager (multi-select, required), Answerable Employees (multi-select tùy chọn), Question Template (tùy chọn). Không thấy Start Time/End Time tách biệt hoặc Meeting Link.
- `E-MTG-03`: Save form trống trả `This field is required.` cho Title, Date, Employees, Manager. Employees không có required HTML nhưng server vẫn trả lỗi thiếu dữ liệu. Không dùng riêng HTML để suy ra mọi trường bắt buộc nghiệp vụ.
- `E-MTG-04`: chi tiết có Date, Question Template, Managers, Employees, Answerable employees, Minutes of Meeting; Add MoM, Answer, Archive, Edit, Delete. Một cuộc họp không có template hiển thị Answer disabled. Không thấy vòng đời Scheduled/In Progress/Completed/Cancelled/Missed trong màn hình này.
- `E-MTG-05`: Add MoM mở hộp thoại **Add Response**, nhãn **Response**, trình soạn thảo nội dung có định dạng và Save. Đã mở/đóng, chưa lưu nội dung.
- `E-MTG-06`: Search với `notfoundmeeting_CK_20261031` và Enter trả `No filtered records found at the moment`. Baseline có 6 cuộc họp; chưa có điều kiện kiểm tra trang 2. Không thấy Calendar/Export ở màn hình đã khảo sát.
- `E-MTG-07`: Question Template có lựa chọn Performance Review. Không thấy trường nhập Performance Rating độc lập; không tự áp thang 5 hoặc 10 cho mọi template.

`M_MIN`: Title=`CK Meeting <RUN>-<case>`; Date=D1 lúc 10:00 theo múi giờ ứng dụng đã xác nhận; Employees=nhân viên demo đang có, ví dụ Daniel Nguyen (NTI0002); Manager=nhân viên quản lý demo đang có, ví dụ Marcus Johnson (NTI0004); không chọn Answerable Employees/Question Template. `M_FULL`: M_MIN + Question Template=Performance Review nếu có; Answerable Employees là người tham gia hợp lệ đã chọn. Chọn bằng label thực tế và lưu ID tại runtime.

`M_EDIT`, `M_DELETE`, `M_MOM`, `M_ARCHIVE`, `M_OTHER`: fixture riêng thuộc RUN. `M_QUERY`: fixture có các tổ hợp Employee/Manager khác nhau và một đối chứng ngoài tiêu chí. `M_RANGE`: ít nhất 3 cuộc họp có ngày D1, D2, D2+1; giờ nằm giữa ngày, tránh nhập nhằng đổi múi giờ; bổ sung dữ liệu ranh giới khi cần. `M_NO_TEMPLATE`: cuộc họp riêng không có template. Không gửi mail hoặc thay đổi dữ liệu seed để tạo fixture.

## Tạo mới và validation

| ID | Test case / ưu tiên | Tiền điều kiện | Input | Các bước thực hiện | Kết quả kỳ vọng | Căn cứ |
|---|---|---|---|---|---|---|
| MTG-V2-01 | Tạo cuộc họp với các trường hỗ trợ — P1 | M_FULL; template và người tham gia hợp lệ | M_FULL | 1. Meetings → Create.<br>2. Nhập Title/Date, chọn Employees/Manager/Answerable Employees/Template.<br>3. Save.<br>4. Tìm theo RUN và mở chi tiết. | Có một cuộc họp mới; Date, các nhóm người và template khớp khi mở lại. Không yêu cầu status Scheduled, link online hoặc email tự gửi. | E-MTG-01/02/04, UI |
| MTG-V2-02 | Tạo chỉ với trường bắt buộc — P1 | M_MIN | Title, Date, Employees, Manager; hai trường tùy chọn trống | 1. Create.<br>2. Điền M_MIN.<br>3. Save và mở lại. | Tạo được cuộc họp; thiếu Template/Answerable Employees không ngăn lưu. Manager vẫn phải chọn, khác với bộ gốc chỉ điền Title/Employee/Date. | E-MTG-02/03, UI |
| MTG-V2-03 | Save form trống — P1 | Create mới | Mọi trường chưa nhập/chọn | 1. Create.<br>2. Save.<br>3. Chờ form phản hồi. | Không tạo cuộc họp; Title, Date, Employees, Manager có lỗi `This field is required.`. | E-MTG-03, Probe |
| MTG-V2-04 | Thiếu riêng Title — P1 | M_MIN hợp lệ ngoài Title | Title rỗng | 1. Điền Date và người tham gia/quản lý.<br>2. Để Title rỗng.<br>3. Save. | Không lưu; có lỗi thiếu Title. | E-MTG-02/03 |
| MTG-V2-05 | Thiếu riêng Date — P1 | M_MIN hợp lệ ngoài Date | Date rỗng | 1. Điền các trường khác.<br>2. Để Date rỗng.<br>3. Save. | Không lưu; có lỗi thiếu Date. | E-MTG-02/03 |
| MTG-V2-06 | Thiếu riêng Employees — P1 | M_MIN hợp lệ ngoài Employees | Employees không chọn | 1. Nhập Title/Date, chọn Manager.<br>2. Không chọn Employees.<br>3. Save. | Không lưu; lỗi thiếu Employees. Không coi đây là trường tùy chọn chỉ vì HTML không có required. | E-MTG-03, Probe server validation |
| MTG-V2-07 | Thiếu riêng Manager — P1 | M_MIN hợp lệ ngoài Manager | Manager không chọn | 1. Nhập các trường còn lại.<br>2. Không chọn Manager.<br>3. Save. | Không lưu; lỗi thiếu Manager. | E-MTG-02/03 |
| MTG-V2-08 | Title 99 ký tự — P2 | M_MIN, tiêu đề không trùng fixture khác | Title=`A` lặp 99; lưu ID sau tạo | 1. Create với Title 99 ký tự.<br>2. Save.<br>3. Mở lại Edit để đọc value. | Lưu đủ 99 ký tự, không bị cắt. | E-MTG-02, HTML maxlength=100 |
| MTG-V2-09 | Title đúng 100 ký tự — P2 | M_MIN; ghi ID sau tạo | Title=`B` lặp 100 | 1. Nhập Title và phần còn lại.<br>2. Save.<br>3. Mở lại Edit. | Lưu được đủ 100 ký tự. | E-MTG-02, HTML |
| MTG-V2-10 | Chặn ký tự thứ 101 của Title trên UI — P2 | Create mới | 100 ký tự rồi gõ thêm C | 1. Gõ/paste đủ 100 ký tự.<br>2. Gõ C.<br>3. Đọc value, không Save. | Title không vượt 100 ký tự. Không dùng giới hạn 200 hoặc yêu cầu tối thiểu 2 ký tự chưa xác minh. | E-MTG-02, HTML |
| MTG-V2-11 | Title tiếng Việt — P2 | M_MIN | `Đánh giá hiệu suất quý 4 <RUN>` trong 100 ký tự | 1. Tạo với tiêu đề có dấu.<br>2. Save.<br>3. Tìm và mở lại. | Lưu/hiển thị đúng dấu tiếng Việt; không lỗi mã hóa. | E-MTG-02, UI |
| MTG-V2-12 | Chọn nhiều Employees — P1 | Có ít nhất 2 người tham gia hợp lệ | Hai Employee ID phân biệt, M_MIN còn lại | 1. Create, chọn 2 Employees.<br>2. Save.<br>3. Mở Details và Edit. | Cả hai người được lưu đúng, không lặp một người hoặc mất lựa chọn. Không kiểm tra bằng số ảnh avatar đơn thuần. | E-MTG-02/04, multi-select |
| MTG-V2-13 | Chọn nhiều Manager — P2 | Có ít nhất 2 lựa chọn Manager đang có | Hai Manager ID, M_MIN còn lại | 1. Create và chọn hai Manager.<br>2. Save.<br>3. Mở chi tiết/Edit. | Lưu đúng tập Manager đã chọn, không chỉ giữ lựa chọn cuối. | E-MTG-02, multi-select |
| MTG-V2-14 | Gắn Question Template — P1 | Có template Performance Review hoặc template demo đã kiểm tra nội dung | M_MIN + template thực tế | 1. Create, chọn Template.<br>2. Save.<br>3. Mở Details rồi Edit. | Template đã chọn được lưu đúng. Không tự suy ra thang điểm hoặc việc câu trả lời đã tồn tại. | E-MTG-02/07, UI |
| MTG-V2-15 | Lưu Answerable Employees — P2 | M_FULL; chọn người nằm trong phạm vi nghiệp vụ hợp lệ | Ít nhất 1 Answerable Employee | 1. Chọn người tham gia/quản lý và Answerable Employees.<br>2. Save.<br>3. Mở lại Details/Edit. | Tập người có thể trả lời được lưu đúng lựa chọn. Case này kiểm tra dữ liệu lưu, không chứng minh phân quyền Answer trên mọi tài khoản. | E-MTG-02/04, UI |

## Cập nhật, chi tiết và biên bản

| ID | Test case / ưu tiên | Tiền điều kiện | Input | Các bước thực hiện | Kết quả kỳ vọng | Căn cứ |
|---|---|---|---|---|---|---|
| MTG-V2-16 | Cập nhật Title — P1 | M_EDIT riêng; ghi ID và dữ liệu cũ | Title mới trong 100 ký tự | 1. Edit đúng ID.<br>2. Đổi Title và Save.<br>3. Reload và mở lại. | Title mới được lưu; Date, Employees, Manager, Template không đổi. | E-MTG-01/04, UI Edit |
| MTG-V2-17 | Đổi lịch qua Edit Date — P1 | M_EDIT riêng, biết múi giờ ứng dụng | Date=D2 lúc 15:00 | 1. Edit → đổi Date.<br>2. Save.<br>3. Reload, mở Details/Edit. | Date mới được lưu và hiển thị đúng quy đổi thời gian của ứng dụng. Không đòi nút Reschedule riêng, status Scheduled hoặc email. | E-MTG-02/04, UI |
| MTG-V2-18 | Hủy Edit không Save — P2 | M_EDIT, ghi Title/Date cũ | Đổi tạm Title | 1. Edit và nhập Title khác.<br>2. Đóng form bằng Close.<br>3. Mở lại đúng ID. | Title/Date đã lưu không đổi; đóng form không cập nhật cuộc họp. | E-MTG-02, UI Close |
| MTG-V2-19 | Xem chi tiết đúng cuộc họp — P1 | Fixture biết Title/Date/Employees/Managers/Template | ID fixture | 1. Bấm Title đúng hàng.<br>2. Chờ Details.<br>3. Đối chiếu từng trường. | Modal hiển thị đúng cuộc họp và các nhóm người. Nếu Title trùng, dùng ID/Date để xác định, không chọn mù hàng đầu. | E-MTG-04, UI |
| MTG-V2-20 | Thêm MoM qua Response — P1 | M_MOM riêng chưa có biên bản; tài khoản có nút Add MoM | `Nhân viên đạt KPI 95%, cần cải thiện giao tiếp. <RUN>` | 1. Chọn Add MoM đúng cuộc họp.<br>2. Chờ Add Response và editor Response.<br>3. Nhập nội dung, Save.<br>4. Reload và mở Minutes of Meeting. | Biên bản được lưu vào đúng cuộc họp và đọc lại đúng nội dung; cuộc họp đối chứng không đổi. Không tìm ô Meeting Notes/Save Notes không có trên UI đã khảo sát. | E-MTG-04/05, UI editor; lưu chưa chạy |
| MTG-V2-21 | Đóng editor MoM không lưu — P2 | M_MOM riêng, ghi nội dung hiện có | Nội dung nháp khác | 1. Add MoM, nhập nháp vào Response.<br>2. Close, không Save.<br>3. Reload và xem Minutes of Meeting. | Biên bản đã lưu không thay đổi; không có nội dung nháp. Không giả định có tính năng Edit Notes riêng. | E-MTG-05, UI |
| MTG-V2-22 | Answer bị vô hiệu khi chưa có Template — P2 | M_NO_TEMPLATE, cùng vai trò Admin đã khảo sát | Không chọn template | 1. Mở Details của fixture.<br>2. Đọc Question Template và trạng thái Answer.<br>3. Không gửi câu trả lời. | Template hiển thị None; Answer disabled trong cấu hình/vai trò này. Việc có template chưa đủ để tự kết luận mọi người có quyền Answer. | E-MTG-04/07, UI observed |

## Tìm kiếm và bộ lọc

| ID | Test case / ưu tiên | Tiền điều kiện | Input | Các bước thực hiện | Kết quả kỳ vọng | Căn cứ |
|---|---|---|---|---|---|---|
| MTG-V2-23 | Tìm theo Title — P1 | M_QUERY, có Title duy nhất và đối chứng | Title fixture | 1. Điền Search, Enter.<br>2. Chờ bảng cập nhật.<br>3. Đối chiếu Title/ID. | Có cuộc họp cần tìm; không còn cuộc họp Title không khớp. | E-MTG-01, UI |
| MTG-V2-24 | Tìm không có kết quả — P1 | Token chắc chắn không tồn tại | `notfoundmeeting_<RUN>` | 1. Nhập Search.<br>2. Enter.<br>3. Chờ empty state. | Không có hàng cuộc họp; hiển thị `No filtered records found at the moment`. | E-MTG-06, Probe |
| MTG-V2-25 | Xóa từ khóa Search — P2 | Đang có Search rỗng kết quả; ghi baseline | Search rỗng | 1. Xóa Search và Enter.<br>2. Chờ bảng.<br>3. So sánh với baseline. | Các fixture baseline trong phạm vi filter xuất hiện lại; tag Search cũ không còn. | E-MTG-01/06, UI |
| MTG-V2-26 | Lọc theo Employee — P1 | M_QUERY có cuộc họp chứa và không chứa Employee chọn | Employee thực tế | 1. Filter → Employee, chọn người.<br>2. Apply.<br>3. Mở Details các kết quả để kiểm tra tập Employees. | Chỉ có cuộc họp chứa Employee đã chọn; có fixture dương. Dùng filter này thay giả định Search chắc chắn tìm tên nhân viên. | E-MTG-01/04, UI |
| MTG-V2-27 | Lọc theo Manager — P2 | M_QUERY có Manager phân biệt | Manager thực tế | 1. Filter → Manager.<br>2. Apply.<br>3. Đối chiếu Details. | Chỉ có cuộc họp có Manager đã chọn; loại fixture âm. | E-MTG-01/04, UI |
| MTG-V2-28 | Lọc theo Question Template — P2 | Có fixture dùng Template và fixture không dùng | Template đã chuẩn bị | 1. Filter → Question Template.<br>2. Apply.<br>3. Đối chiếu Details. | Chỉ có cuộc họp gắn Template đó; fixture không template bị loại. | E-MTG-01/07, UI |
| MTG-V2-29 | Lọc khoảng ngày bao gồm hai đầu — P1 | M_RANGE; xác nhận ngày hiển thị theo múi giờ app | Date greater than or equal=D1; Date less than or equal=D2 | 1. Chọn hai giới hạn ngày trong Filter.<br>2. Apply.<br>3. Đối chiếu ngày/ID kết quả. | Giữ cuộc họp ngày D1 và D2, loại cuộc họp ngoài khoảng. Dùng nhãn gte/lte đang có; không giả định có preset This Week. Nếu boundary sai, ghi lỗi so với nhãn UI, không sửa expected để khớp lỗi. | E-MTG-01, UI filter |
| MTG-V2-30 | Lọc Active — P2 | Có fixture active và archived riêng, ghi ID | Active=Yes | 1. Filter → Active=Yes.<br>2. Apply.<br>3. Đối chiếu ID fixture. | Có fixture active; loại fixture archived. Active là trạng thái lưu trữ, không tương đương Completed/Cancelled. | E-MTG-01/04, UI |
| MTG-V2-31 | Sắp xếp Date hai chiều — P2 | Có ít nhất 3 fixture khác Date; filter ổn định | Date tăng rồi giảm | 1. Nhấn header Date, ghi chiều sort.<br>2. Parse Date các hàng.<br>3. Đảo chiều và kiểm tra lại. | Thời điểm theo đúng chiều sort; tập bản ghi không đổi. Không so sánh trực tiếp chuỗi ngày đã format theo chữ. | E-MTG-01, UI |

## Lưu trữ, xóa và lọc kết hợp

| ID | Test case / ưu tiên | Tiền điều kiện | Input | Các bước thực hiện | Kết quả kỳ vọng | Căn cứ |
|---|---|---|---|---|---|---|
| MTG-V2-32 | Archive cuộc họp — P1 | M_ARCHIVE riêng active; ghi dữ liệu, có quyền Archive | ID fixture | 1. Bấm Archive đúng ID.<br>2. Đọc/xác nhận cảnh báo nếu có.<br>3. Reload, lọc Active=No và mở lại fixture. | Fixture chuyển sang archived/inactive và còn truy xuất được qua phạm vi archived; không mất nội dung như Delete. Không gọi Archive là Cancel Meeting. Cơ chế khôi phục cần ghi riêng trước cleanup. | E-MTG-01/04, UI Archive; chưa thực thi |
| MTG-V2-33 | Hủy Delete — P1 | M_DELETE riêng; M_OTHER đối chứng | ID fixture | 1. Delete đúng hàng.<br>2. Chọn hủy trên xác nhận.<br>3. Reload, tìm đúng fixture. | Cuộc họp và dữ liệu vẫn tồn tại; đối chứng không đổi. Ghi loại dialog thực tế khi chạy. | E-MTG-01/04, UI Delete; xác nhận chưa khảo sát |
| MTG-V2-34 | Xóa cuộc họp — P1 | M_DELETE riêng, không có phụ thuộc cản xóa | ID fixture | 1. Delete và xác nhận đúng cuộc họp.<br>2. Reload, tìm Title/ID.<br>3. Kiểm tra M_OTHER. | Fixture không còn; M_OTHER vẫn tồn tại. Không yêu cầu toast `Meeting deleted successfully` chưa quan sát. | E-MTG-01/04, UI |
| MTG-V2-35 | Kết hợp Employee và Manager — P2 | M_QUERY có khớp cả hai, chỉ khớp Employee, chỉ khớp Manager | Employee E và Manager M | 1. Chọn hai filter.<br>2. Apply.<br>3. Đối chiếu tập ID và Details. | Chỉ có cuộc họp đồng thời chứa Employee E và Manager M; fixture chỉ khớp một điều kiện bị loại. | E-MTG-01/04, UI |

## Mục đang chờ làm rõ

Ngày họp quá khứ/trùng lịch; Start/End Time; link online; vòng đời trạng thái; nhập rating/thang điểm; sửa biên bản qua một luồng khác; upload tài liệu PDF; Calendar; phân trang khi vượt ngưỡng; Export; email; ma trận quyền Answer/xem cuộc họp; bảo mật và URL sau xóa. Giữ trong bảng đối chiếu, không gán Failed chỉ vì chưa thấy các tính năng này trong màn hình hiện tại.
