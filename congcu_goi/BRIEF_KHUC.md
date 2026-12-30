# Việc của bạn: viết "niên biểu" cho MỘT KHÚC 10 chương của 《大奉打更人》

## Bối cảnh
Ta dựng file canon cho một AI làm GM (người dẫn truyện) của game nhập vai. Người chơi điều khiển 许七安 nhưng KHÔNG buộc đi theo nguyên tác. GM dùng canon để biết thế giới đã diễn ra thế nào ở từng chương: việc gì xảy ra, ở đâu, ngày nào, ai biết gì, sự thật đằng sau là gì.
Bạn làm một khúc 10 chương. Chín người khác làm các khúc còn lại song song; sau đó có người ghép. Vì vậy phải theo ĐÚNG định dạng dưới đây, và chỉ viết những gì có trong nguồn của khúc mình.

## Đọc trước, theo thứ tự
1. File này.
2. File tham chiếu `/home/claude/g5/lam/goi4.txt` (gói canon của 100 chương ngay trước, CN301–400). Chỉ cần đọc: mục `## 五、事件年表` (từ dòng 387 tới 543) để bắt chước văn phong, độ dài, cách ghi của từng dòng; và lướt `## 七、人物表`, `## 八、秘密`, `## 十、缘分表` để biết kiểu ghi và biết ai, bí mật nào đã có từ trước.
3. `duoi_khuc_truoc.txt` trong thư mục khúc của bạn: đoạn cuối của chương ngay trước khúc, chỉ để nối thời gian.
4. `nguon.txt` trong thư mục khúc của bạn: nguyên văn 10 chương, mỗi chương mở bằng dòng `=== CNxxx｜原题：… ===`. Đọc HẾT, từng chương, không đọc lướt. (File dài: đọc lần lượt từng phần cho tới hết.)

## Luật nội dung (vi phạm là phải làm lại)
- Không bịa. Chỉ dùng `nguon.txt` của khúc. Không dùng hiểu biết riêng của bạn về truyện, phim, wiki. Không đưa bất cứ tin gì của các chương sau khúc.
- Số chương luôn ghi theo mã `CNxxx` ở dòng `===` của nguồn (ví dụ CN412). Không dùng số trong tiêu đề gốc (第…章).
- Chỗ nguồn không nói thì ghi 原文未明; ước lượng thì ghi 约 hoặc 推算.
- Giữ nguyên tên riêng, chức quan, cảnh giới, con số theo nguyên văn.
- Viết bằng tiếng Trung giản thể, văn gọn kiểu ghi chép như các dòng mẫu trong file tham chiếu.
- Gọi nhân vật chính là 主角. KHÔNG viết ba chữ 许七安 ở bất cứ đâu trong các file bạn nộp.
- Ghi việc đã xảy ra trong chương: ai ở đâu, làm gì, kết quả ra sao (kể cả việc của 主角 ở mức sự kiện và kết quả). KHÔNG chép lời thoại, bài thơ, chuỗi suy luận, mưu kế chi tiết của 主角.
- Không dùng dấu 「」 (trừ dòng `依据=` trong ngay.txt). Tên mục, thuật ngữ dùng 《》 hoặc để trần.
- Tên chương không phải là bằng chứng: chỉ ghi điều thân chương thật sự kể.
- Phần cuối chương có lời tác giả (PS、求订阅、感谢打赏…) thì bỏ qua.

## Ngày tháng
- Mọi ngày viết dạng `d+số` chữ thường: `d0` là ngày (theo lịch trong truyện) mà chương đầu của khúc BẮT ĐẦU; `d1` là ngày kế, v.v. Không viết `D` hoa, không viết ngày tuyệt đối.
- Suy ngày từ các câu chỉ thời gian trong nguyên văn (次日、三天后、傍晚、半个月后…). Không chắc thì thêm 约 phía trước (约d5).
- Ngày không bao giờ lùi: dòng sau không được có ngày bắt đầu nhỏ hơn ngày bắt đầu của dòng trước. Cảnh hồi tưởng, chuyện quá khứ thì ghi vào nội dung dòng, không đổi ngày của dòng.
- Buổi trong ngày ghi liền sau ngày như mẫu: d0夜、d1上午、d1午后、d2黄昏、d3晨.

