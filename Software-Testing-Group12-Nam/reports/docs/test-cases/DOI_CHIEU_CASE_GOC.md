# Đối chiếu toàn bộ 105 test case gốc

Ngày: 31/10/2026. Tài liệu này đối chiếu thiết kế, **không phải kết quả chạy test**. Mã gốc giữ nguyên theo ba file người dùng cung cấp. Mã mới tra trong ba file V2 cùng thư mục.

**Giữ/sửa**: còn cùng mục tiêu chính, đã sửa trường, thao tác hoặc tiêu chí. **Tách/gộp**: tách input hoặc gộp mục tiêu trùng. **Đổi cách kiểm tra**: giữ nhu cầu người dùng nhưng không còn tương đương hoàn toàn case gốc; ghi rõ phần chưa được bao phủ. **Chờ**: chưa đủ bằng chứng UI/đặc tả/dữ liệu/quyền, không được hiểu là Pass/Fail hoặc vĩnh viễn không áp dụng.

Không ép đủ 35 case bằng cách đổi tên một tính năng chưa xác minh thành tính năng khác mà không ghi lại. Các case V2 bổ sung kiểm tra required từng trường, biên sát giới hạn, lựa chọn động, dữ liệu nhiều người và filter thực tế. Vì vậy 35 case V2/module không có nghĩa cả 35 mục tiêu gốc đều đã được tự động hóa.

## Recruitment Candidates

