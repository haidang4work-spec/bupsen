# Bình giữ nhiệt chân không TIGER MTA-J — video giải thích cơ chế

Thời lượng: 1:18. Hai bản: 9:16 (dọc) và 16:9 (ngang).

## Nguồn nội dung
- Thông số do TIGER cung cấp: thép không gỉ sáng bóng; giữ nóng 86°C sau 1 giờ, 68°C sau 6 giờ; giữ lạnh 8°C sau 6 giờ; công nghệ Super Clean Plus (bề mặt trong đánh bóng siêu mịn, chống bám bẩn, chống hoen gỉ).
- Phần nguyên lý (dẫn nhiệt, đối lưu, bức xạ, vai trò của chân không và bề mặt sáng bóng) là kiến thức vật lý chung.
- Mô hình 3D dựng theo ảnh sản phẩm MTA-J (thân trắng, nắp bật một chạm có quai xách, nút chặn màu nâu nhạt), nhưng vẫn là minh họa, không phải bản vẽ kỹ thuật. Lớp chân không được vẽ dày hơn thực tế để dễ nhìn. Cấu tạo bên trong nắp được giản lược.
- Cảnh kết dùng ảnh sản phẩm `assets/mta-j.jpg` do TIGER cung cấp.
- Trên màn hình có ghi chú "Theo thông số của nhà sản xuất". Nếu có điều kiện đo (nhiệt độ nước ban đầu, nhiệt độ phòng), nên bổ sung.
- **Cần bộ phận sản phẩm của TIGER duyệt lại nội dung trước khi phát hành.**

## Giọng đọc
Piper `vi_VN-vais1000-medium` (offline, miễn phí). Ghi nguồn khi phát hành: *Giọng đọc: Piper vi_VN-vais1000 (dữ liệu VAIS-1000, CC BY 4.0)*. Giọng này được tinh chỉnh từ giọng en_US lessac, nên nhờ bộ phận pháp lý kiểm tra trước khi dùng thương mại.
Tên riêng được đọc theo phiên âm (trường `say` trong `script.json`): Tiger → "Tai gơ", MTA-J → "em tê a gi", Super Clean Plus → "Xu pơ Clin Plớt".

## Kịch bản lời đọc

### Vì sao nước vẫn nóng?
- `0:01.0` Rót nước nóng vào bình giữ nhiệt Tiger MTA-J. Sáu tiếng sau, nước vẫn còn khoảng sáu mươi tám độ.
- `0:07.0` Bí mật nằm ở một lớp mà bạn không nhìn thấy: lớp chân không.

### Nhiệt thoát ra theo ba đường
- `0:11.4` Nhiệt luôn tìm cách thoát ra ngoài theo ba con đường.
- `0:14.5` Dẫn nhiệt: nhiệt truyền trực tiếp qua thành cốc.
- `0:17.2` Đối lưu: không khí nóng bốc lên và mang nhiệt đi.
- `0:20.4` Bức xạ: nhiệt phát ra dưới dạng tia hồng ngoại.

### Bên trong bình MTA-J
- `0:24.1` Bình MTA-J có hai lớp thành bằng thép không gỉ.
- `0:27.5` Không khí giữa hai lớp được rút ra, tạo thành lớp chân không.

### Chân không chặn dẫn nhiệt và đối lưu
- `0:31.8` Dẫn nhiệt và đối lưu đều cần các phân tử để truyền nhiệt.
- `0:35.4` Trong lớp chân không gần như không còn phân tử nào, nên nhiệt không có đường để đi qua.

### Bề mặt sáng bóng hạn chế bức xạ
- `0:40.8` Còn bức xạ thì sao?
- `0:42.7` Bề mặt thép không gỉ sáng bóng phản xạ phần lớn tia nhiệt trở lại bên trong.

### Nắp đậy kín
- `0:48.0` Miệng bình là nơi nhiệt dễ thoát ra nhất, vì vậy hãy luôn đậy kín nắp.

### Hiệu quả giữ nhiệt
- `0:52.9` Với nước nóng, bình còn khoảng tám mươi sáu độ sau một giờ, và sáu mươi tám độ sau sáu giờ.
- `0:59.0` Với nước lạnh, bình vẫn giữ khoảng tám độ sau sáu giờ.

### Super Clean Plus
- `1:03.5` Bên trong bình là công nghệ Super Clean Plus.
- `1:07.2` Bề mặt được đánh bóng siêu mịn, giúp chống bám bẩn và chống hoen gỉ.

### TIGER MTA-J
- `1:12.2` Bình giữ nhiệt chân không Tiger MTA-J.

## Dựng lại
```bash
python3 tools/build_timeline.py --model path/to/vi_VN-vais1000-medium.onnx --speed 0.92
tools/remix.sh
```
