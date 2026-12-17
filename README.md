# Búp Sen – Quản lý cúng dường & từ thiện

Web app cho nhóm Búp Sen (Thiền Đường Liễu Quán 2): quản lý cúng dường hằng tháng, Quỹ Búp Sen, các đợt từ thiện, sao kê và mã QR chuyển khoản. Giao diện tối ưu cho điện thoại.

## Tính năng
- **Ghi nhận nhanh**: gõ tên (không dấu) → chọn → bấm “Đủ nợ / 1 / 3 / 6 / 12 tháng” → Lưu. Có nút Hoàn tác.
- **Tự chia tiền vào tháng**: đóng 600.000 với mức 50.000 → tự phủ 12 tháng. Không cần gạch “/”.
- **Bảng tháng** như Excel, tô màu: xanh lá = đã đóng, xanh dương = đóng trước, đỏ = còn thiếu. Tự tính dòng Tổng.
- **Nhắc nợ**: danh sách người thiếu, nút copy tin nhắn Zalo kèm số tài khoản và link QR riêng (điền sẵn số tiền và nội dung).
- **Sổ quỹ / Sao kê**: mọi khoản thu chi, số dư sau từng giao dịch, lọc theo ngày, tài khoản và loại. Xuất Excel, in PDF.
- **Đợt từ thiện**: ngân sách, tiền lấy từ quỹ, đóng góp riêng, khoản chi (số lượng × đơn giá, danh mục, ảnh hoá đơn chụp từ điện thoại), quyết toán và trả phần dư về quỹ, link báo cáo công khai.
- **Tài khoản ngân hàng người giữ quỹ**: nhiều tài khoản, mã VietQR, lịch sử bàn giao.
- **Tổng kết năm**, **nhập/xuất Excel**, **lịch sử thay đổi**.
- Hai mật khẩu: **quản lý** (sửa được) và **chỉ xem** (cho cả nhóm).

## Triển khai lên Vercel (khoảng 10 phút)
1. Vào https://vercel.com → **Add New → Project** → chọn repo `bupsen` → **Deploy**. Lần đầu có thể báo lỗi vì chưa có database; cứ tiếp tục bước 2.
2. Trong project: **Storage → Create Database → Neon (Postgres)** → Connect vào project. Vercel tự thêm `DATABASE_URL` và `DATABASE_URL_UNPOOLED`.
3. **Settings → Environment Variables**, thêm:
   - `ADMIN_PASSWORD`: mật khẩu quản lý
   - `VIEWER_PASSWORD`: mật khẩu chỉ xem (tuỳ chọn)
   - `AUTH_SECRET`: chuỗi ngẫu nhiên dài (ít nhất 32 ký tự)
4. **Deployments → Redeploy**. Lúc build, bảng dữ liệu được tạo tự động (`prisma migrate deploy`).
5. Mở web, đăng nhập bằng mật khẩu quản lý, bấm **“Nạp dữ liệu từ bảng Excel 2026”**. Sau đó vào **Cài đặt** thêm tài khoản ngân hàng.

Trên điện thoại: mở web bằng Safari/Chrome → **Thêm vào Màn hình chính** để dùng như một app.

## Quy trình duyệt
Mỗi lần push code lên một nhánh, Vercel tự tạo một **link Preview** để xem thử. Chỉ khi merge vào nhánh chính thì bản chính mới thay đổi.

## Chạy trên máy (cho lập trình viên)
```bash
cp .env.example .env   # sửa DATABASE_URL trỏ tới Postgres
npm install
npx prisma migrate dev
npm run dev
```
