# Nhật ký khảo sát website thực tế

Ngày khảo sát: **31/10/2026**, người dùng ở Asia/Saigon. Tài khoản dùng khảo sát: **Admin demo công khai**. Trang đăng nhập hiển thị tài khoản demo; sidebar hiển thị **Horilla 2.2.0** và tên công ty **Northwind Technologies Inc.** Đây là ghi chép từ UI/accessibility và DOM trong phiên khảo sát, không phải trích mã nguồn Horilla hoặc kết quả đọc database.

## Phương pháp và giới hạn

Đã mở menu, danh sách, form tạo/sửa/chi tiết, bộ lọc, dropdown và một số editor. Đã thử Save trên form **thiếu dữ liệu**, Search từ khóa không tồn tại và lựa chọn Recruitment để quan sát form động. Không thử lưu dữ liệu hợp lệ, xóa bản ghi, thay đổi stage, cấp phát, thu hồi, Archive, lưu Response, tải lên file hoặc gửi email. Không chạy 105 test case V2 bằng runner Playwright trong đợt này.

Các đoạn bên dưới là trích đoạn chọn lọc/thuộc tính ghi nhận, không phải toàn bộ DOM. Không có ảnh chụp đã lưu thành file trong gói này. Một số phản hồi HTMX đến sau lần đọc đầu, nên khi thiết kế automation phải đợi nội dung mới trước khi assert. Với Add MoM, giao diện trực quan và accessibility xác nhận editor Add Response sau khi mở; snapshot danh sách cũ không đủ để kết luận thao tác thất bại.

## E-CAN — Recruitment Candidates

