# 05 · Điền dữ liệu JSON

[Trang chính](../README.md) · [Mẫu gồm câu chọn một và chọn nhiều](../data/templates/certificate.template.json) · [Bộ ACE](../data/certificates/ace.json) · [JSON Schema](../data/schemas/certificate.schema.json)

## Bổ sung giải thích vào ACE

Mở `data/certificates/ace.json` bằng trình soạn thảo UTF-8. Tìm chính xác `"id": "ace-001"`. Trong câu này có nhiều trường cùng tên.

| Vị trí | Ý nghĩa |
|---|---|
| keywords ngay sau question | Các cụm cần chú ý trong đề |
| options → phần tử có id B → explanation | Lý do riêng tại lựa chọn B, kể cả khi B sai |
| options → phần tử có id B → keywords | Từ khóa nằm trong văn bản lựa chọn B |
| explanation cùng cấp với correctAnswers | Lời giải chung sau khi chấm |
| note | Lưu ý công khai của người soạn, có thể thấy trước khi chấm. Không ghi đáp án ở đây |

Ví dụ, ở câu ACE đầu tiên, có thể điền `["who has accessed data"]` vào keywords của đề và `["Data Access audit logs"]` vào keywords của A. Không thay cả câu bằng ví dụ bên dưới. Nếu chưa có giải thích, để `""`. Nếu chưa có từ khóa, để `[]`.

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
- Từ khóa là đoạn trích **khớp cả hoa thường, khoảng trắng và dấu**. Chuỗi đơn giản tô mọi lần khớp và tự chọn màu theo vị trí. Để chỉ tô lần hai, dùng `{"text":"ví dụ","occurrence":2,"kind":"clue"}` trong mảng. Các kiểu là clue cho gợi ý, correct cho điểm đúng và incorrect cho điểm sai. Loại tô không thay đổi kết quả chấm.
- Có thể giữ trống description, category, logo và các danh sách references, images, tags, communityVotes theo mẫu. Logo là tên ảnh có sẵn trong `public/images/certificates` hoặc chuỗi ảnh xuất từ trang quản trị. Hình đề dùng liên kết HTTPS từ nguồn tin cậy.
- Dùng dấu ngoặc kép, không viết chú thích hoặc để dấu phẩy cuối. Tối đa 3.000 câu mỗi bộ. Khi nhập qua web, file tối đa 4 MB và dữ liệu xử lý tối đa 3,95 MB. Nên chia bộ lớn thành các phần có mã riêng.
- Kiểm tra trước khi đưa vào thư mục đồng bộ bằng màn hình **Nhập JSON → Xem trước**. Hoặc kiểm tra các tệp đã đặt trong thư mục bằng `npm.cmd run data:validate`. Nếu lỗi ở `questions.0.options.1`, đó là câu đầu, phương án thứ hai vì chỉ mục bắt đầu từ 0.
