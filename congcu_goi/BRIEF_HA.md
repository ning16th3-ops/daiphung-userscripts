# Việc của bạn: gộp ghi chú của 10 khúc thành MỘT mục của 下篇 gói canon thứ năm (CN401–500) 《大奉打更人》

## Bối cảnh
Gói canon cho AI làm GM. Mười người đã đọc nguyên văn, mỗi người 10 chương, và nộp niên biểu cùng ghi chú. Bạn KHÔNG đọc nguyên văn. Bạn gộp ghi chú của họ thành một mục hoàn chỉnh. Năm người làm năm mục song song; lời giao việc nói bạn làm mục nào.

## Nguồn (chỉ dùng các file này)
- `/home/claude/g5/lam/ghep/ghichu_k1.txt` … `ghichu_k10.txt`: ghi chú từng khúc, mỗi file có các phần `## 一 …`, `## 二 …`, `## 三 …`, `## 七 人物`, `## 八 秘密`, `## 缘分`, `## 快照`, `## 悬案`, `## 矛盾`. Đọc ĐỦ cả 10 file.
- `/home/claude/g5/lam/ghep/nb_abs.txt`: niên biểu 100 chương đã ghép (để hiểu thứ tự việc và đối chiếu).
- `/home/claude/g5/lam/goi4.txt`: gói canon trước (CN301–400). Dùng để (a) bắt chước ĐÚNG định dạng của mục tương ứng, (b) biết cái gì đã có từ trước để chỉ ghi phần mới hoặc phần thay đổi.

## Luật chung (vi phạm là phải làm lại)
- Không bịa, không dùng hiểu biết riêng về truyện. Tin nào không có trong ghi chú hoặc niên biểu thì không viết. Không nhắc gì sau CN500.
- Tiếng Trung giản thể; văn gọn kiểu ghi chép như mục tương ứng của gói 4.
- Giữ mã chương (CNxxx) và ngày D đi kèm mỗi ý; giữ nguyên tên riêng, chức, cảnh giới, con số.
- Mười khúc có thể ghi cùng một người, cùng một bí mật nhiều lần ở các thời điểm khác nhau: gộp thành MỘT ý, trạng thái là trạng thái mới nhất (cuối CN500), nhưng giữ các mốc (CNxxx) quan trọng trên đường đi. Hai khúc ghi trái nhau thì theo khúc sau, trừ khi khúc sau rõ ràng ghi nhầm.
- Gọi nhân vật chính là 主角; KHÔNG viết ba chữ 许七安. Không chép lời thoại, thơ, mưu kế chi tiết của 主角.
- Không dùng dấu 「」.
- File nộp chỉ có đúng các dòng tiêu đề `## …` nêu ở việc của bạn (chép y từng chữ), không thêm tiêu đề `#`/`##` nào khác; nhóm con dùng dòng in đậm `**…**`.

## Năm việc

### Việc 1 — `/home/claude/g5/lam/ha/h_123.txt` (không quá 9.000 byte)
Ba tiêu đề, theo thứ tự, chép y:
`## 一、世界设定（本批新增）`
`## 二、主角核心异象（本批新增）`
`## 三、势力与地理（本批新增）`
Nguồn: các phần 一、二、三 của 10 ghi chú. Chỉ ghi điều MỚI so với gói 4. Mục 二: chỉ cơ chế, điều kiện, ai có thể nhận ra.

### Việc 2 — `/home/claude/g5/lam/ha/h_renwu.txt` (không quá 15.500 byte)
Một tiêu đề: `## 七、人物表（身份、性格、条件与知情）`
Nguồn: phần 七 人物 (và 快照) của 10 ghi chú. Mỗi người một dòng kiểu gói 4: `- 姓名（别称）：身份；性格/动机；关键经历与所知（CNxxx…）；末状态：……（CNxxx）。` Chỉ ghi người mới xuất hiện hoặc người cũ có thay đổi trong CN401–500. Nhóm bằng các dòng in đậm như gói 4 (主角与许家、打更人、司天监、皇室与宫廷、朝臣与勋贵、天地会与江湖、云鹿书院与佛门…, được thêm nhóm mới nếu cần). Ai chết, ai đổi phe, ai đổi cảnh giới, ai biết thân phận thật của ai: bắt buộc ghi.

### Việc 3 — `/home/claude/g5/lam/ha/h_mimi.txt` (không quá 12.000 byte)
Một tiêu đề: `## 八、秘密：谁知道什么（须满足知情条件）`
Nguồn: phần 八 秘密 (và 悬案) của 10 ghi chú. Nhóm theo vụ bằng dòng in đậm `**名称（CNa–b）**` như gói 4; mỗi bí mật một dòng: sự thật cốt lõi → 知：ai（CNxxx）；不知：ai. Bí mật cũ của gói 4 mà CN401–500 có người mới biết hoặc sự thật đổi khác thì ghi trong một nhóm `**旧条更新**`.

### Việc 4 — `/home/claude/g5/lam/ha/h_6_9.txt`
Ba phần, theo thứ tự:
1. Tiêu đề `## 六、CN500世界快照（条件参照）` rồi nội dung (không quá 2.200 byte): thế giới ở lúc CN500 kết thúc, kiểu mục 六 của gói 4 (một dòng `- 时点…`, rồi 朝堂、各方势力、主要人物处境…). Nguồn chính: phần 快照 của khúc 10, bổ sung trạng thái còn hiệu lực từ các khúc trước.
2. Tiêu đề `## 九、悬案边界` rồi ĐÚNG MỘT dòng bắt đầu bằng `- 悬案边界：` liệt kê các câu hỏi còn chưa có đáp án ở cuối CN500, ngăn bằng dấu ；, kết bằng câu `GM不得自行设定这些事的答案。` (không quá 1.500 byte). Nguồn: phần 悬案 của 10 ghi chú; bỏ câu hỏi nào đã được giải ở khúc sau trong gói.
3. Tiêu đề `## 附录、原文矛盾与异文` rồi nội dung (không quá 2.800 byte): gom phần 矛盾 của 10 ghi chú, mỗi ý một gạch đầu dòng kèm (CNxxx).

### Việc 5 — `/home/claude/g5/lam/ha/h_yuanfen.txt` (không quá 9.500 byte)
Một tiêu đề: `## 十、缘分表（要人与主角因何相识、因何往来）`
Ngay dưới tiêu đề là dòng ghi chú chép từ gói 4, chỉ đổi `止于CN400` thành `止于CN500`.
Lấy nguyên bảng 十 của gói 4 (trong `goi4.txt`, từ `## 十、缘分表` tới trước `## 附录、原文矛盾与异文`) làm nền: giữ mọi người và mọi nhóm in đậm sẵn có; với mỗi người, nối thêm vào cuối dòng những lần gặp gỡ, qua lại mới trong CN401–500 (nguồn: phần 缘分 của 10 ghi chú và niên biểu), kèm (CNxxx); thêm dòng cho người quan trọng mới. Chỉ ghi cớ và việc, không ghi lời thoại, mưu kế của 主角. Dòng cũ dài thì được nén lời nhưng không bỏ mốc.

## Tự kiểm bắt buộc
Chạy: `python3 -I /home/claude/g5/lam/kiem_ha.py <1|2|3|4|5>` và sửa tới khi in `0 lỗi — ĐƯỢC NỘP`. Không sửa script.

## Báo lại
Tối đa 60 chữ, tiếng Việt: số byte file, kết quả bộ kiểm, chỗ hai khúc ghi trái nhau mà bạn phải chọn. Không kể tình tiết, không nêu tên nhân vật.
