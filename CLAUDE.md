# Web Tóm Tắt Truyện (Quartz)

Đây là web tĩnh dựng bằng Quartz v5. Nội dung web nằm trong `content/`. Bản gốc của truyện để trong `nguon/`; thư mục này đã được gitignore và **không bao giờ** được đăng lên web.

- Web: https://tsunami1709.github.io/tom-tat-truyen (repo `tsunami1709/tom-tat-truyen`, nhánh `v5`, tự deploy bằng GitHub Actions)
- Xem thử trên máy: `npx quartz build --serve` → http://localhost:8080
- Đăng: commit, rồi `git push`. Khoảng 1–2 phút sau web cập nhật.

## Nguồn đầu vào

Người dùng có thể đưa 2 loại nguồn:
- **Bản tóm tắt người dùng tự viết** (thường là link Google Docs, đọc bằng Drive connector): **giữ nguyên lời văn** của họ. Chỉ được làm các việc sau: đổi tiêu đề sang dạng `## Chương N — Tên`, thêm callout tóm tắt nhanh ở đầu, sửa lỗi định dạng Markdown, và gắn liên kết.
- **Chữ gốc của truyện** (để trong `nguon/<slug>/`): AI tự tóm tắt bằng lời của mình, không chép nguyên văn.

## Quy trình cho mỗi đợt chương

1. Đọc nguồn. Đọc cả các trang có sẵn trong `content/<slug>/nhan-vat|thuat-ngu|dia-danh/` để dùng lại đúng tên đã có.
2. Viết file `content/<slug>/Chương 1001-1050.md`. Mỗi file 50 chương, chia theo mốc tròn (…-1000, 1001-1050, 1051-1100…). Chương đã có trên web thì bỏ qua. Mỗi chương là một mục `## Chương N — Tên chương` (ngoại truyện: `## Ngoại truyện N — Tên`, để cuối file `Chương 2401-2446.md`).
3. Tạo trang cho **nhân vật / thuật ngữ / địa danh mới** (xem mẫu bên dưới). Với trang đã có, chỉ thêm dòng vào mục `## Diễn biến`, dạng `- Ch.N: ...`.
4. Chạy `python scripts/cap-nhat.py <slug>`. Nếu 1 tên trong file chương là người/vật khác trùng tên với 1 trang (ví dụ Triệu Tử Linh ≠ Tử Linh), thêm `khong-gan-link:` (danh sách tên trang) vào frontmatter file chương đó. Script tự gắn `[[link]]` vào các file chương, tự ghi mục "Xuất hiện ở" trên từng trang, và tự cập nhật các trang index.
5. Cập nhật mục lục trong `content/<slug>/index.md` và bảng truyện ở `content/index.md`.
6. Chạy `npx quartz build` để kiểm tra không lỗi, rồi commit và push.
7. Báo lại cho người dùng: đợt này có thêm trang tra cứu nào, và chỗ nào chưa rõ nghĩa.

## Cấu trúc một truyện

```
content/<slug>/                 slug viết không dấu, ví dụ pham-nhan-tu-tien
  index.md                      giới thiệu và mục lục
  Chương 1001-1050.md           50 chương một file
  nhan-vat/<Tên>.md   thuat-ngu/<Tên>.md   dia-danh/<Tên>.md      tên file giữ nguyên dấu tiếng Việt
  */index.md                    do script tự sinh danh sách, không sửa tay phần nằm giữa %%tu-dong...%%
```

Các truyện đang có: `pham-nhan-tu-tien` (Phần 1), `pham-nhan-tu-tien-2` (Phần 2: Tiên Giới Thiên). Chương của Phần 2 đánh số lại từ 1.

