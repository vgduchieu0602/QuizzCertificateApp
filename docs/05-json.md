# 05 · Điền dữ liệu JSON

[Trang chính](../README.md) · [Mẫu gồm câu chọn một và chọn nhiều](../data/templates/certificate.template.json) · [Bộ SAA-C03](../data/certificates/SAAC03.json) · [JSON Schema](../data/schemas/certificate.schema.json)

## Thêm khóa mới bằng một tệp JSON

1. Sao chép file mẫu vào `data/certificates`. Đặt tên mới, chẳng hạn `az-900.json`, rồi đặt `certificate.id` là `az-900`. Nếu đang cập nhật khóa có sẵn, giữ nguyên mã của khóa. Ví dụ `CLFC02.json` dùng mã `CLFC02`, còn `certificate.code` hiển thị là `CLF-C02`.
2. Điền `certificate.name` và thay câu mẫu bằng ít nhất một câu thật có ID, số câu, nội dung, phương án và đáp án đúng. Điền `provider` và `roles` để có bộ lọc tương ứng. Giải thích và từ khóa có thể bổ sung sau. Đặt `isPublished` là `true` để học viên thấy khóa.
3. Lưu UTF-8. Có thể kiểm tra riêng file bằng `npm.cmd run data:validate -- az-900` trong thư mục dự án. Thay `az-900` bằng mã của bạn.
4. Nếu Start-MVP đang chạy, đợi cửa sổ báo `az-900.json → Storage` rồi tải lại Dashboard. Nếu ứng dụng đang tắt, mở Docker Desktop và chạy Start-MVP. Tệp hợp lệ được lưu tự động vào Supabase cục bộ. Không cần tạo khóa trước trong Quản trị hoặc chạy SQL. Trên bản Vercel dùng Supabase Cloud, quản trị viên dùng **Nhập JSON → Xác nhận nhập**.

## Bổ sung giải thích vào SAA-C03

Mở `data/certificates/SAAC03.json` bằng trình soạn thảo UTF-8. Tìm chính xác `"id": "ace-001"`. Mã câu giữ nguyên từ bộ Google Cloud cũ.

| Vị trí | Ý nghĩa |
|---|---|
| keywords ngay sau question | Các cụm cần chú ý trong đề |
| options → phần tử có id B → explanation | Lý do riêng tại lựa chọn B, kể cả khi B sai |
| options → phần tử có id B → keywords | Từ khóa nằm trong văn bản lựa chọn B |
| explanation cùng cấp với correctAnswers | Lời giải chung sau khi chấm |
| note | Lưu ý công khai của người soạn, có thể thấy trước khi chấm. Không ghi đáp án ở đây |

Ví dụ, ở câu đầu tiên của tệp, có thể điền `["who has accessed data"]` vào keywords của đề và `["Data Access audit logs"]` vào keywords của A. Không thay cả câu bằng ví dụ bên dưới. Nếu chưa có giải thích, để `""`. Nếu chưa có từ khóa, để `[]`.

Lưu tệp. Khi dùng Start-MVP, đợi cửa sổ báo đồng bộ thành công rồi **bắt đầu phiên mới**. Trên Cloud, nhập lại bằng Quản trị. Bấm Xác nhận để thấy lời giải. Phiên cũ luôn dùng bản lúc bắt đầu.

## Ví dụ một tệp hoàn chỉnh

```json
{
  "schemaVersion": 2,
  "certificate": {
    "id": "toan",
    "name": "Toán cơ bản",
    "provider": "Đào tạo nội bộ",
    "code": "MATH",
    "roles": ["Học viên"],
    "language": "vi",
    "isPublished": false
  },
  "questions": [
    {
      "id": "toan-001",
      "number": 1,
      "type": "single_choice",
      "question": "Số nào chia hết cho 3?",
      "keywords": ["chia hết cho 3"],
      "options": [
        {
          "id": "A",
          "text": "10",
          "keywords": [{"text": "10", "kind": "incorrect"}],
          "explanation": "10 chia 3 dư 1."
        },
        {
          "id": "B",
          "text": "12",
          "keywords": ["12"],
          "explanation": "12 bằng 3 nhân 4."
        }
      ],
      "correctAnswers": ["B"],
      "explanation": "Tổng các chữ số của 12 bằng 3."
    }
  ]
}
```

## Quy tắc để nhập thành công

- Khi đồng bộ bằng thư mục, tên file bằng `certificate.id` cộng `.json`, ví dụ `toan.json`. Mã phân biệt hoa thường, tối đa 80 ký tự Latin không dấu, số, dấu gạch ngang hoặc gạch dưới. Tránh mã chỉ khác nhau ở chữ hoa và chữ thường trên Windows. Mã chứng chỉ new dành cho ứng dụng.
- Mỗi câu có **id cố định** và **number** nguyên dương duy nhất trong bộ. Đổi thứ tự bằng cách di chuyển phần tử trong danh sách và chỉnh number hiển thị nếu cần. Giữ id để giữ liên kết tiến độ. Đặt id mới cho nội dung hoàn toàn mới. Không tái sử dụng id đã xóa cho câu khác.
- Có 2 đến 26 phương án, mã A–Z không trùng. Một đáp án dùng `single_choice`. Nhiều đáp án dùng `multiple_choice` với ví dụ `"correctAnswers": ["A", "C"]`. Không điền mã ngoài danh sách lựa chọn.
- Từ khóa là đoạn trích **khớp cả hoa thường, khoảng trắng và dấu**. `questions[].keywords` trích từ nội dung câu hỏi. `options[].keywords` trích từ `text` của chính phương án đó. Ví dụ, nếu phương án ghi `Amazon CloudWatch`, có thể tô `CloudWatch` và ghi các thuật ngữ liên quan như `metrics` hay `alarms` vào `explanation`. Chuỗi đơn giản tô mọi lần khớp và tự chọn màu theo vị trí. Để chỉ tô lần hai, dùng `{"text":"ví dụ","occurrence":2,"kind":"clue"}` trong mảng. Các kiểu là clue cho gợi ý, correct cho điểm đúng và incorrect cho điểm sai. Loại tô không thay đổi kết quả chấm.
- Có thể giữ trống description, category, logo và các danh sách references, images, tags, communityVotes theo mẫu. Logo là tên ảnh có sẵn trong `public/images/certificates` hoặc chuỗi ảnh xuất từ trang quản trị. Hình đề dùng liên kết HTTPS từ nguồn tin cậy.
- Dùng dấu ngoặc kép, không viết chú thích hoặc để dấu phẩy cuối. Tối đa 3.000 câu mỗi bộ. Khi nhập qua web, file tối đa 4 MB và dữ liệu xử lý tối đa 3,95 MB. Nên chia bộ lớn thành các phần có mã riêng.
- Kiểm tra trước khi đưa vào thư mục đồng bộ bằng màn hình **Nhập JSON → Xem trước**. Hoặc kiểm tra các tệp đã đặt trong thư mục bằng `npm.cmd run data:validate`. Nếu lỗi ở `questions.0.options.1`, đó là câu đầu, phương án thứ hai vì chỉ mục bắt đầu từ 0.