| Mã gốc | Mục tiêu gốc | Xử lý / mã V2 | Lý do hoặc điều kiện còn thiếu |
|---|---|---|---|
| TC_CAN_01 | Tạo đầy đủ | Sửa → CAN-V2-01 | Một Name; thêm Recruitment; chọn Job Position từ đợt có thật; bỏ toast giả định. |
| TC_CAN_02 | Tạo tối thiểu | Sửa → CAN-V2-02 | Không có First Name/Last Name; Gender có default; Job Position động, Create/Edit khác nhau. |
| TC_CAN_03 | Trống tất cả required | Tách → CAN-V2-03, CAN-V2-04, CAN-V2-05, CAN-V2-06 | Browser chặn ở trường đầu; kiểm tra riêng từng trường thay vì đòi mọi lỗi đồng thời. |
| TC_CAN_04 | Email sai định dạng | Tách → CAN-V2-07, CAN-V2-08 | Hai input chắc chắn sai; loại `vana@com` khỏi tập chắc chắn sai nếu chưa có quy tắc domain. |
| TC_CAN_05 | Mobile chứa chữ/ký tự đặc biệt | Chờ; phần giới hạn UI → CAN-V2-12 | Đã thấy type=text, maxlength=15; chưa xác minh quy tắc chuẩn hóa/regex server và thông báo. Giới hạn độ dài không thay thế kiểm tra định dạng. |
| TC_CAN_06 | Email trùng | Chờ | Cần xác nhận uniqueness toàn hệ thống hay theo đợt tuyển dụng và thử bằng hai fixture riêng. Không dùng email seed để sửa/xóa. |
| TC_CAN_07 | Resume sai loại | Chờ | Không thấy `accept` giới hạn trên input; chưa thử upload, chưa có danh sách loại file được duyệt. Không mặc định PDF/DOC/DOCX. |
| TC_CAN_08 | Resume vượt dung lượng | Chờ | Chưa có căn cứ giới hạn 5 MB. Khi có giới hạn L, thiết kế L−1/L/L+1 theo byte và thống nhất đơn vị. |
| TC_CAN_09 | Search theo tên | Giữ/sửa → CAN-V2-15 | Dùng tên/email/ID fixture để tránh trùng tên. |
| TC_CAN_10 | Search không tồn tại | Giữ/sửa → CAN-V2-16 | Thông báo thực tế: No filtered records found at the moment. |
| TC_CAN_11 | Filter Job Position | Giữ/sửa → CAN-V2-18 | Dùng vị trí có trong dữ liệu hiện tại; chuẩn bị đối chứng dương/âm. |
| TC_CAN_12 | Filter Stage/Status | Sửa/tách → CAN-V2-19, CAN-V2-20 | Stage, Stage Type và Hired? là các tiêu chí khác nhau; không gộp thành một Status chung. |
| TC_CAN_13 | Pagination | Giữ/sửa → CAN-V2-23 | So sánh ID/email, giữ nguyên filter/sort; cần đủ hai trang. |
| TC_CAN_14 | View Details | Giữ/sửa → CAN-V2-26 | CV không bắt buộc; About có Recruitment Information; không đòi mọi hồ sơ đều tải được CV. |
| TC_CAN_15 | Update Mobile và Position | Thu hẹp → CAN-V2-28; lựa chọn Position → CAN-V2-14 | V2-28 xác nhận lưu Mobile sau reload; V2-14 chỉ kiểm tra option động. Việc đổi Recruitment/Position rồi lưu cần case riêng khi xác nhận quy tắc; không tính đã bao phủ đầy đủ phần đó. |
| TC_CAN_16 | Chuyển Stage bằng Kanban/List | Chờ ngoài luồng đã khảo sát | Menu có Recruitment Pipeline riêng; Candidates có List/Card, chưa thấy control đổi stage trong form đã mở. Cần khảo sát Pipeline và xác nhận phạm vi trước khi đưa vào bộ Candidates. |
| TC_CAN_17 | Reject + lý do | Chờ xác minh luồng | Có nút Add To Rejected Candidates trên hàng; chưa mở để xác minh thao tác, lý do và tác dụng lên Stage. Không đồng nhất Canceled với Rejected. |
| TC_CAN_18 | Hire Candidate | Chờ xác minh luồng | Có Hired quick filter và Convert To Employee, nhưng lọc/chuyển thành nhân viên không chứng minh có thao tác Hire như mô tả gốc. |
| TC_CAN_19 | Hủy Delete | Giữ/sửa → CAN-V2-31 | Chỉ thao tác fixture riêng; xác nhận kiểu dialog khi chạy. |
| TC_CAN_20 | Delete | Giữ/sửa → CAN-V2-32 | Xác nhận tồn tại sau reload và bản ghi đối chứng; bỏ exact toast chưa thấy. |
| TC_CAN_21 | Download CV | Sửa → CAN-V2-35 | Cần fixture có file thật; UI có View/Resume, có thể mở xem trước. Kiểm tra nội dung, không chỉ link /media/. |
| TC_CAN_22 | XSS ở Name | Chờ kiểm thử bảo mật riêng | Cần môi trường/dữ liệu dùng thử, cách theo dõi thực thi và kiểm tra escape DOM ở các nơi hiển thị. Không coi không có alert là chứng minh chống XSS. |
| TC_CAN_23 | SQL injection Search | Chờ kiểm thử bảo mật riêng | Cần oracle về quyền/tập dữ liệu và thiết kế kiểm thử thích hợp. Không có lỗi 500 không đủ chứng minh an toàn SQL. |
| TC_CAN_24 | Phân quyền Non-HR | Chờ tài khoản + ma trận quyền | Đổi URL sang /recruitment/candidate-view/. Cần tài khoản có vai trò xác nhận và yêu cầu truy cập cụ thể, không suy ra từ tên Employee. |
| TC_CAN_25 | Bulk Import | Chờ xác nhận điểm truy cập | Actions đã mở không có Import; có Export/Bulk mail/Document request/Archive/Un-archive/Delete. Không kết luận Import không tồn tại ở mọi luồng khác. |
| TC_CAN_26 | Name quá dài | Sửa/tách → CAN-V2-09, CAN-V2-10, CAN-V2-11 | Giới hạn HTML thực tế 100, không phải 255; biên 99/100/101. |
| TC_CAN_27 | Unicode + trim | Tách → CAN-V2-30; trim chờ | Xác nhận mục tiêu lưu tiếng Việt; trim là hành vi khác, cần đặc tả và thử lưu riêng. |
| TC_CAN_28 | Resume 0 KB | Chờ | Chưa thử upload file rỗng và chưa có quy tắc chấp nhận. Không tự đặt thông báo lỗi. |
| TC_CAN_29 | Bulk Delete | Giữ/sửa → CAN-V2-33 | Chỉ chọn 3 fixture thuộc RUN, không chọn ngẫu nhiên dữ liệu demo. |
| TC_CAN_30 | Sort Applied Date | Đổi mục tiêu → CAN-V2-24 | Cột Applied Date/Date Created không thấy trong bảng đã khảo sát; sort Candidates/Name có UI. Sort ngày nộp gốc vẫn chờ xác minh, không coi Name sort là tương đương. |
| TC_CAN_31 | Empty state | Gộp phần Search → CAN-V2-16 | Trùng mục tiêu với TC_CAN_10; filter rỗng có thể thêm khi cần kiểm tra riêng nguyên nhân không có dữ liệu. |
| TC_CAN_32 | Giữ filter sau Edit | Chờ yêu cầu UX | Chưa thử luồng lưu để xác nhận persistence; không có căn cứ buộc phải giữ mọi filter. CAN-V2-28 không bao phủ yêu cầu này. |
| TC_CAN_33 | Refresh form | Chờ đặc tả | Hai kết quả gốc cho phép trái nhau; Back không lưu được thiết kế ở CAN-V2-29 nhưng không tương đương refresh. Cần chọn tiêu chí persistence/cảnh báo rõ ràng. |
| TC_CAN_34 | Auto-mail khi đổi Stage | Chờ cấu hình + mailbox + đặc tả | Dashboard hiển thị bước thiết lập Mail Server chưa hoàn tất; chưa xác minh auto-mail. Không gửi thư đến địa chỉ của seed để thử. |
| TC_CAN_35 | Direct URL sau Delete | Chờ xác minh cơ chế xóa/route | Chi tiết đã thấy /recruitment/candidate-view/1/, không dùng /candidates/detail/123 giả định. Cần fixture đã xóa, lưu URL thật và yêu cầu response/UX được duyệt. |