`tower-of-god` (truyện tranh) khác 2 bộ trên ở các điểm sau:
- **20 chap một file** (`Chương 1-20.md`, `Chương 21-40.md`…). Nguồn là các file `tom_tat_chap_*.docx` trong thư mục Drive "Tower of god"; bỏ qua thư mục con "old - không dùng".
- Tiêu đề: `## Chương N — S1 Ep M` (chap không có tên riêng).
- Mỗi chap gồm: đoạn tóm tắt (giữ nguyên lời), callout thu gọn `> [!info]- Nhân vật xuất hiện`, callout thu gọn `> [!note]- Nội dung chi tiết (dịch từ tiếng Anh)`.
- Không đăng ảnh cắt từ truyện có trong docx.
- Nhân vật "Tin" trùng chữ "tin" thường, nên file nào không có nhân vật này thì thêm `Tin` vào `khong-gan-link`; muốn chặn ở đúng 1 chương thì ghi `"Tin @82"`.

## Liên kết: luôn dùng đường dẫn đầy đủ

Hai truyện có nhiều trang trùng tên (`Hàn Lập`, `Chương 1-50`…), nên link ngắn `[[Hàn Lập]]` sẽ trỏ sai. Luôn viết `[[<slug>/nhan-vat/Hàn Lập|Hàn Lập]]`, `[[<slug>/Chương 1-50#Chương 7 — Tên|Ch.7]]`; trong bảng thì dùng `\|` thay cho `|`. Lỡ viết link ngắn trong file chương, trang tra cứu hay trang giới thiệu của truyện thì `scripts/cap-nhat.py` tự đổi giúp. Trang trùng tên với truyện khác thì `title` thêm "(Phần 2)" để dễ phân biệt khi tìm kiếm.

## Mẫu trang tra cứu

```markdown
---
title: "Âm La Phiến"
description: "1 câu giải thích."
nhom: "Pháp bảo"          # nhóm dùng để xếp trong index
aliases:                   # các cách gọi khác; script cũng gắn link cho các tên này
  - "Tên khác"
tags:
  - thuat-ngu              # hoặc nhan-vat / dia-danh
---

> [!abstract] Pháp bảo
> 1 câu giải thích.

## Diễn biến

- Ch.875: ...

## Xuất hiện ở

%%tu-dong-bat-dau%%
%%tu-dong-ket-thuc%%
```

Các nhóm đang dùng:
- Nhân vật: theo phe phái.
- Thuật ngữ: Cảnh giới; Công pháp & bí thuật; Hỏa diễm & thần lôi; Pháp bảo; Tài liệu & linh vật; Khác.
- Địa danh: Vùng đất; Tông môn & thế lực.

## Quy tắc

- `title` và `description` **luôn đặt trong ngoặc kép**, vì dấu `:` không có ngoặc sẽ làm build lỗi.
- Không bịa đặt. Phần giải thích chỉ viết những gì truyện đã nói tới. Chỗ nào chưa rõ thì ghi *"Chưa rõ: ..."*.
- Spoiler lớn đặt trong callout thu gọn: `> [!warning]- Spoiler`.

## Tính năng giao diện tự thêm

- Chế độ **đọc trơn** (nút "Aa"): `quartz/static/doc-tron.js` + `quartz/styles/custom.scss`. Script được nạp qua thẻ `<script>` trong `message` của plugin footer (`quartz.config.yaml`). Pop-up chỉ áp dụng cho link tới `nhan-vat/`, `thuat-ngu/`, `dia-danh/`.
- **Đọc tiếp** (nhớ chỗ đang đọc): `quartz/static/doc-tiep.js` + phần "Đọc tiếp" trong `quartz/styles/custom.scss`. Lưu chương đang đọc trong `localStorage` của trình duyệt (khóa `doc-tiep:<slug truyện>`), hiện ô "Đọc tiếp" ở trang chủ và trang giới thiệu truyện, hiện thông báo khi mở lại đúng file chương. Nếu đổi tên file chương, thêm alias `<slug>/chuong-cu` vào frontmatter file mới (để link cũ tự chuyển hướng) và thêm vào bảng `RENAMED` trong `doc-tiep.js`. Nạp cùng loader với `doc-tron.js` trong `message` của plugin footer.
- **Thứ tự danh sách trang trong thư mục**: `quartz.ts` đặt `sort` cho plugin folder-page (thư mục con trước, rồi theo tiêu đề, số xếp theo thứ tự số) thay cho mặc định xếp theo ngày sửa.