## Đầu ra: 3 file trong thư mục khúc của bạn

### 1. `nb.txt` — niên biểu, mỗi chương ĐÚNG MỘT dòng, đủ 10 chương, đúng thứ tự
Gom các chương thành 3 đến 5 "vụ" liền nhau; mỗi vụ mở bằng một dòng tiêu đề in đậm, rồi tới các dòng chương của vụ đó:
```
**事件名称（CN401–403，d0夜–d1夜）**
- CN401〔d0夜–d1上午〕地点一、地点二：该章发生的事……；……。后台：主角不在场而发生的事。真相：该章揭开的隐情。
- 续：CN402〔d1上午–d1午后〕地点：……
- CN403〔d1夜〕地点：……
```
- Tiêu đề vụ: tên ngắn nói đúng việc của thế giới (không lộ kết cục hơn mức cần), trong ngoặc là khoảng chương và khoảng ngày của vụ.
- `续：` ở đầu dòng khi chương đó tiếp cùng một cảnh hoặc cùng một việc với chương ngay trước.
- `后台：` chỉ dùng khi chương có việc xảy ra mà 主角 không có mặt; `真相：` chỉ dùng khi chương hé lộ một sự thật vốn bị giấu. Không có thì không ghi.
- Mỗi dòng chương dài khoảng 60 tới 170 chữ Hán; ưu tiên: việc lớn của thế giới, ai sống ai chết, ai lên ai xuống, ai biết thêm điều gì, vật gì đổi chủ, cảnh giới ai đổi, hẹn ước và hạn chót.
- Cả file không quá 4.200 byte.

### 2. `ghichu.txt` — ghi chú cho người ghép, đủ 9 tiêu đề dưới đây (không có gì thì ghi 无), mỗi ý kèm mã chương dạng (CN412)
```
## 一 世界设定新增
（新出现的规则、制度、价格、境界与体系说明；一行一条）
## 二 主角核心异象新增
（机制＋条件＋谁可能察觉；只记机制与事实）
## 三 势力与地理新增
## 七 人物
（新出现的人，或旧人有变化者；一人一行：- 姓名（别称）：身份；性格；动机；所知之事（CNxxx）；本段末状态。）
## 八 秘密
（一条秘密一行：- 秘密要点 → 知：谁（CNxxx）；不知：谁。）
## 缘分
（重要人物与主角因何相识、因何往来；只记由头与事件，一人一行，带(CNxxx)；不记主角的台词、计策。）
## 快照
（本段最后一章结束时：世界、朝局、各主要NPC的处境；一行一条）
## 悬案
（本段结束时仍未解开的谜；一行一条；只列问题，不猜答案）
## 矛盾
（原文自相矛盾、与前文不符、源文件明显错漏；没有写无）
```
Cả file không quá 9.000 byte. Trong ghichu.txt, ngày cũng viết dạng d+số.

### 3. `ngay.txt` — đúng 3 dòng
```
GAP=0
依据=「原文中说明时间衔接的短语」
END=d12
```
- `GAP`: số ngày từ ngày của đoạn cuối chương trước (xem `duoi_khuc_truoc.txt`) tới `d0` của khúc bạn. Cùng một ngày thì 0; sang hôm sau thì 1; nguồn nói "ba ngày sau" thì 3. Thật sự không suy ra được thì ghi `?`.
- `END`: ngày lớn nhất xuất hiện trong nb.txt của bạn.

## Tự kiểm bắt buộc
Chạy: `python3 -I /home/claude/g5/lam/kiem_khuc.py <thư mục khúc> <chương đầu> <chương cuối>`
Sửa tới khi dòng cuối in `0 lỗi — ĐƯỢC NỘP`. Không sửa script. Sau đó tự đọc lại nb.txt một lượt: có dòng nào chép lời thoại, thơ, hay kể tỉ mỉ mưu kế của 主角 không? Có thì viết lại thành việc và kết quả.

## Báo lại (câu trả lời cuối của bạn)
Tối đa 80 chữ, tiếng Việt: số vụ, khúc kết thúc ở d mấy, GAP, kết quả bộ kiểm, chỗ nào bạn không chắc về ngày. TUYỆT ĐỐI KHÔNG kể tình tiết truyện, không nêu tên nhân vật, không nêu tên chương trong báo cáo.