## Assets

| Mã gốc | Mục tiêu gốc | Xử lý / mã V2 | Lý do hoặc điều kiện còn thiếu |
|---|---|---|---|
| TC_AST_01 | Tạo đầy đủ | Sửa → AST-V2-01 | Thay Asset Code bằng Serial No.; thêm Purchase Date, Quantity; chọn Category/Batch hiện có. |
| TC_AST_02 | Tạo tối thiểu | Sửa → AST-V2-02 | Batch tùy chọn; Cost/Purchase Date/Serial/Category cần điền; Quantity có default. |
| TC_AST_03 | Trống required | Tách → AST-V2-03, AST-V2-04, AST-V2-05, AST-V2-06, AST-V2-07 | Tách default còn sẵn với trường thực sự rỗng; validation cụ thể theo form. |
| TC_AST_04 | Trùng Asset Code | Chờ quy tắc Serial | Serial No. khác Batch; chưa xác minh unique toàn hệ thống/theo công ty và phản hồi khi trùng. |
| TC_AST_05 | Cost âm | Chờ đặc tả và probe lưu | Input number không có min HTML, không suy ra server cho phép hoặc từ chối số âm. Cần xác định quy tắc rồi thử fixture riêng. |
| TC_AST_06 | Cost là chữ | Sửa → AST-V2-08 | Kiểm tra type=number và không nhận chuỗi chữ thành số hợp lệ; không ép thông báo server chưa thấy. |
| TC_AST_07 | Upload ảnh sai định dạng | Chờ xác định đúng luồng | Asset Creation không thấy file input; Allocation có Assign Condition Images, Return có Return Condition Images. Muốn chuyển sang ảnh bàn giao phải là case mới với quy tắc file cụ thể. |
| TC_AST_08 | Update | Giữ/sửa → AST-V2-14 | Đổi Name/Cost trên fixture riêng, đọc lại sau reload. |
| TC_AST_09 | Delete | Giữ/sửa → AST-V2-26 | Chọn tài sản chưa cấp phát và không phụ thuộc cản xóa; không xóa seed. |
| TC_AST_10 | Assign | Sửa → AST-V2-28 | Dùng Requests & Allocation → Asset Allocation → Create; có Assigned By và ảnh bàn giao bắt buộc; không nhập Assigned Date trên form Create đã khảo sát. |
| TC_AST_11 | Assign thiếu Employee | Sửa → AST-V2-29 | Assigned To là trường cần kiểm tra; các trường/ảnh khác phải hợp lệ. |
| TC_AST_12 | Assign tài sản đang gán | Sửa → AST-V2-31 | Kiểm tra lựa chọn tài sản ở form Allocation; asset status trên UI là In Use, không gọi Assigned. |
| TC_AST_13 | Return bình thường | Sửa → AST-V2-32 | Return Status=Healthy, không phải Good; kiểm tra allocation/history và trạng thái Available theo tiêu chí luồng trả bình thường. |
| TC_AST_14 | Return Damaged | Sửa một phần → AST-V2-33 | Dùng Major damage thực tế; không tự đặt Damaged/Under Maintenance hoặc cấm cấp phát đến khi sửa khi chưa có quy tắc. Tác dụng lên asset status còn chờ. |
| TC_AST_15 | Return Date trước Assigned Date | Chờ đặc tả/probe | Có Return Date nhưng chưa xác minh quy tắc so sánh. Không gán thông báo Return date cannot be earlier... nếu chưa thấy. |
| TC_AST_16 | History | Sửa → AST-V2-34 | Có trang Asset History riêng; không giả định có tab History trong chi tiết Asset. |
| TC_AST_17 | Search tên | Giữ/sửa → AST-V2-17 | Dùng tên fixture; ghi trường Search thực tế. |
| TC_AST_18 | Search mã | Đổi cách kiểm tra → AST-V2-18 | Dùng Filter → Serial No. đã thấy. Search mặc định có tìm theo serial hay không vẫn chưa xác minh. |
| TC_AST_19 | Filter Category | Giữ/sửa → AST-V2-20 | Không dùng Electronics/Furniture cố định khi dữ liệu hiện tại là Laptops/Phones/... |
| TC_AST_20 | Filter Status | Giữ/sửa → AST-V2-21 | Available có trong UI. |
| TC_AST_21 | Category + Status | Giữ/sửa → AST-V2-22 | Dùng tổ hợp fixture thực, không dựa kết quả rỗng. |
| TC_AST_22 | Sort Cost | Chờ điểm truy cập | Bảng đã khảo sát không có Cost header sort; không giả định có thể nhấn cột đó. AST-V2-24 kiểm tra grouping, không thay thế sort Cost. |
| TC_AST_23 | Pagination | Sửa → AST-V2-23 | Mặc định Group by Category; dùng phân trang của đúng nhóm. |
| TC_AST_24 | Max Name | Tách → AST-V2-09, AST-V2-10, AST-V2-11 | HTML maxlength=255; dùng 254/255/256 thay vì chỉ chuỗi 300. |
| TC_AST_25 | Unicode/ký tự đặc biệt | Giữ/sửa → AST-V2-13 | Tên và serial fixture riêng. |
| TC_AST_26 | Bulk Delete | Chờ khảo sát khi đã chọn dòng | Menu chưa chọn dòng đã thấy Import/Export, chưa thấy Bulk Delete. Cần xác minh trạng thái có selection trước khi kết luận áp dụng/không áp dụng. |
| TC_AST_27 | XSS | Chờ bảo mật riêng | Cần oracle về escape/thực thi ở các điểm hiển thị; không có alert không đủ kết luận. |
| TC_AST_28 | SQL injection | Chờ bảo mật riêng | Cần thiết kế và baseline quyền/dữ liệu; không dùng không có lỗi DB làm bằng chứng đầy đủ. |
| TC_AST_29 | Quyền tạo Asset | Chờ tài khoản + ma trận quyền | URL /assets/create gốc chưa có căn cứ; thao tác Create thực tế mở modal từ /asset/asset-category-view/. Lấy endpoint thật khi thiết kế kiểm tra quyền. |
| TC_AST_30 | Export | Sửa → AST-V2-27 | Có export XLSX/CSV/PDF; kiểm tra định dạng và tập dữ liệu, không chỉ download. V2 chọn XLSX; CSV/PDF có thể thêm case riêng. |
| TC_AST_31 | Attachment 0 KB | Chờ | Asset Creation chưa thấy attachment; xác định Allocation/Return nếu đó là mục tiêu, rồi làm rõ loại file/rỗng. |
| TC_AST_32 | Quantity=0 → Out of Stock | Chờ quy tắc Quantity | Có Quantity ở Create, chưa xác nhận Edit và tác dụng khi bằng 0. Không thấy status Out of Stock trong option; không tự yêu cầu chuyển sang trạng thái đó. |
| TC_AST_33 | Hủy Delete | Giữ/sửa → AST-V2-25 | Fixture riêng, xác nhận bản ghi còn sau reload. |
| TC_AST_34 | Không cho chọn Employee Inactive | Chờ dữ liệu + yêu cầu | Có dropdown Assigned To; chưa có fixture inactive và chưa xác nhận chính sách cấp phát. |
| TC_AST_35 | URL sau xóa | Chờ URL chi tiết/cơ chế xóa | Chi tiết hiện mở modal, URL trang chính không phải URL của một tài sản. Cần lưu endpoint chi tiết thật và yêu cầu xử lý bản ghi đã xóa. |

