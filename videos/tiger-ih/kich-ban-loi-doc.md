# Kịch bản lời đọc: Công nghệ IH hoạt động như thế nào?

Video dài 48 giây, có cả khổ 16:9 (YouTube) và 9:16 (Shorts/Reels/TikTok).
Video có giọng đọc AI tiếng Việt (chạy ngoại tuyến, miễn phí), phụ đề, nhạc nền và hiệu ứng âm thanh.
Nếu muốn thay bằng giọng người thật, thu theo mốc thời gian bên dưới (mỗi câu khoảng 3 giây)
rồi chạy `tools/remix.sh duong-dan/giong-moi.wav`.

## Giọng đọc AI và ghi nguồn

- Giọng: Piper `vi_VN-vais1000-medium`, tải từ
  https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-vi_VN-vais1000-medium.tar.bz2
- Dữ liệu huấn luyện: VAIS-1000, giấy phép CC BY 4.0. Được dùng thương mại nhưng **bắt buộc ghi nguồn**,
  ví dụ trong mô tả video: "Giọng đọc: Piper vi_VN-vais1000 (dữ liệu VAIS-1000, CC BY 4.0)".
- **Cần pháp lý kiểm tra:** mô hình được tinh chỉnh từ giọng tiếng Anh Piper "lessac", mà dữ liệu gốc của giọng đó
  có điều khoản sử dụng riêng. Trước khi đăng video quảng bá chính thức, nên kiểm tra lại hoặc thay bằng giọng người thật.
- Tạo lại giọng: `python3 tools/gen_voice_piper.py --model <đường dẫn>/vi_VN-vais1000-medium.onnx` rồi chạy `tools/remix.sh`.

| Thời gian | Cảnh | Lời đọc |
|---|---|---|
| 0:00 – 0:06 | Nồi cơm thường | Nồi cơm thường chỉ có một mâm nhiệt nằm dưới đáy. Nhiệt truyền từ dưới lên: đáy nồi nóng, thành nồi nóng chậm hơn. |
| 0:06 – 0:12 | Bên trong nồi IH | Nồi cơm IH không dùng mâm nhiệt. Thay vào đó là một cuộn dây đồng đặt ngay dưới lòng nồi. |
| 0:12 – 0:19 | Dòng điện tạo ra từ trường | Dòng điện xoay chiều chạy qua cuộn dây, đổi chiều hàng chục nghìn lần mỗi giây. Nó tạo ra một từ trường biến thiên xuyên qua đáy nồi. |
| 0:19 – 0:26 | Dòng điện xoáy | Từ trường sinh ra dòng điện xoáy ngay trong lớp kim loại của lòng nồi. Vì vậy chính lòng nồi tự nóng lên, không phải chờ nhiệt truyền từ mâm nhiệt. |
| 0:26 – 0:33 | Nhiệt bao quanh hạt gạo | Cả lòng nồi nóng nhanh và đều, nhiệt bao quanh hạt gạo. Nước đối lưu mạnh giúp từng hạt cơm chín đều hơn. |
| 0:33 – 0:36 | Lòng nồi đất nung | Lòng nồi còn được phủ thêm một lớp đất nung. |
| 0:36 – 0:41 | Các lớp của lòng nồi | Lớp kim loại bên dưới nhận từ trường và sinh nhiệt. Lớp đất nung giữ nhiệt và tỏa nhiệt đều vào hạt gạo. |
| 0:41 – 0:48 | Nguyên lý IH + logo | Dòng điện, từ trường, dòng điện xoáy, và lòng nồi tự sinh nhiệt. Công nghệ IH: nhiệt sinh ra từ chính lòng nồi. |

## Cần bộ phận kỹ thuật kiểm tra

- "Đổi chiều hàng chục nghìn lần mỗi giây": nồi IH thường chạy ở tần số khoảng 20–60 kHz. Nên đối chiếu với thông số thực tế của sản phẩm.
- Mô hình 3D là hình minh họa chung, không phải một mẫu nồi cụ thể của TIGER.
- Cảnh đất nung minh họa lòng nồi gồm lớp kim loại (nhận từ trường, sinh nhiệt) và lớp đất nung phủ bên trong (giữ và tỏa nhiệt). Nếu sản phẩm là nồi đất nung nguyên khối, cần sửa lại cấu trúc các lớp cho đúng: đất nung không nhiễm từ nên vẫn cần một lớp kim loại hoặc lớp phủ sinh nhiệt.

## Tệp

- `out/tiger-ih-16x9.mp4`, `out/tiger-ih-9x16.mp4`: video 1080p (H.264 + AAC)
- `out/tiger-ih.vi.srt`: phụ đề tiếng Việt, tải lên YouTube được
- `index.html`: mã nguồn cảnh 3D (Three.js), dùng engine `explainer-video`
