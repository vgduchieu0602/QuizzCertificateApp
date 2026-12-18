# 04 · Tạo và bảo trì bộ đề

[Trang chính](../README.md) · [Quy tắc điền JSON](05-json.md)

## Tôi đã có bộ đề hoàn chỉnh

Đăng nhập tài khoản admin → **Quản trị**. Nếu đây là lần đầu thêm SAA-C03 trên Cloud, bấm **Nhập JSON** ngay tại danh sách, chọn [SAAC03.json](../data/certificates/SAAC03.json), kiểm tra đúng 387 câu rồi **Xác nhận nhập**. Nếu mã đã tồn tại, mở chứng chỉ đó trước khi nhập.

Tệp SAAC03 hiện giữ 387 câu Google Cloud từ bộ ACE cũ. Mã SAAC03 có tiến độ riêng. Tiến độ trước đây vẫn lưu theo mã ace.

Tệp được lưu vào Storage của dự án đang kết nối. Về Chứng chỉ để kiểm tra. Học viên sẽ thấy ngay khi tải lại danh sách nếu bộ đề đã phát hành và có ít nhất một câu. Không cần sửa mã nguồn hoặc triển khai lại.

## Tôi muốn tạo chứng chỉ khác

1. **Quản trị → Tạo chứng chỉ**. Điền tên, mã định danh duy nhất, mã hiển thị, nhà cung cấp, danh mục và vai trò cách nhau bằng dấu phẩy. Có thể chọn ảnh PNG, JPEG hoặc WebP tối đa 100 KB. Nhấn **Tạo chứng chỉ**. Bộ đề trống chỉ hiện trong quản trị.
2. Bấm **Tải JSON mẫu**. Mẫu mang sẵn thông tin chứng chỉ. Thay câu ví dụ bằng đề thật. Đặt mã câu riêng cho từng câu theo [05](05-json.md). Hoặc dùng **Thêm câu** để nhập thủ công.
3. Mở chứng chỉ → **Nhập JSON** → chọn tệp. Đối chiếu mã, tên, trạng thái phát hành, số câu, số câu có từ khóa. Mở dòng câu hỏi để xem chi tiết. Bấm **Hủy** nếu sai.
4. **Xác nhận nhập** thay **toàn bộ** danh sách câu và thông tin chứng chỉ bằng nội dung tệp. Nếu logo trong tệp trống, giao diện giữ ảnh hiện tại. Chứng chỉ đã phát hành phải giữ `isPublished: true`. Với bộ đề mới nhập dưới dạng nháp, bạn có thể bấm **Phát hành** khi sẵn sàng.
5. Mở cửa sổ riêng bằng tài khoản học viên và bắt đầu một phiên mới. Kiểm tra thẻ, bộ lọc, số câu, lời giải và từ khóa sau khi chấm.

![Tạo chứng chỉ](images/create.png)

## Tôi chỉ sửa vài câu

Mở **Quản trị → chọn chứng chỉ → Xuất bộ đề** trước để có bản sao. **Tải JSON mẫu** chỉ cho ví dụ, không phải bản sao đề.

- Gõ số câu hoặc một phần nội dung, bấm biểu tượng bút. Tích tất cả lựa chọn đúng. Điền lý do cho từng lựa chọn và giải thích chung. Nhấn **Lưu câu hỏi**. Nếu từ khóa cũ không còn khớp, bạn sẽ được hỏi trước khi bỏ chúng.
- Bấm thùng rác ở câu cần xóa, đọc lại số câu rồi xác nhận. Phiên mới sẽ bỏ câu này.
- Để sửa vai trò, tên hoặc các từ khóa, xuất bộ đề hiện tại, sửa JSON rồi nhập lại trong cùng chứng chỉ. Giữ nguyên mã chứng chỉ và mã các câu cũ.
- Ở mục **Ảnh chứng chỉ**, chọn hoặc đổi ảnh, kiểm tra hình xem trước rồi bấm **Lưu ảnh**. Để bỏ ảnh, chọn **Gỡ ảnh** rồi lưu.

![Quản lý bộ đề thử nghiệm](images/manage.png)

Nếu thấy thông báo có thay đổi từ nơi khác, giữ bản sửa của bạn riêng, tải lại trang và xuất bản mới nhất để đối chiếu trước khi thử lại.

## Phân trang

Trong **Quản trị → Quản lý chứng chỉ**, nhập **Số mục mỗi trang** từ 1 đến 100 rồi bấm **Lưu phân trang**. Mặc định là 20. Cài đặt dùng chung cho danh mục chứng chỉ, thành viên, câu hỏi, xem trước JSON, điều hướng trong bài, kết quả, Sổ tay và Lịch sử. Phân trang không thay đổi số câu trong bài.
