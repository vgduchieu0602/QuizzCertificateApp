# QuizLab · Luyện thi chứng chỉ nội bộ

**Muốn dùng ngay trên máy này?** Mở Docker Desktop, nhấp đúp [Start-MVP.cmd](Start-MVP.cmd), đợi dòng Ready rồi mở [QuizLab](http://127.0.0.1:3133). Xem email và mật khẩu thử trong `.quizlab/accounts.json`. Chọn **learner** để học hoặc **admin** để sửa đề. Nếu vừa cài máy, đọc [hướng dẫn chạy lần đầu](docs/01-chay-thu.md).

![Danh sách chứng chỉ của học viên](docs/images/dashboard.png)

**Đăng nhập → Chọn chứng chỉ → Chọn thời điểm xem đáp án → Chọn nhóm câu hỏi → Bắt đầu luyện tập.** Với **Sau mỗi câu**, bạn thấy đáp án và lời giải ngay khi xác nhận. Với **Sau khi nộp bài**, bạn có thể sửa lựa chọn và cắm cờ trước khi nộp. Cả hai cách đều áp dụng cho sáu nhóm câu hỏi.

## Tôi muốn làm gì?

| Việc cần làm | Mở hướng dẫn |
|---|---|
| Chạy hoặc tắt ứng dụng trên máy Windows | [01 · Chạy thử](docs/01-chay-thu.md) |
| Tạo Supabase riêng cho công ty, cấp quyền đăng nhập | [02 · Supabase và tài khoản](docs/02-supabase.md) |
| Học, tô sáng, lưu ghi chú và ôn lại câu sai | [03 · Dành cho học viên](docs/03-hoc-vien.md) |
| Quản lý chứng chỉ, ảnh, câu hỏi và phân trang | [04 · Quản trị bộ đề](docs/04-quan-tri.md) |
| Sửa SAAC03.json, thêm từ khóa và giải thích sai | [05 · Cách điền JSON](docs/05-json.md) |
| Biết dữ liệu nằm ở đâu, đồng bộ và sao lưu | [06 · Dữ liệu và bảo trì](docs/06-du-lieu.md) |
| Đưa ứng dụng lên Vercel cho công ty | [07 · Vercel](docs/07-vercel.md) |
| Tìm mã nguồn, thêm module và kiểm thử | [08 · Kiến trúc](docs/08-kien-truc.md) |

## Hai môi trường độc lập

- **Máy cá nhân** dùng Supabase chạy trong Docker. Không cần tài khoản Supabase Cloud. Khi đang chạy Start-MVP, sửa [data/certificates/SAAC03.json](data/certificates/SAAC03.json) rồi lưu. Chờ thông báo Storage, mở **phiên mới** và xác nhận đáp án để đọc thay đổi. Khi sửa trong Quản trị, tệp trên máy cũng được cập nhật.
- **Công ty** dùng dự án Supabase Cloud do công ty sở hữu. Làm lần lượt [02](docs/02-supabase.md), [07](docs/07-vercel.md) rồi [04](docs/04-quan-tri.md). Dùng **Quản trị → Nhập JSON** để đưa bộ đề lên. Các lần sau nên xuất bản đang dùng trước khi sửa. Thay đổi file trên máy hoặc triển khai lại Vercel không tự thay đề trên Cloud.

Ứng dụng đọc từng phiên bản JSON trong Supabase Storage. PostgreSQL lưu danh mục, quyền và tiến độ. Supabase Auth quản lý đăng nhập. Tệp đề không chứa mật khẩu hay ghi chú riêng của học viên. Đừng đưa `.env.local`, thư mục `.quizlab` hay bản sao dữ liệu nội bộ lên kho công khai.
