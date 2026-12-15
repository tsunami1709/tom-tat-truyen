# Web Tóm Tắt Truyện (Quartz)

Đây là web tĩnh dựng bằng Quartz v5. Nội dung web nằm trong `content/`. Bản gốc của truyện nằm trong `nguon/`; thư mục này đã được gitignore và **không bao giờ** được đăng lên web.

- Xem thử trên máy: `npx quartz build --serve` → http://localhost:8080
- Đăng lên web: `npx quartz sync`

## Quy trình khi người dùng nói "tóm tắt chương X–Y truyện Z"

1. Đọc bản gốc trong `nguon/<slug-truyen>/`. Mỗi chương có thể là một file riêng hoặc gộp chung vào một file.
2. **Trước khi viết**, đọc toàn bộ `content/<slug-truyen>/thuat-ngu/` và `nhan-vat/` để dùng lại đúng tên đã có, không tạo trang trùng lặp.
3. Mỗi đợt tóm tắt khoảng 10 chương và ghi vào **một file**: `content/<slug-truyen>/Chương 011-020.md`. Số chương luôn ghi 3 chữ số.
4. Cập nhật hoặc tạo trang thuật ngữ và nhân vật, rồi cập nhật mục lục trong `content/<slug-truyen>/index.md` và bảng truyện ở `content/index.md`.
5. Báo lại cho người dùng: đợt này có những thuật ngữ và nhân vật mới nào, và chỗ nào bản gốc không rõ nghĩa.

## Cấu trúc một truyện

```
content/<slug-truyen>/          slug viết không dấu, nối bằng gạch ngang, ví dụ kiem-tam-luc
  index.md                      giới thiệu, bảng thông tin, mục lục tóm tắt
  Chương 001-010.md             mỗi đợt một file
  thuat-ngu/index.md            danh sách thuật ngữ theo nhóm
  thuat-ngu/<Tên thuật ngữ>.md  tên file giữ nguyên dấu tiếng Việt
  nhan-vat/index.md
  nhan-vat/<Tên nhân vật>.md
```

Mẫu chuẩn để làm theo: `content/kiem-tam-luc/`. File mẫu trống nằm ở `content/_mau/`; Quartz bỏ qua thư mục này nên nó không lên web.

## Quy tắc viết

- **Chỉ tóm tắt bằng lời mình.** Không chép nguyên văn đoạn văn của truyện. Trích dẫn tối đa 1 câu ngắn khi thật cần.
- File đợt chương mở đầu bằng callout `> [!summary] Tóm tắt nhanh` dài 2–4 câu. Sau đó mỗi chương có một mục `## Chương N — <tên chương>`, gồm 2–4 gạch đầu dòng. Chương ít sự kiện thì gộp lại, ví dụ `## Chương 11–12 — ...`.
- Gắn `[[Tên]]` cho thuật ngữ và nhân vật **lần đầu chúng xuất hiện trong mỗi mục chương**. Tên trong ngoặc phải trùng đúng tên file. Không cần ghi đường dẫn, vì Quartz tự ưu tiên trang cùng truyện.
- Đánh dấu bằng ký hiệu: `📌` cho chi tiết quan trọng hoặc cài cắm; `🧩` cho bí ẩn chưa có lời giải; `⚠️` cho spoiler lớn. Spoiler lớn nên đặt trong callout có thể thu gọn: `> [!warning]- Spoiler`.
- Trang thuật ngữ: frontmatter gồm `title`, `description` (1 câu), `tags: [thuat-ngu]`, và `aliases` nếu có cách viết khác. Phần thân gồm callout `[!abstract] <Nhóm>`, dòng `**Xuất hiện lần đầu:** [[Chương 001-010#Chương 4 — ...|Chương 4]]`, mục `## Giải thích`, và callout chỉ người đọc tới mục "Liên kết ngược".
- Khi thuật ngữ được giải thích thêm ở chương sau, thêm một gạch đầu dòng dạng `- Ch.N: ...` vào trang đó, không viết lại toàn bộ trang.
- Trang nhân vật: `tags: [nhan-vat]`, ghi vai trò, lần đầu xuất hiện, và các mốc quan trọng như tu vi hay thân phận, mỗi mốc kèm số chương.
- Trong frontmatter, giá trị `title` và `description` **luôn đặt trong ngoặc kép**, vì dấu `:` không có ngoặc sẽ làm build lỗi.
- Không bịa đặt. Chỗ nào bản gốc không rõ thì viết *"Chưa rõ: ..."*.
