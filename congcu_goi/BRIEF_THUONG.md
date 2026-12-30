# Việc của bạn: nén "phần trước" (上篇) cho gói canon thứ năm của 《大奉打更人》

## Bối cảnh
Mỗi gói canon cho AI làm GM gồm hai nửa: 上篇 là bản nén của MỌI chương trước gói, 下篇 là 100 chương mới. Gói 5 (CN401–500) cần một 上篇 nén toàn bộ CN1–400. Nguồn của bạn là gói 4: `/home/claude/g5/lam/goi4.txt` — trong đó 上篇 đã nén CN1–300, còn 下篇 là CN301–400. Bạn gộp hai nửa đó của MỘT mục thành một mục mới, gọn hơn.
Ba người làm ba mục song song. Lời giao việc nói bạn làm mục nào.

## Luật chung (vi phạm là phải làm lại)
- Chỉ dùng nội dung có trong `goi4.txt`. Không thêm tin mới, không dùng hiểu biết riêng về truyện, không nhắc gì sau CN400.
- Viết tiếng Trung giản thể, giữ kiểu ghi, kiểu tiêu đề in đậm `**…**` và kiểu gạch đầu dòng như mục gốc trong gói 4.
- Giữ các mã chương (CNxxx) và ngày D đi kèm mỗi ý. Giữ nguyên tên riêng, chức quan, cảnh giới, con số.
- KHÔNG bỏ một việc chỉ vì nguyên tác đã kết thúc nó: GM vẫn cần biết nó đã xảy ra. Muốn vừa giới hạn thì gộp ý trùng, bỏ lời rườm, bỏ nhân vật phụ rất nhỏ và chi tiết vụn.
- Khi tin ở 下篇 (CN301–400) cập nhật một ý cũ ở 上篇 thì gộp thành MỘT ý ở trạng thái mới nhất (tính tới CN400), không để hai bản.
- Gọi nhân vật chính là 主角; KHÔNG viết ba chữ 许七安. Không chép lời thoại, thơ, mưu kế của 主角.
- Không viết dòng tiêu đề `## …` của mục (người ráp sẽ thêm); file của bạn bắt đầu thẳng bằng nội dung.

## Ba việc (làm đúng việc được giao)

### Việc A — thế giới: nộp 2 file
1. `/home/claude/g5/lam/thuong/t_shijie.txt`: nội dung mới của mục `世界与力量要点`. Gộp từ: mục `## 世界与力量要点` (上篇) + `## 一、世界设定（本批新增）` + `## 二、主角核心异象（本批新增）` + `## 三、势力与地理（本批新增）` của gói 4. Giữ các nhóm in đậm sẵn có (历法与京城、律法官制、修行体系、势力与地理…), thêm nhóm `**主角核心异象**` cho phần 二. Không quá 11.000 byte.
   - Trong nhóm 历法: câu nói về ngày phải ghi cả mốc mới `CN400为约D257`, và viết `D序为推算。` (KHÔNG viết cụm 非触发器).
2. `/home/claude/g5/lam/thuong/t_kaifang.txt`: nội dung mới của mục `开放线索` tính tới hết CN400: lấy mục `## 开放线索` cũ, bỏ những mối đã được giải trong CN301–400 (xem 五、六、八), thêm những mối còn mở ở cuối CN400 (xem dòng 悬案边界 trong 九 và mục 六). Mỗi mối một gạch đầu dòng, chỉ nêu câu hỏi, không đoán đáp án. Không quá 2.200 byte.

### Việc B — nhân vật: nộp 1 file
`/home/claude/g5/lam/thuong/t_renwu.txt`: nội dung mới của mục `人物要点`. Gộp từ `## 人物要点` (上篇) + `## 七、人物表` (下篇) của gói 4. Mỗi người một dòng, giữ kiểu `- 姓名（别称）：身份；性格；动机；所知之事（CNxx）；末状态。`, trạng thái cuối là trạng thái ở CN400. Giữ các nhóm in đậm (主角与许家、打更人、司天监、云鹿书院、皇室与宫廷、朝臣与官员…), được thêm nhóm của gói 4 下篇 (楚州与北境、妖蛮巫术、天地会与江湖…). Không quá 15.500 byte.

### Việc C — bí mật: nộp 1 file
`/home/claude/g5/lam/thuong/t_mimi.txt`: nội dung mới của mục `秘密总表`. Gộp từ `## 秘密总表` (上篇) + `## 八、秘密：谁知道什么` (下篇) của gói 4. Giữ các nhóm 甲、乙、丙… sẵn có (tiêu đề nhóm dạng `**甲｜名称（CN范围）**`), thêm các nhóm mới 癸、子、丑… cho bí mật của CN301–400. Mỗi bí mật ghi: sự thật cốt lõi → 知：ai (CNxx)；不知：ai. Bí mật nào tới CN400 đã có người mới biết thì cập nhật danh sách 知. Không quá 14.000 byte.

## Tự kiểm bắt buộc
Chạy: `python3 -I /home/claude/g5/lam/kiem_thuong.py <A|B|C>` và sửa tới khi in `0 lỗi — ĐƯỢC NỘP`. Không sửa script.

## Báo lại
Tối đa 60 chữ, tiếng Việt: số byte từng file, kết quả bộ kiểm, đã phải bỏ loại chi tiết nào để vừa giới hạn. Không kể tình tiết, không nêu tên nhân vật.