## Performance Meetings

| Mã gốc | Mục tiêu gốc | Xử lý / mã V2 | Lý do hoặc điều kiện còn thiếu |
|---|---|---|---|
| TC_MTG_01 | Tạo lịch họp đầy đủ | Sửa → MTG-V2-01 | Date một trường; Manager/Employees nhiều lựa chọn; thêm Answerable Employees/Template; bỏ link/status giả định. |
| TC_MTG_02 | Tạo tối thiểu | Sửa → MTG-V2-02 | Phải có Manager; Template/Answerable Employees tùy chọn. |
| TC_MTG_03 | Trống required | Tách → MTG-V2-03, MTG-V2-04, MTG-V2-05, MTG-V2-06, MTG-V2-07 | Server trả lỗi Title/Date/Employees/Manager, dù Employees không required HTML. |
| TC_MTG_04 | End trước Start | Chờ/không áp dụng trên form hiện tại | Chỉ có Date datetime-local, chưa thấy Start và End riêng. Không thể thực hiện bước gốc bằng form đã khảo sát. |
| TC_MTG_05 | Cấm ngày quá khứ | Chờ quy tắc nghiệp vụ | Không thấy min HTML; danh sách có cuộc họp quá khứ không chứng minh form có cho tạo quá khứ hay không. Cần yêu cầu và probe riêng. |
| TC_MTG_06 | Cấm trùng lịch | Chờ đặc tả | Chưa thấy thời lượng/khoảng họp; cần xác định conflict theo timestamp hay khoảng thời gian, theo Employee hay Manager. |
| TC_MTG_07 | Title ngắn/dài | Tách phần max → MTG-V2-08, MTG-V2-09, MTG-V2-10 | Max HTML là 100, không phải 200. Chưa có căn cứ Title 1 ký tự phải bị từ chối. |
| TC_MTG_08 | Meeting Link sai | Chờ/không áp dụng form hiện tại | Không thấy trường Meeting Link. Không chuyển nội dung này sang Title rồi gọi là URL validation. |
| TC_MTG_09 | Start/In Progress | Chờ điểm truy cập/đặc tả | Không thấy Start Meeting hoặc Status đó. |
| TC_MTG_10 | Complete/khóa lịch | Chờ điểm truy cập/đặc tả | Không thấy Complete Meeting; chưa có căn cứ khóa Edit khi hoàn tất. |
| TC_MTG_11 | Cancel + lý do | Chờ; Archive mới ở MTG-V2-32 | Archive là lưu trữ, không tương đương Cancel và không có căn cứ yêu cầu lý do hủy. |
| TC_MTG_12 | Reschedule | Đổi thao tác → MTG-V2-17 | Sửa Date qua Edit; không yêu cầu nút Reschedule riêng, status hoặc email. |
| TC_MTG_13 | No-show/Missed | Chờ điểm truy cập/đặc tả | Không thấy control hoặc option này trong các màn hình đã mở. |
| TC_MTG_14 | Hủy Delete | Giữ/sửa → MTG-V2-33 | Xác minh fixture còn tồn tại, không chỉ popup đóng. |
| TC_MTG_15 | Delete | Giữ/sửa → MTG-V2-34 | Không ép toast chưa quan sát; reload và kiểm tra đối chứng. |
| TC_MTG_16 | Meeting Notes | Sửa → MTG-V2-20 | UI là Add MoM → Add Response → Response, không phải ô Meeting Notes/Save Notes. |
| TC_MTG_17 | Performance Rating 4.5/5 | Chờ template/quy tắc | Không thấy rating trực tiếp; có Question Template. Phải khảo sát câu hỏi và loại đáp án cụ thể, không tự đặt thang 5. |
| TC_MTG_18 | Rating ngoài thang 10 | Chờ template/quy tắc | Mâu thuẫn với thang 5 ở case trước; chỉ thiết kế biên sau khi xác nhận range/step của câu hỏi thật. |
| TC_MTG_19 | Edit Notes | Chờ luồng cập nhật | Đã mở Add MoM nhưng chưa xác minh editor cập nhật biên bản cũ hay tạo response mới. MTG-V2-21 kiểm tra đóng editor không Save, không tương đương Edit Notes. |
| TC_MTG_20 | Upload báo cáo PDF | Chờ điểm truy cập/loại file | Chưa thấy attachment tài liệu PDF ở Create/Details; nút Picture trong rich editor không chứng minh có upload báo cáo PDF. |
| TC_MTG_21 | Upload EXE sai loại | Chờ điểm truy cập/loại file | Chưa có upload tài liệu đã xác minh nên chưa có oracle về định dạng hợp lệ. |
| TC_MTG_22 | Search Title | Giữ/sửa → MTG-V2-23 | Dùng title fixture; Enter và chờ HTMX. |
| TC_MTG_23 | Search Employee | Đổi cách kiểm tra → MTG-V2-26 | Dùng Filter Employee đang có. Search mặc định có tìm tên Employee hay không vẫn chờ xác minh. |
| TC_MTG_24 | Filter Completed | Chờ; Active mới ở MTG-V2-30 | Không thấy filter Status=Completed. Active thuộc lưu trữ, không tương đương trạng thái hoàn thành. |
| TC_MTG_25 | Date Range | Sửa → MTG-V2-29 | Dùng Date greater than or equal / Date less than or equal; không giả định preset This Week. |
| TC_MTG_26 | Calendar View | Chờ điểm truy cập | Không thấy nút Calendar tại màn hình/vai trò đã khảo sát; chưa kết luận mọi cấu hình đều không có. |
| TC_MTG_27 | Pagination | Chờ dữ liệu và control | Baseline chỉ có 6 cuộc họp, chưa thấy trang 2. Cần dataset vượt ngưỡng và xác nhận renderer có phân trang trước khi chuẩn hóa bước Next. |
| TC_MTG_28 | Export Excel/PDF | Chờ điểm truy cập | Chưa thấy Export tại Meetings; không suy ra mọi module dùng chung đều có nút này. |
| TC_MTG_29 | Quyền xem họp người khác | Chờ hai tài khoản + ma trận quyền | Cần phân biệt Employee/Manager/Answerable Employees, quyền Admin và quyền tổ chức. Lấy endpoint Details thật từ UI, không dùng /performance/meetings/detail giả định. |
| TC_MTG_30 | Email mời tự động | Chờ SMTP/mailbox + yêu cầu | Dashboard có setup Mail Server chưa hoàn tất; chưa kiểm chứng gửi thư. Không gửi mail đến seed để thử. |
| TC_MTG_31 | Email đổi lịch | Chờ SMTP/mailbox + yêu cầu | Edit Date không tự chứng minh có notification. Cần hộp thư test và cấu hình trigger. |
| TC_MTG_32 | XSS Title/Notes | Chờ bảo mật riêng | Title và rich editor Response có bề mặt hiển thị khác nhau; cần test riêng và oracle thực thi/sanitization. |
| TC_MTG_33 | SQL injection Search | Chờ bảo mật riêng | Không có 500/không trả toàn bộ dữ liệu là quan sát hẹp, không kết luận an toàn SQL. |
| TC_MTG_34 | Empty state | Giữ/sửa → MTG-V2-24 | Thông báo thực tế No filtered records found at the moment. |
| TC_MTG_35 | Direct URL sau xóa | Chờ URL/cơ chế xóa | Details hiện là modal trên /pms/view-meetings/; không có căn cứ URL /performance/meetings/detail/88. Cần endpoint thật và oracle cho deleted record. |

## Điều kiện đưa các mục Chờ trở lại bộ thực thi

1. Ghi nguồn yêu cầu hoặc biên bản xác nhận hành vi mong muốn; không lấy việc hệ thống đang làm làm đặc tả nếu đó có thể là lỗi.
2. Xác định đúng màn hình, tài khoản/vai trò, dữ liệu và điểm quan sát. Bước thao tác phải thực hiện được từ giao diện hiện tại.
3. Chuẩn bị fixture riêng, tách từng lớp dữ liệu và biên, định nghĩa expected đủ rõ để quyết định Pass/Fail.
4. Bổ sung mã case mới hoặc phiên bản kế tiếp và cập nhật mapping. Không thay kết quả Untested thành Passed chỉ vì đã thấy nút/trường.