Nguồn chính: [Candidates](https://hr.demo.horilla.com/recruitment/candidate-view/), [Create đã quan sát từ form](https://hr.demo.horilla.com/recruitment/candidate-create/?container=true), [chi tiết seed đã mở](https://hr.demo.horilla.com/recruitment/candidate-view/1/).

### E-CAN-01 — Danh sách

Giao diện có Search Input, List, Card, Filter, Actions, Create. Filter mặc định hiển thị Active: True. Baseline khảo sát có nút Select (80), trang 1/4; đây là snapshot dữ liệu, không phải số lượng cố định để đưa vào expected.

Các cột đã thấy: Candidates, Email, Phone, Rating, Recruitment, Job Position, Hired Date, Resume, Actions. Candidates có biểu tượng sort. Không thấy Applied Date/Date Created trong bảng hiện tại.

Các filter đã đọc: Rejection Reason, Phone, Hired Date, Country, Hired?, Email, Gender, State, Canceled?, Offer Status, Recruitment, Job Position, Department, Company, Recruitment Managers, Stage, Stage Managers, Talent Pool, Start Date, Closed?, End Date, Stage Type, Question & Response, Active?.

### E-CAN-02 — Create và HTML

| Control | Thuộc tính/giá trị đã ghi nhận |
|---|---|
| Name | `name=name`, `id=id_name`, type=text, required=true, maxlength=100 |
| Recruitment | select, `name=recruitment_id`, required=true |
| Job Position, Create ban đầu | select, required=false, ban đầu có placeholder và danh sách vị trí |
| Email | type=email, required=true, maxlength=254 |
| Mobile | type=text, required=false, maxlength=15 |
| Portfolio | type=url, required=false, maxlength=200 |
| Address | textarea, maxlength=255 |
| Resume | type=file, required=false; không có thuộc tính accept giới hạn trong bản DOM đã đọc |
| Source | Application Form / Inside software / Other; mặc định Inside software |
| Gender | Male / Female / Other; default Male; label có dấu *, required HTML=false |
| Active / Canceled | default Active bật, Canceled tắt |

Các control khác: Country, State, Zip Code (maxlength=30), Date Of Birth, Referral, Profile image. Không có First Name/Last Name riêng trong form đã mở.

### E-CAN-03 — Chọn Recruitment và so sánh Edit

Option Recruitment gồm Financial Analyst Hiring, Marketing Specialist Hiring, HR Business Partner Hiring, Sales Representative Hiring, Software Engineer Hiring.

Đã chọn Software Engineer Hiring trên form Create. Sau khi nạp động, Job Position còn option Software Engineer (value=1); required HTML của Create vẫn false tại thời điểm đọc. Form Edit seed Emma Walker hiển thị Job Position có dấu *, select required=true và các option `---------`, Software Engineer - (Engineering). Vì vậy không suy ra một danh sách required cố định chung cho cả Create/Edit từ một lần đọc ban đầu.

### E-CAN-04 — Chi tiết

Đã bấm Emma Walker, truy cập chi tiết `/recruitment/candidate-view/1/`. Có các tab About, Resume, Survey, Documents, Notes, History, Rating, Mail Log, Scheduled Interviews, Talent Pool, Onboarding. About hiển thị Current Stage=Applied - (Software Engineer Hiring), Hired=No và Offer Letter Status=Not Sent. Actions trong chi tiết đã mở có Edit. Trên danh sách có Add To Rejected Candidates, Add To Talent Pool, Send Mail, Convert To Employee/Converted, Edit và Delete.

Các dòng seed có Resume View trỏ `/media/`; điều này chưa chứng minh có file CV hợp lệ. Không dùng seed đó làm oracle download thành công.

### E-CAN-05 — Menu Actions

Menu danh sách đã mở: Export; Bulk mail; Create document request; Archive; Un-archive; Delete. Chưa thấy Import trong menu này. Không nhấn các thao tác có tác dụng nghiệp vụ.

### E-CAN-06 — Probe

- Save form Create chưa nhập: browser chặn, focus Name và hiển thị `Please fill out this field.`. DOM có Name/Recruitment/Email không hợp lệ. Không thấy lỗi dưới mọi ô đồng thời.
- Search `notfoundcandidate_CK_20261031` + Enter: `No filtered records found at the moment`, không còn hàng ứng viên. Tag Active=True vẫn có trong phạm vi.

## E-AST — Assets

Nguồn: [Assets](https://hr.demo.horilla.com/asset/asset-category-view/), [Requests & Allocation](https://hr.demo.horilla.com/asset/asset-request-allocation-view/), [Asset History](https://hr.demo.horilla.com/asset/asset-history/).

### E-AST-01 — Danh sách và chi tiết

Menu Assets có Dashboard, Assets, Asset Batches, Requests & Allocation, Asset History. Assets mở đường dẫn asset-category-view nhưng hiển thị tài sản, mặc định Group by Category. Có nhóm Laptops, Phones, Headphones, Monitors, Accessories, phân trang theo từng nhóm, Expand All/Collapse All.

Cột đã thấy: Asset Name, Category, Status, Serial No., Batch No, Actions. Filter có Asset Name, Serial No., Status, Category, Asset Batch Number, Purchase Date, Purchase Cost. Quick filter: Available, In Use, Not Available, Expired. Quick filter Expired không chứng minh Expired là option asset_status được lưu.

Đã mở chi tiết seed AST-2-0046, Name MacBook Air M3. Modal có Purchase Date=2026-10-12, Cost=1599.00, Status=Available, Batch No=LOT-2-2026-02, Category=Laptops và Duplicate/Edit/Delete. Không có thao tác Assign trong modal đã mở. Không sửa seed này.

### E-AST-02/03/04 — Form Asset Creation

| Control | Thuộc tính ghi nhận |
|---|---|
| Asset Name | name=asset_name, maxlength=255, required=true |
| Description | textarea, maxlength=255, required=false |
| Serial No. | name=asset_tracking_id, maxlength=30, required=true |
| Purchase Date | type=date, required=true, default 2026-10-31 trong phiên khảo sát |
| Cost | name=asset_purchase_cost, number, step=0.01, required=true, min không có |
| Category | required=true; Laptops/Phones/Headphones/Monitors/Accessories; có lựa chọn tạo Category |
| Status | In Use / Available / Not-Available; default Available; select HTML không required dù label có * |
| Batch Number | select, required=false; có lựa chọn tạo Batch |
| Quantity | number, required=true, default=1, min không có trong DOM đọc |
| Warranty Expiry Date | date, required=false |
| Notify Before (Days) | number, required=true, default=1; đã xuất hiện trong form phản hồi validation |

Có Save And Add Another và Save. Không có input upload file trong form Asset Creation được đọc. Một số ID select là UUID; mã view/form thay đổi theo màn hình, không phải locator cố định.

Probe: Save khi Name/Serial/Cost/Category trống, giữ default ngày và Quantity, trả `This field is required.` tại bốn trường đó. Không có tài sản hợp lệ được tạo bởi thao tác này.

### E-AST-05 — Asset Allocation

Requests & Allocation có các tab Asset, Asset Request, Asset Allocation, Service Request. Tab Asset mặc định trong phiên khảo sát không có bản ghi; không suy ra danh sách toàn bộ Assets rỗng từ tab này. Tab Asset Allocation có baseline 30 bản ghi, hai trang; số lượng này chỉ là quan sát.

Form Create Allocation: Asset (required), Assigned To (required), Assigned By (required, default Adam Admin), Assign Condition Images (file, required). Không thấy ô nhập Assigned Date trong Create. DOM cũng có return_status/return_request phục vụ form nhưng không được suy ra thành control người dùng thấy trên Create.

Dropdown Asset có tài sản Available, ví dụ AST-2-0046-MacBook Air M3. Các cột danh sách Allocation có Allocated User, Asset, Assigned Date, Return Date, Return Status, Options, Actions. Dòng chưa trả có nút Return; dòng đã trả có Returned. Không thực hiện cấp phát.

### E-AST-06 — Asset Return

Đã mở Return của một dòng seed để đọc form, sau đó đóng, không Save. Modal có Return Status, Return Date (default ngày khảo sát), Return Condition và Return Condition Images. Các lựa chọn tình trạng đã đọc trong DOM allocation: Minor damage, Major damage, Healthy, Lost. Chưa thử so sánh Return Date/Assigned Date hoặc xác minh asset_status sau Save.

### E-AST-07 — Asset History

Có trang riêng với các cột Asset, Asset Item, Employee, Assigned Date, Returned Date, Return Status. Đã thấy lịch sử Healthy, Major damage, Minor damage; bản ghi chưa trả có Returned Date=None, Return Status=None. Không coi đây là bằng chứng rằng các luồng Create/Return V2 đã chạy.

### E-AST-08 — Import/Export

Menu Actions Assets đã mở có Import/Export. Form export trong DOM có Excel (.xlsx), CSV (.csv), PDF (.pdf), tên file và lựa chọn cột. Chưa tải file. Chưa khảo sát menu sau khi chọn nhiều tài sản nên Bulk Delete còn chờ, không kết luận vắng hoàn toàn.

## E-MTG — Performance Meetings

Nguồn: [Meetings](https://hr.demo.horilla.com/pms/view-meetings/).

### E-MTG-01 — Danh sách và filter

Danh sách có Title, Employees, Managers, Date, MoM, Actions, checkbox, Create và Customize columns. Date có sort. Baseline 6 cuộc họp: các title gồm Goal alignment sync, Monthly one-on-one, Quarterly review prep, Performance check-in. Có title trùng nên không xác định bản ghi chỉ bằng Title.

Filter: Employee, Manager, Question Template, Date, Active; Department, Company, Shift, Reporting Manager, Job Position, Work Type; Date greater than or equal và Date less than or equal. Chưa thấy Status=Completed, preset This Week, Calendar, Export hoặc trang 2 trong màn hình khảo sát.

### E-MTG-02/03 — Form Create và probe

| Control | Thuộc tính và phản hồi |
|---|---|
| Title | id_title, type=text, maxlength=100, required=true |
| Date | id_date, datetime-local, required=true, không thấy min/max |
| Employees | id_employee_id, multi-select; required HTML=false nhưng Save trống trả lỗi required |
| Manager | id_manager, multi-select, required=true |
| Answerable Employees | id_answer_employees, multi-select, required=false |
| Question Template | id_question_template, select, required=false; có Performance Review |

Save form trống trả `This field is required.` cho Title, Date, Employees, Manager. Không tạo cuộc họp hợp lệ. Không thấy Description, Meeting Link, Start/End riêng hoặc trường status trong form này.

### E-MTG-04/05/07 — Details và MoM

Đã mở Goal alignment sync ngày 12/11/2026. Details hiển thị Date, Question Template=None, Managers=Aisha Okafor, Employees=Wei Zhang/Aisha Okafor, Answerable employees, Minutes of Meeting=`-`; có Add MoM, Answer disabled, Archive, Edit, Delete. Details là modal trên trang Meetings, không dùng URL `/performance/meetings/detail/88` từ bản gốc.

Add MoM mở hộp thoại **Add Response**, field **Response** với rich text editor và Save; có toolbar Bold/Underline/Link/Picture/Video... Đã đóng mà không nhập/lưu. Nút Picture trong editor không chứng minh chấp nhận file PDF/EXE như attachment báo cáo. Chưa khảo sát bộ câu hỏi và thang điểm của Performance Review; không khẳng định thang 5 hay 10.

### E-MTG-06 — Probe Search

Điền `notfoundmeeting_CK_20261031` vào Search, nhấn Enter. Kết quả là `No filtered records found at the moment`, có tag Search và không có hàng cuộc họp. Việc vừa fill mà bảng chưa đổi không được dùng làm kết quả cuối; phải chờ phản hồi tìm kiếm.

## Ngoài phạm vi bằng chứng hiện có

- Chưa đăng nhập tài khoản không phải Admin, chưa có ma trận quyền được duyệt.
- Dashboard có mục Next: Mail Server và nội dung yêu cầu cấu hình outgoing mail server. Đây là dấu hiệu setup chưa hoàn tất, không phải phép thử SMTP hay bằng chứng chắc chắn mọi mail đều bị tắt.
- Chưa có yêu cầu xác nhận unique email/serial, min Cost/Quantity, giới hạn upload hoặc quy tắc trùng lịch/ngày quá khứ.
- Chưa kiểm tra response HTTP của endpoint chi tiết sau Delete và chưa xác định hard/soft delete.
- Chưa thực hiện security test, đọc mã backend, đọc database hoặc kết luận về chống XSS/SQL injection.

Các giới hạn này được phản ánh trong [bảng đối chiếu](DOI_CHIEU_CASE_GOC.md). Không có giới hạn nào được đổi thành kết quả Passed hoặc lỗi sản phẩm trong gói tài liệu này.

## Kiểm tra nhất quán tài liệu

Đã kiểm tra bằng lệnh đọc file tại workspace: mỗi module có đúng 35 dòng test case với mã liên tục 01–35, tổng 105 mã khác nhau; cột của các dòng case nhất quán; bảng đối chiếu có đủ 105 mã gốc không trùng; các mã V2 được tham chiếu đều tồn tại; 9 liên kết nội bộ hợp lệ. Kết quả kiểm tra **cấu trúc tài liệu**: đạt. Đây không phải 105 kết quả Passed của website.

Các file nguồn chỉ được đọc. SHA-256 tại thời điểm bàn giao:

| File nguồn | SHA-256 |
|---|---|
| CN 1/Recruitment Candidates.md | `481BA7AA942E1F8972DB9F228AF9B3FCCC0208B2F90D7E8FC0F1C732F0947E56` |
| CN 2/Assets.md | `6C28AB78F7656C803A13FE697B5219B939BB6D82354EB653B3D511CECF2EB5BB` |
| CN 3/Performance Meetings.md | `BD5E0C2C8EEC40E4B53AB7B94F4496600A30F619EF1FE2C42CA863C0F400F61C` |
