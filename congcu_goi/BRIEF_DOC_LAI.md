# Việc: nghiệm thu độc lập niên biểu gói canon 《大奉打更人》

File tiếng Trung giản thể cho AI làm GM. M chưa từng thấy quá trình viết; coi mọi dòng là chưa đáng tin cho tới khi đối chiếu với nguyên văn. Lần đọc mẫu trước cho thấy khoảng một nửa số dòng có lỗi (chép nhầm việc của chương bên cạnh, bỏ sót việc chính, đặt sai 后台), nên phải đọc thật.

File cần kiểm: /home/claude/g5/lam/ghep/nb_abs.txt — mỗi chương một dòng dạng `- (续：)CNnnn〔D…〕地点：việc xảy ra。后台：…。真相：…`
- "后台" = việc xảy ra khi nhân vật chính không có mặt; "真相" = ẩn tình được hé lộ trong chương; "主角" = nhân vật chính 许七安.
Nguyên văn từng chương: /home/claude/g5/lam/chuong/CNnnn.txt (riêng CN449, 450, 451, 464 dùng /home/claude/g5/lam/sach/CNnnn.txt).

Với mỗi chương trong danh sách của m: đọc HẾT chương nguồn, rồi xét dòng niên biểu của đúng chương đó:
(a) mọi ý trong dòng có đúng với CHƯƠNG NÀY không (đúng người, đúng việc, đúng nơi, đúng kết quả; không lấy việc của chương trước/sau; suy đoán của nhân vật không bị ghi thành sự thật; việc chỉ được nhắc lại/hồi tưởng phải ghi rõ là hồi tưởng hay lời kể);
(b) có bỏ sót việc CHÍNH của chương không: việc mà thiếu nó GM sẽ dẫn truyện sai (ai chết, ai sống lại, ai lộ thân phận, ai đổi phe, ai đột phá, ai được/mất vật quan trọng, chiến sự thắng bại, bí mật lớn được hé lộ, ai biết thêm điều gì quan trọng);
(c) việc nhân vật chính không có mặt phải nằm sau "后台："; ẩn tình hé lộ nằm sau "真相：".
Không bắt lỗi văn phong, không đòi thêm chi tiết phụ, không đổi phần 〔…〕.

Ghi kết quả vào file được giao (tạo thư mục nếu chưa có), mỗi chương một khối, đủ mọi chương trong danh sách, theo thứ tự:
```
## CNnnn：đúng
```
hoặc
```
## CNnnn：sai        (hoặc: thiếu)
- sai/thiếu gì (tiếng Trung, ngắn, kèm một cụm ≤12 chữ trích nguyên văn làm chứng)
SỬA：<dòng niên biểu đã sửa>
```
Luật cho dòng SỬA: một dòng duy nhất; giữ NGUYÊN VĂN phần đầu `- (续：)CNnnn〔…〕` của dòng cũ; chỉ chứa việc của chương này; không dài hơn dòng cũ quá 60 byte (cần chỗ thì bỏ chi tiết phụ); không viết 许七安 (dùng 主角); không dùng 「」 (dùng “”); không xuống dòng.
KHÔNG sửa nb_abs.txt.

Câu trả lời cuối: tối đa 30 chữ tiếng Việt: bao nhiêu chương đúng, sai, thiếu. Không kể tình tiết, không nêu tên nhân vật.
