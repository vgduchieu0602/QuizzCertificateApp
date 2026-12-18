# 01 · Mở QuizLab trên Windows

[Trang chính](../README.md) · [Dùng Supabase Cloud](02-supabase.md)

## Lần đầu

1. Cài [Node.js 24](https://nodejs.org/) và [Docker Desktop](https://www.docker.com/products/docker-desktop/). Khởi động Docker Desktop và đợi trạng thái đang chạy. Chỉ chạy thử trên mạng tin cậy vì Docker có thể mở cổng trên mạng nội bộ.
2. Mở thư mục dự án có `package.json` và nhấp đúp **Start-MVP.cmd**. Lần đầu cần Internet. Giữ cửa sổ này mở.
3. Chương trình cài thư viện còn thiếu, mở Supabase trong Docker, chuẩn bị các bảng, chuyển dữ liệu cũ nếu có, đồng bộ đề và chạy Next.js. Đợi **Ready** rồi mở [http://127.0.0.1:3133](http://127.0.0.1:3133).
4. Trong thư mục dự án mở `.quizlab` rồi mở `accounts.json` bằng Notepad. Lấy cả hai trường email và password của **cùng một** tài khoản. Tài khoản learner dùng để học, admin có thêm mục Quản trị. Đăng xuất ở góc trên bên phải khi muốn đổi vai trò.
5. Kiểm tra có thẻ **AWS Certified Solutions Architect – Associate**. Chọn thẻ để thấy hai thời điểm xem đáp án và sáu nhóm câu hỏi. Thử chọn Theo khoảng từ 1 đến 2, làm một câu và tải lại trang để kiểm tra dữ liệu còn lưu.

Tài khoản được tạo ngẫu nhiên cho máy này. Tệp tài khoản chứa mật khẩu rõ, cần giữ kín. Không cần đăng ký dịch vụ Cloud để chạy cách này. Địa chỉ Supabase thử là `http://127.0.0.1:54321`. Tệp `.env.local` chứa cấu hình kết nối, không dùng để tra mật khẩu học viên.

## Mỗi lần sau

Mở Docker Desktop, chạy Start-MVP rồi mở lại đường dẫn. Muốn tắt, nhấn **Ctrl+C** ở cửa sổ Next.js, sau đó nhấp đúp **Stop-MVP.cmd**. Dữ liệu vẫn ở Docker. Không xóa ổ dữ liệu Docker hay chạy lệnh reset nếu muốn giữ lịch sử.

## Khi không vào được

- **Không nhận node hoặc npm** → cài Node, đóng cửa sổ lệnh rồi mở lại. Nếu vừa thay phiên bản mã nguồn, chạy `npm.cmd ci` trong thư mục dự án.
- **Không kết nối Docker** → kiểm tra Docker Desktop đã sẵn sàng và đang dùng Linux containers.
- **Cổng đang bận** → đóng phiên QuizLab trước, dừng bằng Stop-MVP rồi mở lại. Tránh chạy hai cửa sổ đồng bộ cùng lúc.
- **Cấu hình không phải Supabase cục bộ** → chương trình dừng để bảo vệ dữ liệu Cloud. Dùng `npm.cmd run dev` nếu muốn kết nối Cloud. Nên dùng hai thư mục dự án riêng.
- **Thông báo JSON lỗi hoặc xung đột** → mở [06](06-du-lieu.md). Nếu không còn tài khoản hợp lệ sau khi Docker bị xóa dữ liệu, giữ bản sao riêng tệp accounts.json, kiểm tra đã đúng môi trường cục bộ trước khi đổi tên tệp và chạy lại để tạo tài khoản thử mới.
