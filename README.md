# 🌿 Ôn tập Hệ sinh thái – Trắc nghiệm

Ứng dụng web ôn thi trắc nghiệm (Next.js 14 App Router + TypeScript + Tailwind CSS).

## Tính năng
- **Màn hình bắt đầu**: nhập tên, chọn chế độ *Ôn luyện có giải thích ngay* hoặc *Thi thử tính giờ*, chỉnh thời gian, bật/tắt xáo trộn câu hỏi & đáp án, xem lịch sử, tiếp tục bài làm dở.
- **Làm bài**: đồng hồ đếm ngược (tự nộp khi hết giờ), thanh tiến độ, bảng điều hướng câu (đã làm / chưa làm / gắn cờ), phím tắt `A–D`/`1–4`, `←`/`→`, `F`, `Enter`.
- **Kết quả**: điểm thang 10, số câu đúng/sai/bỏ trống, thời gian; xem lại có giải thích, lọc *Tất cả / Câu sai / Câu đúng / Gắn cờ*; làm lại (xáo trộn mới) hoặc chỉ ôn lại câu sai.
- **Quản lý câu hỏi**: thêm/sửa/xóa, tìm kiếm, nhập nhanh từ văn bản hoặc JSON (dán hoặc chọn tệp), xuất JSON, khôi phục bộ mẫu. Lưu bằng `localStorage`.
- Giao diện sáng/tối, responsive cho điện thoại và máy tính.

## Chạy local
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # kiểm tra build production
```

## Deploy lên Vercel
1. Đẩy thư mục này lên một repo GitHub.
2. Vào https://vercel.com/new → Import repo → Framework: **Next.js** (tự nhận) → Deploy.
   Hoặc dùng CLI: `npx vercel --prod`.

## Định dạng nhập nhanh
**Văn bản**
```
Câu 1: Nội dung câu hỏi
A. Đáp án A
B. Đáp án B
C. Đáp án C
D. Đáp án D
Đáp án: B
Giải thích: ...
```
(Có thể đặt `*` trước đáp án đúng thay cho dòng `Đáp án:`.)

**JSON**
```json
[
  { "question": "...", "options": ["...", "...", "...", "..."], "answer": "B", "explanation": "..." }
]
```

## Cấu trúc
```
app/          layout, trang chính, CSS
components/   StartScreen, QuizScreen, ResultScreen, QuestionManager, Modal, ThemeToggle
lib/          types, bộ 20 câu mẫu, localStorage, xáo trộn, chấm điểm, parser nhập liệu
```
