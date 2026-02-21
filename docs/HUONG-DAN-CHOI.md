# 🎮 POLYMER WARS — Hướng Dẫn Chơi Game

> **Cuộc Chiến Nhựa Hậu Tận Thế** — Game chiến thuật thời gian thực (RTS) multiplayer trên trình duyệt web.

---

## 📖 Mục Lục

1. [Giới Thiệu](#1-giới-thiệu)
2. [Bắt Đầu Chơi](#2-bắt-đầu-chơi)
3. [Tài Nguyên](#3-tài-nguyên)
4. [Công Trình](#4-công-trình)
5. [Đơn Vị Quân Đội](#5-đơn-vị-quân-đội)
6. [Phe Phái (Factions)](#6-phe-phái-factions)
7. [Bản Đồ & Sương Mù Chiến Tranh](#7-bản-đồ--sương-mù-chiến-tranh)
8. [Hệ Thống Chiến Đấu](#8-hệ-thống-chiến-đấu)
9. [Ngoại Giao](#9-ngoại-giao)
10. [Hệ Thống Đặc Biệt](#10-hệ-thống-đặc-biệt)
11. [Chế Độ Chơi](#11-chế-độ-chơi)
12. [Điều Khiển & Phím Tắt](#12-điều-khiển--phím-tắt)
13. [Chiến Thuật Cơ Bản](#13-chiến-thuật-cơ-bản)
14. [Mẹo Cho Người Mới](#14-mẹo-cho-người-mới)

---

## 1. Giới Thiệu

**Polymer Wars** là game chiến thuật thời gian thực (RTS) đa người chơi, lấy bối cảnh thế giới hậu tận thế bị nhấn chìm trong rác thải nhựa. Trong thế giới này, **nhựa là tài nguyên chiến lược duy nhất**. Tám phe phái sinh tồn tranh giành các bãi rác khổng lồ để thu thập, chế biến và vũ khí hóa nhựa — xây dựng đế chế từ đống tàn tích của nền văn minh.

### Thông tin cơ bản

| Thông tin | Chi tiết |
|---|---|
| **Thể loại** | Chiến thuật thời gian thực (RTS) |
| **Số người chơi** | 2–8 người/trận |
| **Nền tảng** | Trình duyệt web (PC ưu tiên) |
| **Phong cách đồ họa** | Pixel art hậu tận thế |

---

## 2. Bắt Đầu Chơi

### 2.1 Đăng nhập & Tạo tài khoản

1. Mở game trên trình duyệt web
2. Tạo tài khoản hoặc đăng nhập
3. Chọn chế độ chơi từ menu chính

### 2.2 Chọn phe phái

Trước khi vào trận, bạn sẽ chọn 1 trong 8 phe phái. Mỗi phe có điểm mạnh, điểm yếu và phong cách chơi riêng (xem mục [Phe Phái](#6-phe-phái-factions)).

> 💡 **Gợi ý cho người mới**: Chọn phe **The Survivors** (Những Người Sống Sót) hoặc **The Recyclers** (Những Nhà Tái Chế) — dễ chơi và cân bằng.

### 2.3 Vào trận

- Sau khi chọn phe, bạn sẽ được đặt vào **phòng chờ (lobby)** với các người chơi khác
- Khi đủ người, trận đấu bắt đầu
- Bạn sẽ bắt đầu với **1 Tổng Hành Dinh (HQ)** và một lượng tài nguyên ban đầu:
  - 🟡 **300 Nhựa** (Plastic)
  - ⚡ **100 Điện** (Electric)

### 2.4 Camera mở đầu

Khi trận bắt đầu, camera sẽ bay từ trung tâm bản đồ đến HQ của bạn (kéo dài 3 giây). Sau đó bạn có toàn quyền điều khiển.

---

## 3. Tài Nguyên

Game có **2 loại tài nguyên** chính:

### 3.1 Nhựa (Plastic) 🟡

| Thuộc tính | Chi tiết |
|---|---|
| **Công dụng** | Xây dựng, nâng cấp, huấn luyện đơn vị cơ bản |
| **Nguồn thu** | Bãi rác, xác đơn vị, công trình bị phá hủy |
| **Bắt đầu với** | 300 |

### 3.2 Điện (Electric) ⚡

| Thuộc tính | Chi tiết |
|---|---|
| **Công dụng** | Huấn luyện đơn vị nâng cao, vũ khí đặc biệt |
| **Nguồn thu** | Tinh chế từ Nhựa (tỉ lệ 2 Nhựa → 1 Điện) tại HQ Cấp 2+ |
| **Bắt đầu với** | 100 |

### 3.3 Cách thu thập tài nguyên

```
Bãi rác trên bản đồ
        ↓
  [Scavenger thu thập rác]
        ↓
  [Mang về Nhà Xay Sinh Tố (Resource Processor)]
        ↓
  Chuyển thành Nhựa (1 Nhựa / 5 giây, có thể nâng cấp)
        ↓
  [Tại HQ Cấp 2+] Tinh chế thành Điện (2 Nhựa → 1 Điện)
```

### 3.4 Nguồn tài nguyên khác

- **Bãi rác trung tâm**: Ở giữa bản đồ, nhiều tài nguyên nhất nhưng bị tranh chấp gay gắt
- **Xác đơn vị**: Khi quân địch bị tiêu diệt → nhặt được ít tài nguyên
- **Công trình bị phá hủy**: Cho lượng tài nguyên trung bình
- **Sự kiện "Tàu Rác"**: Thỉnh thoảng tàu chở rác đổ một đống tài nguyên khổng lồ ở trung tâm

---

## 4. Công Trình

### 4.1 Tổng Hành Dinh (HQ) 🏛️

> ⚠️ **QUAN TRỌNG**: Nếu HQ bị phá hủy, bạn **THUA** ngay lập tức!

| Cấp | HP | Chi phí nâng cấp | Mở khóa |
|---|---|---|---|
| **Cấp 1** | 1,000 | — | Đơn vị cơ bản |
| **Cấp 2** | 1,500 | 500 Nhựa | Tinh chế Điện, đơn vị mạnh hơn |
| **Cấp 3** | 2,000 | 1,000 Nhựa + 200 Điện | **Siêu vũ khí**, đơn vị tối thượng |

### 4.2 Nhà Xay Sinh Tố (Resource Processor) ⚙️

| Thuộc tính | Giá trị |
|---|---|
| **HP** | 300 |
| **Chi phí** | 150 Nhựa |
| **Tốc độ sản xuất** | 1 Nhựa / 5 giây (có thể nâng cấp) |
| **Nâng cấp** | Tăng tốc (+50%, +100%), Ổn định (giảm nguy cơ nổ) |

> ⚠️ **Cảnh báo**: Nhà xay quá tải có thể **NỔ**, gây sát thương vùng rộng! Hãy nâng cấp Ổn Định.

> 🔴 **Lưu ý**: Nhà Xay có thể bị **địch chiếm** nếu họ kiểm soát khu vực xung quanh!

### 4.3 Trại Lính (Barracks) 🎖️

| Thuộc tính | Giá trị |
|---|---|
| **HP** | 400 |
| **Chi phí** | 200 Nhựa + 50 Điện |
| **Huấn luyện** | Grunt, Sharpshooter, Suicide Bomber |
| **Nâng cấp** | Giáp Polymer, Đạn Xuyên Giáp, Tốc Độ Di Chuyển |

### 4.4 Nhà Máy Xe (Vehicle Factory) 🏭

| Thuộc tính | Giá trị |
|---|---|
| **HP** | 500 |
| **Chi phí** | 300 Nhựa + 100 Điện |
| **Sản xuất** | Plastic Bulldozer, Hot Plastic Sprayer, Recycler Drone |

### 4.5 Tháp Canh (Tower Turret) 🗼

| Thuộc tính | Giá trị |
|---|---|
| **HP** | 250 |
| **Chi phí** | 100 Nhựa + 30 Điện |
| **Sát thương** | 12 DPS |
| **Tầm bắn** | 10 ô (xa) |
| **Tầm nhìn** | Rộng |
| **Điểm yếu** | Xe cộ phá hủy dễ dàng |

### 4.6 Lô Cốt Ngầm (Bunker Turret) 🕳️

| Thuộc tính | Giá trị |
|---|---|
| **HP** | 200 |
| **Chi phí** | 120 Nhựa + 40 Điện |
| **Sát thương** | 18 DPS |
| **Tầm bắn** | 6 ô |
| **Đặc biệt** | **Tàng hình** cho đến khi bắn! |
| **Bonus ban đêm** | +30% sát thương |
| **Đặc biệt** | Kết nối bằng **đường hầm ngầm** để chuyển quân |

---

## 5. Đơn Vị Quân Đội

### 5.1 Công nhân

| Đơn vị | Chi phí | HP | Tốc độ | Vai trò |
|---|---|---|---|---|
| **Scavenger** (Thợ nhặt rác) | 30🟡 | 50 | 3 | Thu thập rác, xây công trình |

### 5.2 Lính bộ binh

| Đơn vị | Chi phí | HP | Sát thương | Tốc độ | Tầm | Ghi chú |
|---|---|---|---|---|---|---|
| **Grunt** (Lính) | 50🟡 | 100 | 10 DPS | 3 | Cận chiến | Rẻ, đông quân áp đảo |
| **Sharpshooter** (Xạ thủ) | 80🟡 + 20⚡ | 60 | 15 DPS | 2 | 8 ô | Bắn xa, yếu ớt |
| **Suicide Bomber** (Lính cảm tử) | 30🟡 + 30⚡ | 40 | 80 (nổ) | 4 | Vùng rộng | Sát thương bùng nổ một lần |

### 5.3 Xe cộ

| Đơn vị | Chi phí | HP | Sát thương | Tốc độ | Tầm | Ghi chú |
|---|---|---|---|---|---|---|
| **Plastic Bulldozer** (Xe ủi) | 200🟡 + 100⚡ | 400 | 25 DPS | 1.5 | Cận chiến | Xe tăng, phá công trình giỏi |
| **Hot Plastic Sprayer** (Xe phun nhựa) | 150🟡 + 150⚡ | 200 | 15 DPS AOE | 2 | 4 ô | Kiểm soát khu vực |
| **Recycler Drone** (Drone tái chế) | 100🟡 + 50⚡ | 80 | 0 | 5 | — | Bay, thu thập nhanh |

### 5.4 Giới hạn quân

- Mỗi người chơi tối đa **50 đơn vị**
- Tổng cộng tối đa **400 đơn vị** mỗi trận (8 người x 50)

### 5.5 Hệ Thống Cấp Bậc (Veterancy)

Đơn vị sống sót qua chiến đấu sẽ được thăng cấp:

| Cấp bậc | Yêu cầu | Biểu tượng | Bonus |
|---|---|---|---|
| **Tân binh** | 0 tiêu diệt | Không có | Chỉ số gốc |
| **Cựu binh** ⭐ | 3 tiêu diệt | 1 sao đồng | +10% sát thương, +5% tốc độ |
| **Tinh nhuệ** ⭐⭐ | 7 tiêu diệt | 2 sao bạc | +20% sát thương, +10% tốc độ |
| **Huyền thoại** ⭐⭐⭐ | 12 tiêu diệt | 3 sao vàng + hào quang | +35% sát thương, +15% tốc độ, hồi máu 0.5 HP/giây |

> 💀 Khi đơn vị chết, cấp bậc **mất hết**. Đơn vị mới bắt đầu lại từ Tân binh.

---

## 6. Phe Phái (Factions)

Có **8 phe phái** với phong cách chơi, bonus và chỉ huy khác nhau:

### 🔵 The Recyclers — Những Nhà Tái Chế
- **Khẩu hiệu**: "Không lãng phí, không thiếu thốn"
- **Phong cách**: Kinh tế. Công trình rẻ hơn 20%, sản xuất nhanh hơn 20%
- **Chỉ huy**: Ada Reclaim — Nhà Giả Kim Rác Thải
- **Độ khó**: ⭐ Dễ
- **Phù hợp**: Người chơi thích phát triển kinh tế, lấy số lượng áp đảo

### 🟣 The Molders — Những Nhà Đúc Khuôn
- **Khẩu hiệu**: "Định hình tương lai"
- **Phong cách**: Công nghệ. Đơn vị mạnh +10% sát thương nhưng đắt hơn 15%
- **Chỉ huy**: Viktor Mold — Nhà Điêu Khắc Chiến Tranh
- **Độ khó**: ⭐⭐⭐ Khó
- **Phù hợp**: Người chơi thích đơn vị tinh nhuệ chất lượng cao

### 🔴 The Scrappers — Những Kẻ Nhặt Xác
- **Khẩu hiệu**: "Lấy những gì thuộc về mình"
- **Phong cách**: Tấn công. +15% sát thương, +10% tốc độ, nhưng kinh tế chậm -10%
- **Chỉ huy**: Rex Ironjaw — Lãnh Chúa Chiến Tranh
- **Độ khó**: ⭐⭐ Trung bình
- **Phù hợp**: Người chơi thích rush sớm, "snowball" qua chiến đấu

### 🟢 The Chemists — Những Nhà Hóa Học
- **Khẩu hiệu**: "Độc tính là Sức mạnh"
- **Phong cách**: Ô nhiễm. **Miễn nhiễm ô nhiễm** hoàn toàn, tầm nhìn +15%
- **Chỉ huy**: Dr. Nyx Venom — Nhà Tiên Tri Độc Hại
- **Độ khó**: ⭐⭐⭐ Khó
- **Phù hợp**: Người chơi thích kiểm soát bản đồ và chơi trung-hậu kỳ

### 🔵 The Drifters — Những Kẻ Lang Thang
- **Khẩu hiệu**: "Hoang mạc là nhà"
- **Phong cách**: Cơ động. Tất cả đơn vị nhanh hơn 20%, tầm nhìn +20%
- **Chỉ huy**: Zara Windwalker — Con Đường Vô Tận
- **Độ khó**: ⭐⭐ Trung bình
- **Phù hợp**: Người chơi thích hit-and-run, trinh sát và kiểm soát bản đồ

### 💗 The Cult of Polymer — Giáo Phái Polymer
- **Khẩu hiệu**: "Qua hy sinh, siêu việt"
- **Phong cách**: Hy sinh. Đơn vị rẻ hơn 20%, sát thương +20%, nhưng HP -15%
- **Chỉ huy**: Prophet Ignix — Tiếng Nói Bùng Cháy
- **Độ khó**: ⭐⭐⭐ Khó
- **Phù hợp**: Người chơi thích chơi liều, "all-in", lính cảm tử

### 🟡 The Engineers — Những Kỹ Sư
- **Khẩu hiệu**: "Xây. Phòng thủ. Bền bỉ."
- **Phong cách**: Phòng thủ. HP +20% toàn bộ, công trình rẻ hơn 10%, nhưng đơn vị chậm -10%
- **Chỉ huy**: Chief Bolts — Kiến Trúc Sư
- **Độ khó**: ⭐ Dễ
- **Phù hợp**: Người chơi thích "turtle", xây tháp phòng thủ

### ⚪ The Survivors — Những Người Sống Sót
- **Khẩu hiệu**: "Thích nghi. Vượt qua. Sinh tồn."
- **Phong cách**: Cân bằng. Tất cả chỉ số +5%
- **Chỉ huy**: Captain Kira — Tấm Khiên của Nhân Dân
- **Độ khó**: ⭐ Dễ
- **Phù hợp**: **Người mới chơi**, linh hoạt mọi chiến thuật

---

## 7. Bản Đồ & Sương Mù Chiến Tranh

### 7.1 Cấu trúc bản đồ

- **Hình dạng**: Tròn / Bát giác
- **Kích thước**: 200×200 ô
- **HQ**: 8 vị trí cách đều nhau xung quanh rìa bản đồ
- **Trung tâm**: Bãi rác lớn tranh chấp (nhiều tài nguyên nhất)

### 7.2 Địa hình

| Loại địa hình | Hiệu ứng |
|---|---|
| **Đường nhựa** | Di chuyển nhanh |
| **Hoang mạc** | Di chuyển bình thường |
| **Đống đổ nát** | Di chuyển chậm |
| **Ao độc** | ☠️ Không thể đi qua |

### 7.3 Sương Mù Chiến Tranh (Fog of War)

- Bạn chỉ thấy khu vực xung quanh **đơn vị và công trình** của mình
- Phần còn lại của bản đồ bị che sương mù
- **Lô cốt ngầm** của địch hoàn toàn vô hình trong sương mù
- **Ban đêm**: Tầm nhìn giảm 30%

### 7.4 Vết Sẹo Chiến Trường (Map Scars)

Chiến đấu để lại dấu vết vĩnh viễn trên bản đồ:

| Nguyên nhân | Biểu hiện |
|---|---|
| Công trình bị phá | Đống đổ nát + tàn lửa |
| Siêu vũ khí | Hố bom + viền phát sáng |
| Trận chiến lớn (5+ cái chết) | Mảnh vụn đơn vị rải rác |
| Sau mưa axit | Vết ăn mòn xanh lá |

---

## 8. Hệ Thống Chiến Đấu

### 8.1 Cơ chế chiến đấu

- **Server quyết định tất cả**: Vị trí, sát thương, tài nguyên — tất cả do server tính toán
- Chọn đơn vị → Click phải vào mục tiêu → Đơn vị tự động tấn công
- Đơn vị sử dụng **tìm đường A*** để di chuyển thông minh

### 8.2 Số sát thương nổi (Floating Combat Numbers)

Khi gây sát thương, con số sẽ bay lên từ mục tiêu:
- **Trắng**: Sát thương bình thường
- **Đỏ**: Sát thương lớn (>50)
- **Xanh lá**: Hồi máu/sửa chữa

### 8.3 Bảng tin tiêu diệt (Kill Feed)

Góc trên bên phải hiển thị các lần tiêu diệt gần đây:
- Định dạng: "[Người chơi A] 🔫 [Đơn vị] của [Người chơi B]"
- Hiển thị 6 lần tiêu diệt gần nhất
- Tiêu diệt bằng siêu vũ khí có hiệu ứng đặc biệt

### 8.4 Hiệu ứng camera chiến đấu

| Sự kiện | Hiệu ứng camera |
|---|---|
| Siêu vũ khí phóng | Zoom nhanh đến điểm va chạm + lóe sáng |
| HQ bị phá hủy | Slow-motion + rung màn hình |
| Tàu rác đến | Camera bay đến trung tâm |
| Người chơi bị loại | Lóe sáng + thông báo "[Tên] đã bị loại!" |

---

## 9. Ngoại Giao

Trong trận, bạn có thể **liên minh tạm thời** với người chơi khác!

| Hành động | Hiệu ứng |
|---|---|
| **Liên minh tạm thời** | Chia sẻ tầm nhìn, không thể tấn công đồng minh (tối đa 60 giây) |
| **Phản bội** | Hủy liên minh ngay lập tức, chờ 30 giây mới được liên minh lại |
| **Tín hiệu cầu cứu** | Phát vị trí của bạn cho tất cả người chơi, xin giúp đỡ |

> 💡 **Mẹo**: Liên minh rất mạnh trong chế độ FFA — nhưng hãy cẩn thận bị phản bội!

---

## 10. Hệ Thống Đặc Biệt

### 10.1 Chu Kỳ Ngày/Đêm 🌅🌙

Bản đồ thay đổi giữa ngày và đêm theo chu kỳ 4 phút:

| Giai đoạn | Thời gian | Hiệu ứng |
|---|---|---|
| **Bình minh** 🌅 | 15 giây | Ánh sáng cam ấm áp |
| **Ban ngày** ☀️ | 105 giây | Sáng rõ, tầm nhìn tối đa |
| **Hoàng hôn** 🌇 | 15 giây | Ánh tím/đỏ |
| **Ban đêm** 🌙 | 105 giây | Tối xanh, ao độc phát sáng neon |

**Hiệu ứng ban đêm:**
- Tầm nhìn giảm **30%**
- Tốc độ đơn vị giảm **15%**
- Lô cốt ngầm gây thêm **+30% sát thương**
- Ao độc phát sáng xanh neon (rất đẹp nhưng nguy hiểm!)

### 10.2 Hệ Thống Ô Nhiễm ☠️

Sản xuất nhiều → ô nhiễm tăng → hậu quả nặng hơn:

| Mức ô nhiễm | Hiệu ứng |
|---|---|
| **Thấp** | Không ảnh hưởng |
| **Trung bình** (500+) | -10% tốc độ đơn vị trong khu vực căn cứ |
| **Cao** (1000+) | -20% tốc độ, giảm hồi máu, **xuất hiện Quái Vật Đột Biến** gần căn cứ |
| **Nguy kịch** (1500+) | Quái vật tấn công chính căn cứ của bạn! |

> 🟢 Phe **The Chemists** miễn nhiễm ô nhiễm hoàn toàn!

### 10.3 Sự Kiện Ngẫu Nhiên ⚡

Mỗi 90–180 giây, một sự kiện ngẫu nhiên xảy ra:

| Sự kiện | Hiệu ứng |
|---|---|
| **🌧️ Mưa Axit** | Gây sát thương lên tất cả Tháp Canh trên bản đồ |
| **🌍 Động Đất** | Phát hiện tất cả Lô Cốt Ngầm trong 10 giây |
| **🚢 Tàu Rác** | Thả đống tài nguyên khổng lồ ở trung tâm bản đồ |
| **🌪️ Bão Độc** | Khu vực ngẫu nhiên trở nên không thể đi qua trong 30 giây |

### 10.4 Siêu Vũ Khí 💣 (Yêu cầu HQ Cấp 3)

| Vũ khí | Chi phí | Hiệu ứng | Hồi chiêu |
|---|---|---|---|
| **💥 Bom Nhựa Nóng Chảy** | 500⚡ | Sát thương vùng rộng cực lớn (300 sát thương, bán kính 5 ô) | 120 giây |
| **⚡ EMP Polymer** | 400⚡ | Vô hiệu hóa công trình địch trong bán kính 8 ô, 15 giây | 90 giây |
| **❄️ Đóng Băng Tài Nguyên** | 300⚡ | Dừng sản xuất tài nguyên của 1 đối thủ trong 20 giây | 60 giây |

> 💡 **Mẹo**: Dùng Bom Nhựa để phá hủy cụm công trình địch; EMP để vô hiệu hóa phòng thủ trước khi tấn công; Đóng Băng khi địch đang cố nâng cấp.

### 10.5 Hệ Thống Đường Hầm 🕳️

- Lô cốt ngầm có thể kết nối với nhau bằng **đường hầm ngầm**
- Đơn vị có thể di chuyển giữa các lô cốt qua hầm (mất 2 giây)
- Rất hữu ích để chuyển quân nhanh qua bản đồ!

### 10.6 Hiệu Ứng Môi Trường 🌫️

Thế giới hậu tận thế luôn sống động:

| Hiệu ứng | Mô tả |
|---|---|
| **Mảnh nhựa trôi** | Các mảnh nhựa nhỏ bay trong gió |
| **Khói độc** | Hơi xanh/vàng bốc lên từ ao độc |
| **Lửa âm ỉ** | Tàn lửa cam nhấp nháy gần công trình bị phá |
| **Lốc bụi** | Xoáy bụi nhỏ di chuyển ngẫu nhiên trên hoang mạc |

---

## 11. Chế Độ Chơi

### 11.1 Free For All (Tất cả chống tất cả) 👤

- **Số người**: 8
- **Luật**: HQ cuối cùng còn đứng thắng
- **Mẹo**: Đừng để bị tập trung tấn công, hãy liên minh tạm thời

### 11.2 4v4 (Đội 4 người) 👥👥

- **Số người**: 4 vs 4
- **Luật**: Phá hủy tất cả HQ của đội đối phương
- **Mẹo**: Phối hợp đồng đội, chia sẻ tầm nhìn, tấn công cùng lúc

### 11.3 2v2v2v2 (Bốn đội hai người) 👥👥👥👥

- **Số người**: 4 đội × 2 người
- **Luật**: Đội cuối cùng còn HQ thắng
- **Mẹo**: Nhắm vào đội yếu nhất trước, liên minh tạm với đội khác

### 11.4 King of the Hill (Vua Đồi) 👑

- **Số người**: 8
- **Luật**: Chiếm giữ điểm trung tâm tổng cộng **300 giây** để thắng
- **Mẹo**: Kiểm soát trung tâm là chìa khóa, nhưng cũng cần phòng thủ HQ

---

## 12. Điều Khiển & Phím Tắt

### 12.1 Chuột

| Hành động | Thao tác |
|---|---|
| **Chọn đơn vị** | Click trái vào đơn vị |
| **Chọn nhiều đơn vị** | Kéo chuột trái tạo ô chọn |
| **Di chuyển** | Click phải vào vị trí trống |
| **Tấn công** | Click phải vào đơn vị/công trình địch |
| **Thu phóng camera** | Lăn chuột giữa |
| **Kéo camera** | Nhấn giữ chuột giữa + kéo |

### 12.2 Phím tắt Ping (Ping chiến thuật)

| Phím | Loại ping | Mô tả |
|---|---|---|
| **Alt + Click** | ⚠️ Cảnh báo | Vòng tròn đỏ nhấp nháy + "!" |
| **Alt + A + Click** | ⚔️ Tấn công đây | Tâm ngắm đỏ |
| **Alt + D + Click** | 🛡️ Phòng thủ đây | Khiên xanh dương |
| **Alt + H** | 🆘 Cứu tôi | SOS vàng (8 giây) |
| **Alt + G + Click** | ➡️ Tôi đang đến | Mũi tên xanh lá |

- Ping chỉ hiển thị cho **đồng minh** (hoặc tất cả nếu không có liên minh)
- Tối đa **3 ping** cùng lúc mỗi người chơi
- Thời gian hồi ping: **2 giây**

---

## 13. Chiến Thuật Cơ Bản

### 🐢 Chiến thuật Rùa (Turtle)

> "Xây tường thật dày, ngồi trong đó phát triển"

1. Xây 2-3 Nhà Xay Sinh Tố ngay đầu game
2. Bao quanh bằng Tháp Canh + Lô Cốt Ngầm
3. Nâng cấp HQ lên Cấp 3
4. Dùng siêu vũ khí kết liễu từ xa

**Điểm mạnh**: Phòng thủ vững chắc
**Điểm yếu**: Thiếu tài nguyên nếu không mở rộng, dễ bị bao vây

### ⚡ Chiến thuật Rush (Tấn công sớm)

> "Tấn công trước khi địch kịp phòng thủ"

1. Xây Trại Lính ngay đầu game
2. Huấn luyện Grunt hàng loạt
3. Tấn công Nhà Xay hoặc HQ địch trong 2-3 phút đầu
4. Nếu thành công → snowball, nếu thất bại → chuyển sang phòng thủ

**Điểm mạnh**: Kết thúc nhanh, địch không kịp phản ứng
**Điểm yếu**: Yếu nếu rush thất bại

### 🚗 Chiến thuật Cơ Giới (Mechanized)

> "Xe tăng giải quyết mọi vấn đề"

1. Phát triển kinh tế vững chắc
2. Xây Nhà Máy Xe khi đủ tài nguyên
3. Sản xuất Plastic Bulldozer + Hot Plastic Sprayer
4. Tấn công đồng loạt phá tan phòng thủ địch

**Điểm mạnh**: Sức mạnh vượt trội
**Điểm yếu**: Đắt đỏ, phát triển chậm

### 🗡️ Chiến thuật Du Kích (Guerrilla)

> "Phục kích và biến mất"

1. Rải Lô Cốt Ngầm khắp bản đồ
2. Dùng đường hầm chuyển quân nhanh
3. Phục kích đoàn công nhân thu thập tài nguyên của địch
4. Gây tiêu hao → địch kiệt quệ

**Điểm mạnh**: Bất ngờ, kiểm soát bản đồ
**Điểm yếu**: Yếu trong giao tranh trực diện

### 💰 Chiến thuật Kinh Tế (Economic)

> "Giàu có = Quyền lực"

1. Xây tối đa Nhà Xay Sinh Tố
2. Gửi Scavenger + Recycler Drone thu thập liên tục
3. Nâng cấp HQ lên Cấp 3 nhanh nhất có thể
4. Áp đảo bằng số lượng quân và siêu vũ khí

**Điểm mạnh**: Thống trị hậu kỳ
**Điểm yếu**: Dễ bị rush sớm

---

## 14. Mẹo Cho Người Mới

### 🎯 10 Điều Phải Nhớ

1. **BẢO VỆ HQ BẰNG MỌI GIÁ** — HQ chết = bạn thua. Luôn để quân phòng thủ ở nhà.

2. **Không bao giờ ngừng sản xuất** — Luôn huấn luyện quân, luôn thu thập tài nguyên. Tài nguyên nằm yên là tài nguyên lãng phí.

3. **Trinh sát, trinh sát, trinh sát** — Gửi 1-2 đơn vị đi khám phá bản đồ sớm. Biết địch ở đâu = chủ động chiến thuật.

4. **Đừng đặt trứng vào một giỏ** — Xây nhiều Nhà Xay Sinh Tố ở các vị trí khác nhau. Mất 1 cái vẫn còn kinh tế.

5. **Chú ý ô nhiễm** — Nếu ô nhiễm lên Cao, quái vật sẽ spawn. Lên Nguy Kịch thì quái tấn công bạn!

6. **Kết hợp đơn vị** — Grunt chắn đạn + Sharpshooter bắn xa = combo cơ bản hiệu quả.

7. **Dùng minimap** — Luôn để mắt đến minimap để phát hiện tấn công sớm.

8. **Nâng cấp HQ sớm** — Cấp 2 mở khóa tinh chế Điện, Cấp 3 mở khóa siêu vũ khí.

9. **Cẩn thận liên minh** — Đồng minh hôm nay có thể phản bội ngày mai. Đừng để quá phụ thuộc.

10. **Chú ý sự kiện** — Khi "Tàu Rác" xuất hiện ở trung tâm, cử quân đi lấy tài nguyên ngay!

### 🎮 Thứ tự hành động đầu game (Build Order gợi ý)

```
Bước 1: Xây Nhà Xay Sinh Tố (150🟡) → Bắt đầu sản xuất Nhựa
Bước 2: Huấn luyện 2-3 Scavenger (30🟡 mỗi con) → Thu thập rác
Bước 3: Xây Trại Lính (200🟡 + 50⚡) → Bắt đầu huấn luyện quân
Bước 4: Huấn luyện 3-4 Grunt → Phòng thủ cơ bản
Bước 5: Xây Nhà Xay thứ 2 → Tăng thu nhập
Bước 6: Trinh sát bản đồ → Xác định vị trí địch
Bước 7: Nâng cấp HQ lên Cấp 2 → Mở khóa thêm tùy chọn
Bước 8: Quyết định chiến thuật dựa trên tình hình!
```

### ❓ Câu Hỏi Thường Gặp

**Q: Tôi bị rush sớm, phải làm sao?**
> A: Xây Tháp Canh gần HQ, kéo quân về phòng thủ, dùng Grunt chặn. Tháp Canh rẻ (100🟡 + 30⚡) và hiệu quả chống bộ binh.

**Q: Tài nguyên hết rồi, phải làm sao?**
> A: Gửi Recycler Drone đến bãi rác trung tâm (nhanh nhất), hoặc tấn công Nhà Xay của địch để chiếm.

**Q: Lô cốt ngầm của địch ở đâu?**
> A: Chờ Động Đất (reveal 10 giây), hoặc gửi đơn vị rẻ (Grunt) đi khám phá — chúng sẽ bị phục kích nhưng bạn biết vị trí lô cốt.

**Q: Siêu vũ khí nào mạnh nhất?**
> A: Tùy tình huống! Bom Nhựa Nóng Chảy sát thương cao nhất; EMP hữu ích nhất khi tấn công; Đóng Băng Tài Nguyên hiệu quả nhất để phá kinh tế.

**Q: Nên chọn phe nào cho trận đầu tiên?**
> A: **The Survivors** — cân bằng, dễ chơi, không có điểm yếu rõ ràng. Khi đã quen game, thử **The Recyclers** (kinh tế) hoặc **The Engineers** (phòng thủ).

---

## 🏆 Xếp Hạng & ELO

- Mỗi người chơi bắt đầu với **1,000 điểm ELO**
- Thắng trận = tăng điểm, thua = giảm điểm
- Hệ số K = 40 cho người mới (<30 trận), 32 cho người chơi lâu
- Điểm tối thiểu: 100 (không thể xuống thấp hơn)

---

## 📊 Thông Số Kỹ Thuật

| Thông số | Giá trị |
|---|---|
| Tốc độ tick (server) | 20 tick/giây |
| Kích thước bản đồ | 200×200 ô |
| Kích thước mỗi ô | 32×32 pixel |
| FPS mục tiêu | 60 FPS |
| Thời gian kết nối lại | 30 giây |

---

> **Chúc may mắn trên chiến trường! Trong thế giới Polymer Wars, chỉ kẻ mạnh nhất mới tồn tại.** 🔥

*Phiên bản hướng dẫn: 1.0 — Cập nhật: 2026-02-21*
