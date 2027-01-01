// Đại Phụng — Tóm tắt chat (script nhúng trong thẻ, chạy bằng Tavern Helper). Bản 1.95, 01/01/2027 (bản Gemini, đi với luật GM bản TauriTavern v130-TT9).
// 1.95: bộ đếm token. (1) Script tự ghi số token đầu vào thật của mỗi lượt GM (mục usage ở cuối luồng trả về) vào extra.dp_vao của tin GM; trước đây chỉ có số thật khi app ghi prompt_cache, mà app chỉ ghi ở lượt trúng bộ đệm. (2) Chỉ bám vào mốc ở tin còn hiện trong MOC_GAN tin cuối; phần chat sau mốc nhân hệ số cố định RATIO (trước đây nhận mốc ở bất kỳ tin nào, kể cả tin đã ẩn, và nhân hệ số tự tính tới ×3 nên có lúc phồng). (3) Bảng Model có thêm dòng nói bộ đếm đang lấy số từ đâu.
// 1.94: bỏ việc tự mở hộp Tóm tắt khi bộ đếm chạm ngưỡng (người dùng: không cần thông báo). Bộ đếm vẫn đổi đỏ ở ngưỡng; tóm tắt bằng nút Tóm tắt.
// 1.93: canon.json có thêm số bản "v". Trước đây script nhớ gói canon đã tải theo tên tệp, nên sửa nội dung gói mà giữ tên tệp thì máy đã tải không nhận bản sửa (bản sửa gói 4 ngày 28/12 vì thế không tới máy). Nay tên tệp hoặc số bản khác bản đang lưu là tải lại; tải không được thì vẫn dùng bản đang lưu và lần mở sau thử lại.
// 1.92: sửa lỗi "Giọng VieNeu không đọc được: The operation was aborted" khi chạm sang đoạn khác: việc tạo tiếng vừa bị huỷ vẫn còn nằm trong sổ thêm một nhịp nên lần đọc mới vớ lại đúng nó. Giờ việc bị huỷ được gỡ khỏi sổ ngay; phần cần đọc mà chưa có việc thì dọn cả hàng chờ để nó được tạo trước, các phần sau xếp lại phía sau; lỡ còn vướng một việc bị huỷ thì tự tạo lại một lần thay vì báo lỗi. Thêm công tắc "Giọng VieNeu: phát ngay trong lúc tạo" (dp_vn_dan, mặc định bật) trong bảng Model; tắt thì mỗi phần chờ tạo xong mới phát bằng bộ phát tệp. Các phần liền nhau đã có tiếng được nối thành một tệp WAV và phát một mạch (như giọng Gemini), vì khi màn hình tắt script không sang được phần kế: lượt đã tạo xong hết thì đọc từ đầu tới cuối không cần script thức giữa chừng.
// 1.91: giọng VieNeu phát ngay trong lúc tạo (bộ đọc nhả tiếng từng mẩu, script phát luôn bằng bộ phát dần của chính gói) nên không còn cắt phần đầu thật ngắn; mỗi phần tạo xong thì lưu vào kho trên máy như giọng Gemini (nghe lại, tắt app mở lại không tạo lại); trong lúc đọc tạo sẵn dần các phần còn lại của lượt; nhảy chỗ thì huỷ ngay phần đang tạo dở không còn cần, và nếu chỗ chọn nằm giữa một phần chưa có tiếng thì tạo thẳng từ đoạn đó. Tốc độ đọc khác 1 hoặc máy chưa cho mở tiếng thì phần chưa có tiếng vẫn chờ tạo xong mới phát như 1.90.
// 1.90: thêm nguồn giọng VieNeu (VieNeu-TTS v3 Turbo chạy ngay trong app qua gói vieneu-tts-web 0.5.0, Apache-2.0; bản sao ghim ở kho tại tauritavern/vieneu-web-0.5.0). Lần đầu hỏi rồi tải model ~272 MB về bộ nhớ của app; sau đó đọc không cần mạng, không giới hạn lượt. Ô "Giọng VieNeu" (dp_vn_giong, mặc định Ngọc Linh: nữ, Bắc, kể chuyện) có nút Nghe thử. Vì tạo tiếng mất thời gian (không tức thì như ViVút) nên lượt được chia phần nhỏ: phần đầu ngắn để có tiếng sớm, phần sau tạo trong lúc phần trước phát. Gói này tạo luồng phụ theo địa chỉ của chính nó, mà trình duyệt cấm tạo luồng phụ từ mã khác nguồn gốc, nên script cài một miếng đệm cho Worker (chỉ áp cho địa chỉ trong thư mục VieNeu). Bộ nhớ tạm giữ tiếng giờ tính theo dung lượng (80 MB) thay vì 6 mục.
// 1.89: (1) bỏ tính năng "hàng nút một dòng, vuốt ngang" của 1.17 (người chơi không muốn nữa): script không đụng vào hàng nút, app tự xếp thành nhiều dòng như trước 1.17. Chính tính năng đó làm nút ở đầu hàng bị khuất khi hàng dài hơn màn hình (khung canh giữa nên phần tràn bên trái không vuốt tới được); luật CSS thêm ở 1.88 không thắng được nó nên cũng bỏ. (2) Bỏ việc chạm vào dòng đếm token để mở tóm tắt (hay chạm nhầm); dòng đếm chỉ còn để xem, tóm tắt tay thì bấm nút Tóm tắt.
// 1.88: hàng nút của script tự xuống dòng khi không đủ chỗ. Trước đây hàng nút nằm một dòng, canh giữa, nên khi dài hơn màn hình thì hai đầu bị đẩy ra ngoài và không kéo tới được; từ 1.86 thêm nút "Gen lại" làm nút "Đọc" ở đầu hàng bị khuất hẳn.
// 1.87: thêm nguồn giọng ViVút (bộ đọc tiếng Việt mã mở, Apache-2.0, bản 1.0.1, chạy ngay trong app, không cần mạng khi đọc, không giới hạn lượt; bản sao ghim ở kho tại tauritavern/vivut-1.0.1). Công tắc "Đọc bằng giọng Gemini" thay bằng ô chọn "Nguồn giọng đọc" (dp_doc_nguon): giọng máy, Gemini, ViVút; ai đang bật giọng Gemini thì giữ Gemini. Ô "Giọng ViVút" (dp_vv_giong, mặc định mai-anh: nữ miền Bắc) có nút Nghe thử riêng. Tiếng ViVút không lưu vào kho trên máy (tạo lại tức thì), để kho dành cho tiếng Gemini. Tạm dừng, chạy tiếp, nhảy đoạn, Gen lại dùng chung cho Gemini và ViVút.
// 1.86: giọng Gemini kiểu mới. (1) Cả lượt GM là một lần tạo; lượt dài hơn "Số chữ tối đa mỗi lần tạo" (mục Kết nối, dp_doc_gg_khuc, mặc định 4000) thì chia thành ít phần nhất, chỗ chia cố định theo lượt. (2) Tiếng đã tạo lưu vào bộ nhớ máy (IndexedDB dp_tieng, trần 300 MB, đầy thì bỏ cái cũ nhất): đọc lại không tạo lại. (3) Chạm vào một đoạn thì nhảy tới chỗ tương ứng trong tiếng đã có (ước theo số chữ). (4) Khi bật giọng Gemini: nút Đọc và chạm ba lần là chạy / tạm dừng / chạy tiếp từ chỗ dừng. (5) Nút "Gen lại": bỏ tiếng đã lưu của lượt đang xem, tạo mới rồi đọc. (6) Ô "Lời dặn giọng" (dp_doc_gg_dan): gửi kèm tên giọng dạng "Giọng|lời dặn" để GG Gateway bản tts-build-2 trở lên đặt làm phong cách đọc; lời dặn không bị đọc thành tiếng.
// 1.85: ô Giọng Gemini chia hai nhóm Nữ, Nam (theo bảng giọng của Google); thêm nút "Nghe thử" cạnh ô: đọc một câu mẫu bằng giọng đang chọn, bấm lần nữa để dừng; nghe lại cùng giọng không tốn lượt.
// 1.84: bảng Model cuộn dọc được (trước đây phần thân dài quá chiều cao bảng thì bị cắt, không kéo xuống được); mở bảng không tự bật bàn phím nữa (ô thứ tự model không còn tự nhận con trỏ).
// 1.83: đọc bằng giọng Gemini qua GG Gateway (bản có model đọc): công tắc "Đọc bằng giọng Gemini" trong bảng Model (dp_doc_gg, mặc định TẮT), ô chọn giọng, mục Kết nối (địa chỉ, khoá, model; để trống thì tự lấy từ phần kết nối của app). Gọi đường /api/google/generate-native-tts của app, cắt lượt thành khúc, phát nối nhau, giữ tiếng đã tạo trong bộ nhớ. Tắt công tắc thì đọc bằng giọng hệ thống như cũ.
// 1.82: bảng Model thêm ô "Âm lượng đọc" (0–100 %, dp_doc_am, mặc định 100); đặt vào volume của từng câu đọc (cầu nối TTS Android của TauriTavern nhận 0–1).
// 1.81: lệnh tóm tắt cho ghi kỹ hơn ở hai chỗ: mỗi mốc của Dòng thời gian là một đoạn (ai làm gì, vì sao, diễn biến chính, hậu quả còn lại); dòng Việc đã xảy ra của NPC ghi thêm diễn ra thế nào và hai bên đã nói gì đáng nhớ.
// 1.80: mốc Tóm tắt 300k → 800k (model đang dùng đều có cửa sổ 1.048.576 token; còn dư chỗ cho bài tóm 64k và phần suy nghĩ); ô Context của app nên từ 820k. Bài tóm bị cắt vì quá dài thì script tự gọi GM viết tiếp từ phần dang dở rồi ghép lại (tối đa 4 lần viết); lệnh tóm tắt thêm dòng kết "=== HẾT GÓI ===" để biết bài không bị cắt; vẫn chưa xong thì không dọn, chat giữ nguyên.
// 1.79: dòng ✔ của Bảng Nhiệm vụ (điều kiện xong/hỏng, GM viết chữ Hán, luật TT34) bị xoá khỏi khung nhiệm vụ trong lượt GM và không hiện ở bảng nút Nhiệm vụ; lúc tóm tắt SAVE BLOCK giữ nguyên văn dòng ✔ của nhiệm vụ đang mở.
// 1.78: câu [NHẮC] gợi ý thêm "chỉ một việc, không ghép hai việc" (luật TT32); hướng gợi ý GM ghép kiểu "…, hoặc …" thì script tách thành hai nút.
// 1.77: bảng Model thêm ô "Tốc độ đọc" (0,5–3, dp_doc_toc; chưa đặt thì theo cài đặt TTS của app như cũ); khi đọc bỏ dấu ngoặc kép, "..." và "…" thành nhịp ngắt, để giọng không đọc "ngoặc kép chấm chấm chấm".
// 1.76: bảng Nhiệm vụ (nút Nhiệm vụ) hiện thêm dòng "✔ Xong khi" GM in ngay dưới dòng thưởng (luật TT25).
// 1.75: thứ tự model mặc định Helium → Hydrogen → 3.8 Flash → 3.6 Flash → Neon → Argon → 3.1 Pro (thêm gemini-helium; ghi đè thứ tự đang lưu một lần).
// 1.74: bản vuốt lỗi chỉ tự vuốt lại (và tự viết lại theo OOC) khi bản lỗi đã xoá được thật; không xoá được (chỉ lùi về bản trước) thì báo như trước 1.73, vì tự vuốt lúc đó sẽ quay lại đúng bản lỗi. Tự vuốt cũng thôi khi đang không ở bản vuốt cuối.
// 1.73: thứ tự model mặc định 3.8 Flash → 3.6 Flash → Hydrogen → Argon → Neon → 3.1 Pro (ghi đè một lần); bản vuốt lỗi hoặc quá giờ chờ: bỏ bản lỗi, đổi model, tự vuốt lại (giới hạn như gửi lại thường); bộ canh tính theo giờ thật từ lúc gửi, nhịp tới sau quãng ngắt dài thì chờ thêm 3 giây.
// 1.72: nút gợi ý số 4 ghi "Tiếp" thay cho "!skip" (bấm vẫn chỉ điền vào ô trả lời); GM lỡ viết dòng "4. !skip" thì vẫn bỏ dòng đó. Nút Skip ở hàng nút dưới giữ nguyên.
// 1.71: bảng Model: năm mục bật tắt nằm trong thân bảng, xếp dọc, mỗi dòng tên bên trái và nút BẬT/TẮT bên phải, bấm là đổi ngay; đáy bảng chỉ còn Lưu và Hủy; ô thứ tự model to hơn, mỗi dòng một model.
// 1.70: chạm nhanh ba lần vào lời kể GM (trong 0,6 giây, cùng một chỗ) để đọc từ đoạn đó hoặc dừng đọc (dp_cham3, mặc định bật); tự đọc khi GM viết xong (dp_tudoc, mặc định tắt); hai nút bật tắt trong bảng Model.
// 1.69: bỏ canh lúc đang viết dở (đã làm xoá nhầm lượt viết xong): bộ canh chỉ canh tới chữ đầu tiên, có chữ thật rồi thì tắt hẳn. Vẫn không tính gói rỗng, vẫn canh lượt vuốt.
// 1.68: bộ canh đếm cả lúc app nằm nền (đang chạy ngầm); chỉ bỏ quãng app bị Android cho ngủ hẳn (khoảng ngắt dài giữa hai nhịp).
// 1.67: khối code là Bảng Nhiệm vụ hay dòng ✅ Xong / ❌ Hỏng / ⛔ Huỷ hiện thành khung chữ thường (bỏ tô màu, bỏ nút sao chép).
// 1.66: bộ canh tính theo lúc im lặng: chỉ gói dữ liệu có chữ thật (kể cả phần suy nghĩ) mới tính là có phản ứng; đứng im quá số giây đặt sẵn, kể cả giữa chừng, thì dừng, đổi tạm model, gửi lại (bỏ phần viết dở). Canh cả lượt vuốt và lượt viết lại theo OOC.
// 1.65: bấm nút gợi ý (cả nút 4 !skip) chỉ điền chữ vào ô trả lời, thay chữ đang có, tự bật bàn phím, con trỏ ở cuối; người chơi tự gửi hoặc sửa rồi gửi.
// 1.64: bảng tên NPC, phần hồ sơ nền chỉ giữ dòng NPC, Nhận dạng, Xưng hô, Việc đã xảy ra (bỏ Tóm lược, Tính cách và giọng, Quan hệ vì hay lẫn cảm xúc thật, ý định).
// 1.63: bảng tên NPC bỏ "Lần đầu" và "Nhắc tới n lần" (chỉ đếm từ lần tóm tắt gần nhất nên sai); mục câu nhắc gần nhất đổi tên "Gần đây".
// 1.62: luật, canon tải theo đường lần trước chạy được (dp_gh_via); lượt rỗng hay bị bộ lọc chặn chỉ đổi tạm, không tính lỗi lạ; tóm tắt hiện đếm giây và bước đang làm; tin Ký ức hiện gập; bảng bấm vào tên NPC bỏ 意, 知, 在场 và dòng Biết gì, Tình trạng của hồ sơ.
// 1.61: người chơi bấm ngừng gen thì không coi là lỗi: không đổi model, không gửi lại, không tính vào lỗi lạ.
// 1.60: lượt GM xong lúc app nằm nền: gửi thông báo hệ thống "GM đã viết xong" (phần thông báo của Tauri); không gửi được thì khi mở lại app báo một lần.
// 1.59: nút gợi ý số 4 "!skip" lúc nào cũng hiện (GM không cần viết dòng 4. !skip; luật TT16); câu [NHẮC] bỏ vế về dòng 4.
// 1.58: câu [NHẮC] gợi ý bỏ giới hạn 3–10 từ, thay bằng "ngắn gọn, đơn giản" (luật TT15).
// 1.57: viết lại theo OOC mà bản mới rỗng hay lỗi thì KHÔNG xoá bản cũ nữa (trước đây xoá luôn, nên mất lượt GM); bản cũ chỉ bị bỏ 2 giây sau khi chắc bản mới không lỗi. Lỗi rơi vào bản vuốt: bỏ bản vuốt lỗi; đang viết lại theo OOC thì đổi model rồi tự viết lại theo đúng lời OOC đó. Đổi tạm model mà không tự gửi lại thì lần gen kế tiếp (kể cả người chơi tự bấm) vẫn dùng model đã đổi.
// 1.56: lượt rỗng ghi lý do dừng Google gửi kèm (hết token, bộ lọc chặn…); hết token thì không đổi model, chỉ báo nâng độ dài trả lời. Bảng Model có ô điền số giây chờ phản ứng đầu tiên (dp_wd_giay, mặc định 60).
// 1.55: canh 60 giây chỉ đếm lúc app đang hiện trên màn hình; lúc chuyển sang app khác, hay quãng app bị Android tạm dừng, không tính.
// 1.54: câu [NHẮC] cuối tin chỉ còn phần gợi ý (bỏ câu về bảng nhiệm vụ và việc Hứa Thất An tự phản ứng); sổ trí nhớ gửi ngay sau gói ký ức (cuối phần hệ thống), không còn sát tin cuối.
// 1.53: bỏ lệnh gõ tay đã có nút: !ooc, !note (nút OOC), "xoá n" (nút ✕ ở Trí nhớ), lời nhắc gõ !nv (nút Nhiệm vụ).
// 1.52: nút Trí nhớ chỉ còn MỘT danh sách: Hồ sơ Hứa Thất An (gồm lời dặn ngoài vai, thói quen, điều người chơi đã sửa; dòng về NPC có tên NPC đầu dòng, lần tóm tắt sau chuyển vào hồ sơ NPC); Lưu ý ngoài vai và Đính chính cũ tự dồn vào; lệnh tóm tắt còn BỐN khối.
// 1.51: hồ sơ Hứa Thất An thành danh sách riêng ở nút Trí nhớ (sửa, xoá, rà lại), không còn trong gói; lệnh tóm tắt xuất SÁU khối, có quy tắc mỗi điều chỉ nằm một khối; script gộp trùng trong và giữa ba danh sách (hồ sơ trùng lưu ý giữ ở lưu ý, đính chính trùng hồ sơ giữ ở hồ sơ), khi mở app và sau tóm tắt.
// 1.50: luật và canon cũng có đường dự phòng jsDelivr (như script); dòng tình trạng ghi luật, canon lấy qua đường chính hay jsDelivr.
// 1.49: rung và tiếng ting bật tắt riêng (mặc định rung bật, ting tắt); máy không rung được thì chỉ báo một lần, không kêu thay.
// 1.48: rung một phát khi lượt GM viết xong (plugin rung của Tauri, rồi lệnh rung của trình duyệt, không được thì kêu "ting"); nút bật/tắt rung trong bảng Model, mặc định bật.
// 1.47: nút gợi ý nhận tới 4 dòng; dòng "4. !skip" mà bộ lọc hiển thị của thẻ để lại thành chữ thì script đổi thành nút thứ 4 (dòng 4 là !skip khi Hứa Thất An đang chờ, theo luật TT11); câu nhắc cuối lượt thêm ý này.
// 1.46: tự đổi model với MỌI lỗi khi gen (bắt ở phản hồi mạng, trong luồng trả về, lượt rỗng, tin [API Error], thông báo lỗi của app); lỗi lạ đổi tạm, cùng model lỗi lạ hai lượt liền thì coi như hết lượt hôm nay; không kết nối được GGGateway thì chỉ báo; 60 giây chưa có phản ứng đầu tiên thì dừng, đổi model, gửi lại; bảng Model ghi lỗi gần nhất.
// 1.45: sổ trí nhớ gửi mỗi lượt chỉ gồm ghi chú mới hoặc đã đổi sau gói ký ức (không chép lại thứ còn nguyên trong gói; tuyến đóng sau gói ghi 已结); gói mới bỏ mục [5.] và dòng Quan hệ (script cắt nếu AI vẫn viết, dòng mục 5 chưa có thì sang Lưu ý ngoài vai).
// 1.44: mỗi lần tóm tắt AI xuất lại hai danh sách đã gộp (LỜI DẶN, ĐÍNH CHÍNH), script THAY danh sách cũ; script tự gộp dòng gần giống nhau (cùng con số, trùng từ 80% số chữ) trong hai danh sách, một lần khi mở app và mỗi khi thêm dòng.
// 1.43: mẫu tóm tắt viết lại để mỗi dữ kiện chỉ có một chỗ (lời hứa, nợ, ai biết gì ở hồ sơ NPC; ngày, nhiệm vụ ở bảng trạng thái; điểm dừng ở mục 4; lời dặn và thói quen ở khối LỜI DẶN rồi sang nút Trí nhớ); script tự chuyển cả dòng Thói quen đã giao ở bất kỳ mục nào.
// 1.42: dòng "Lưu ý ngoài vai và thói quen đã giao" của bảng trạng thái do script tự chuyển sang nút Trí nhớ (khi mở app và mỗi lần tóm tắt, cắt khỏi gói mới), không nhờ AI; khối LỜI DẶN nhận cả khi tiêu đề lệch kiểu; chỉ bỏ dòng trùng nguyên văn.
// 1.41: đầu bảng Trí nhớ có dòng tình trạng: bản script, bản luật, gói canon đang dùng và lấy từ đâu (GitHub, bản đã lưu, hay trong thẻ).
// 1.40: lệnh tóm tắt thêm khối LỜI DẶN (AI gom mọi lời dặn ngoài vai đang rải trong gói); script đưa vào Lưu ý ngoài vai, gói mới không ghi lời dặn ở đâu nữa.
// 1.39: luật (luat.txt) và canon (canon.json trỏ tới tệp gói) cũng tải từ kho GitHub; không còn đọc Google Doc.
// 1.38: script đặt ở GitHub (kho daiphung-userscripts, tauritavern/DaiPhung_script.js), thẻ từ 1012a tự tải; mục [5.] của gói không còn chép lời dặn ngoài vai và đính chính (hai danh sách đó công cụ giữ riêng).
// 1.37: lệnh tóm tắt xuất ba khối, HỒ SƠ NPC viết trước theo dòng cố định (có dòng Tóm lược), các mục chung không viết lại chi tiết từng người; ký ức chung giữ dòng NPC: và dòng Tóm lược, phần còn lại của hồ sơ chỉ gửi khi người đó có mặt hoặc được nhắc.
// 1.36: nút Trí nhớ mở bảng riêng: mỗi đính chính và lưu ý có nút sửa, nút xoá (bấm hai lần); nút Rà lại gọi AI một lượt nền để chỉ ra dòng lỗi thời, người chơi duyệt từng dòng.
// 1.35: thứ tự model Hydrogen, 3.8 Flash, Argon, Neon, 3.6 Flash, 3.1 Pro (ghi đè thứ tự đã lưu một lần).
// 1.34: luật TT8 (Doc luật mới), dòng [NHẮC] bỏ phần dặn cách tả.
// 1.33: dòng [NHẮC] gợi ý: mỗi hướng 3–10 từ (luật TT7).
// 1.32: dòng [NHẮC] thêm: đoạn không có gì đáng kể thì một hai câu rồi qua; cảnh ít chuyện thì lượt ngắn (luật TT6).
// 1.31: dòng [NHẮC] gợi ý: bỏ giới hạn chữ và quy định có một hướng sai (luật TT5).
// 1.30: canon online: Doc biển chỉ đường DaiPhung_canon_dang_dung ghi id Doc của gói canon đang dùng; script tải gói đó thay canon trong thẻ (lưu localStorage dp_canon_cache_v1 theo id), không tải được thì dùng bản lưu, rồi canon trong thẻ.
// 1.29: luật GM online: tải Google Doc DaiPhung_luat_tt (cùng cách mã hoá như script), luật trên Doc có số TT lớn hơn luật trong thẻ thì thay đúng đoạn mô tả thẻ trong lời nhắc; không tải được thì dùng bản lưu (localStorage dp_rules_cache_v1), không có thì giữ luật trong thẻ.
// 1.28: dòng [NHẮC]: Hứa Thất An chỉ phản ứng ngắn với NPC, không tự làm việc; chỉ tả cái mới, không nhắc lại đồ vật/cử chỉ/thói quen đã tả; không kết bằng đoạn điểm lại việc đang chờ (luật TT4).
// 1.27: giới hạn chữ GM viết khi tóm 48k → 64k; tóm xong ghi cỡ bài tóm (≈ Nk / 64k), quá 70% thì cảnh báo vàng; tóm hỏng thì lỗi ghi kèm cỡ bài.
// 1.26c: dòng [NHẮC] thêm câu lời và việc đệm của Hứa Thất An (luật TT3).
// 1.26b: Tóm tắt xong thêm tin ẩn "📌 Lần trước" ngay sau gói, lấy đúng phần Điểm dừng của mục [4.] (không gọi AI, không gửi cho GM).
// 1.26: mốc Tóm tắt 300k (chạy qua GGGateway/AI Studio, không còn trần 250k token/phút của gói API miễn phí); ô Context của app nên trên 320k, thấp hơn thì bộ đếm cảnh báo vàng.
// 1.25: nút Bật/Tắt tự đổi model trong hộp Model (localStorage dp_model_auto). Tắt thì không chọn model ưu tiên trước mỗi lượt, không đổi model hay gửi lại khi lỗi hết lượt/quá tải, không xoá tin lỗi, không quay lại model cũ.
// 1.24: lề phải 8px (cộng 12px app chừa cho thanh cuộn thì trông bằng lề trái 20px). Thẻ có lớp nạp: mỗi lần nạp, tải file DaiPhung_script.js trên Drive (chia sẻ bằng link) qua lối /proxy của app; bản mới hơn bản trong thẻ thì chạy bản đó, không tải được thì dùng bản đã tải lần trước hoặc bản trong thẻ.
// 1.23: lề trái 20px, lề phải 0px (người dùng chốt).
// 1.22: lề hai bên 10px (1.21 để 6px, người dùng thấy tràn quá).
// 1.21: lề chữ: khi ẩn avatar thì cột số tin/đồng hồ/token thành dòng chữ nhỏ ở góc dưới bên trái mỗi lượt, lề hai bên còn 6px, bỏ khoảng 30px chừa bên phải; lượt cuối chừa dải dưới cho hai nút vuốt.
// 1.20: OOC: cuối chat là tin người chơi thì viết câu trả lời mới kèm lời dặn; hộp OOC ghi rõ lượt sẽ bị viết lại; viết lại xong thì xoá bản cũ. Số gieo, dòng nhắc 💡 và lệnh OOC gắn vào cuối tin cuối của người chơi trong lời nhắc (tin hệ thống ở cuối dễ bị cổng API dồn lên đầu). Bỏ phần ẩn bộ đếm 100k và lượt quét hàng nút mỗi 3 giây.
// 1.19: thứ tự model mặc định Hydrogen → Argon → Neon → 3.8 Flash → 3.6 Flash → 3.1 Pro (ghi đè thứ tự cũ một lần) và là ưu tiên thật: mỗi lượt gen thật chọn model cao nhất trong danh sách chưa hết lượt hôm nay; báo lỗi và cảnh báo (của script lẫn của app) không tự mất, chạm mới tắt, tối đa 3 cái; nút Đọc bắt đầu từ đầu lượt GM đang chiếm nhiều màn hình nhất.
// 1.18: OOC làm lại. Sửa lượt trước: lệnh viết lại kèm bản cũ của lượt đó (app bỏ lượt đang viết lại khỏi lời nhắc nên trước đây GM viết lại mù), câu người chơi gõ không còn bị lưu thô; GM ghi đính chính đủ ngữ cảnh bằng dòng 正 trong 【暗记】, script giữ thành danh sách có số, gắn theo NPC, gửi kèm mọi lượt, lọc trùng, thay/xoá theo số. Chỉ ghi nhớ: lời dặn lưu kèm số Turn. Lưu ý kiểu cũ (không có Turn) được bỏ một lần.
// 1.17: hàng nút của script nằm trên một dòng, vuốt ngang; nút Đọc đọc từ đoạn đầu tiên đang hiện trên màn hình rồi đọc tiếp các lượt sau, đang đọc mà chạm vào đoạn nào thì nhảy sang đoạn đó; không đọc thì chạm tên riêng để mở khung thông tin (đóng bằng ✕).
// 1.16: nút Đọc: đọc lượt GM mới nhất bằng giọng hệ thống của app (speechSynthesis, trên Android là cầu nối TTS gốc của TauriTavern); chỉ đọc lời kể và bảng nhiệm vụ, bỏ 【暗记】, 💡, Mini-Status, 🔁; giọng và tốc độ lấy theo bảng TTS của app (nguồn System), không có thì lấy giọng tiếng Việt đầu tiên. Bấm lần nữa để dừng.
// 1.15: gói ký ức người chơi vừa dán chỉ được chép vào sổ và ẩn SAU KHI GM đã trả lời nó (trước đó có thể ẩn giữa lúc đang gửi); gói chèn lại dự phòng cũng mang dấu 【DP-GÓI】; lệnh tóm tắt không còn nhắc lệnh /save.
// 1.14: sửa ba lỗi: dòng [NHẮC] trước đây không được gửi khi dòng số gieo hợp lệ; đổi model tạm vì quá tải bị các lượt chạy thử (dry run) của app kéo ngược; thẻ không nạp được gói canon thì báo. Bỏ cảnh báo ô Context quá cao (chỉ đúng với API miễn phí).
// 1.13: gói canon không nằm trong phần mô tả thẻ nữa mà ở data.extensions.dp_canon; mỗi lượt script chèn nó thành tin người chơi đầu lịch sử chat (như tệp đính kèm trên AI Studio), đứng sau luật và gói ký ức; lúc Tóm tắt cũng bỏ dòng 💡.
// 1.12: gợi ý nằm trong khung gập 💡 Gợi ý (thẻ dựng <details>): lượt mới nhất mở sẵn, lượt cũ gập; người chơi gửi tin (bấm hay tự gõ) thì mọi khung tự gập; lượt cũ mở ra vẫn bấm chọn được.
// 1.11: nút gợi ý nằm ngay trong lượt GM mới nhất (bộ lọc hiển thị của thẻ đổi dòng 💡 thành nút .dp-goiy-btn; script bắt cú bấm rồi gửi nguyên câu); bỏ hàng nút cố định; dùng tạm model khác vì quá tải thì lần gen kế (kể cả gen lại, vuốt) quay về model cũ.
// 1.10: 3 nút gợi ý ở chỗ cố định ngay trên ô nhập (khung chat của TauriTavern không cho gắn nút vào tin); bấm là gửi nguyên câu gợi ý; dòng 💡 bị xoá khỏi lời nhắc ở mọi lượt (thẻ có thêm bộ lọc ẩn 💡 khỏi màn hình); dòng nhắc thêm vị trí Bảng nhiệm vụ.
// 1.9: nút 💡 đọc được cả khi GM in mỗi hướng một dòng; dòng nhắc 💡 ở cuối lời nhắc; bộ đếm ước tính tính cả mục luôn bật của sổ thế giới.
// 1.9: gom dòng 事 của 【暗记】 (luật GM v130) thành nhật ký 近事 trong sổ trí nhớ (60 việc gần nhất); bộ đếm chạm ngưỡng thì tự mở hộp Tóm tắt (Huỷ thì 20 tin sau hỏi lại).
// 1.8: tự đổi model chạy cả với nguồn Custom (proxy, giữ tiền tố như pg-); lỗi 503 quá tải thì đổi model cho riêng lượt đó; bắt cả lỗi app ghi thành tin [API Error].
// 1.8: gói ký ức tự chép vào sổ thế giới gắn chat (mục chung luôn bật, mỗi NPC một mục bật theo tên); tin gói trong chat được ẩn khỏi lời nhắc nên không bao giờ bị app cắt mất.
// 1.7: sổ trí nhớ NPC dựng từ gói ký ức + 【暗记】 (không gọi thêm AI), chỉ gửi hồ sơ người có mặt; bỏ 【暗记】, Mini-Status, 💡, 🔁 của lượt cũ khỏi lời nhắc; tự đổi model khi hết lượt; nút Trí nhớ, Model, Skip, OOC, GM.
// OOC: nút hoặc gõ !ooc → GM viết lại lượt trước thành một bản vuốt mới, lưu ý được nhớ lâu dài (chat_metadata.dp_notes); !note hoặc 'Chỉ ghi nhớ' → chỉ lưu.
// 1.6: ngưỡng hợp với gói API miễn phí của Gemini (mỗi phút tối đa 250k token đầu vào); nút bấm cho dòng 💡 Gợi ý.
// Tóm tắt chỉ chạy khi người chơi bấm nút "Tóm tắt" hoặc chạm bộ đếm. Không tự gọi AI.
// Bản 1.3 thêm: nút "Nhiệm vụ" (gom bảng nhiệm vụ GM đã in trong chat, không gọi AI) và dòng "Số gieo lượt này" dự phòng (số ngẫu nhiên thật ở cuối lời nhắc khi macro của thẻ chưa điền).
// Cách làm: bảo GM xuất SAVE BLOCK + hồ sơ, sao lưu cả chat, rồi thay TOÀN BỘ lịch sử bằng gói ký ức (không giữ lượt cũ nào, giống chuyển chat mới ở AI Studio).
(() => {
 'use strict';
 const HOST = (() => { try { return window.parent?.document ? window.parent : window; } catch { return window; } })();
 const ID = 'daiphung-tomtat';
 const BTN = 'Tóm tắt';
 const LIMIT = 800000;       // 1.80: 300k → 800k. Ngưỡng đổi đỏ của bộ đếm (token THẬT model nhận ở lượt kế); cửa sổ model 1.048.576, trừ bài tóm 64k và phần suy nghĩ
 const NEED_CTX = 820000;    // 1.80: ô Context của app nên từ mức này trở lên (mốc 800k + phần trả lời), thấp hơn thì app cắt lịch sử trước khi tới mốc
 const MAX_CTX = 240000;     // Context để cao hơn mức này thì lời nhắc có thể vượt 250k token và bị Google từ chối
 const RATIO = 1.45;         // tỷ lệ token thật / ước tính của app, đo trên ván Đại Phụng 3/12 (245k thật so với 168k ước tính); chỉ dùng khi chưa có số thật
 const KEEP_TURNS = 0;       // số lượt cuối giữ nguyên văn; 0 = xoá hết, chỉ còn gói ký ức
 const MIN_TURNS = 3;        // ít hơn chừng này lượt thì chưa cho tóm
 const SUMMARY_TOKENS = 64000;   // 1.27: 48k → 64k
 const getCtx = () => HOST.SillyTavern?.getContext?.() || SillyTavern.getContext();
 function configuredContextLimit(c) {
   const api=String(c.mainApi||'').toLowerCase();
   const chatCompletion=api==='openai'||api==='chat_completion'||api==='chat-completion';
   const n=Number(chatCompletion?c.chatCompletionSettings?.openai_max_context:c.maxContext);
   return Number.isFinite(n)&&n>0?Math.floor(n):0;
 }
 // 1.39: luật và canon tải từ kho GitHub (thư mục tauritavern), không còn dùng Google Doc.
 const SCRIPT_VER='1.95';
 let rulesFetched=false, canonFetched=false;
 const GH_BASE='https://raw.githubusercontent.com/ning16th3-ops/daiphung-userscripts/main/tauritavern/', RULES_FILE='luat.txt', RULES_CACHE='dp_rules_cache_v1';
 // 1.50: đường chính lỗi hoặc trả về thứ không dùng được thì thử jsDelivr; ghi lại đường đã dùng cho dòng tình trạng.
 const GH_ALT='https://cdn.jsdelivr.net/gh/ning16th3-ops/daiphung-userscripts@main/tauritavern/', ghVia={};
 async function fetchGh(name, ms, ok) {
   const ways=[[GH_BASE,'đường chính'],[GH_ALT,'jsDelivr']], nho=(()=>{ try { return JSON.parse(HOST.localStorage.getItem('dp_gh_via')||'{}')||{}; } catch { return {}; } })();
   if (nho[name]==='jsDelivr') ways.reverse();   // 1.62: thử trước đường lần trước chạy được
   for (const [base,via] of ways) {
     const ac=new AbortController(); const tm=setTimeout(()=>ac.abort(),ms||8000);
     try {
       const r=await HOST.fetch('/proxy/'+encodeURIComponent(base+name+'?t='+Date.now()),{signal:ac.signal,cache:'no-store'});
       if (r.ok) { let t=String(await r.text()); if (t.charCodeAt(0)===0xFEFF) t=t.slice(1); if (!ok || ok(t)) { ghVia[name]=via; if (nho[name]!==via) { nho[name]=via; try { HOST.localStorage.setItem('dp_gh_via',JSON.stringify(nho)); } catch {} } return t; } console.warn('[Đại Phụng] '+name+' qua '+via+' không dùng được'); }
       else console.warn('[Đại Phụng] tải '+name+' qua '+via+' không được (HTTP '+r.status+')');
     } catch (e) { console.warn('[Đại Phụng] tải '+name+' qua '+via+' lỗi', e); }
     finally { clearTimeout(tm); }
   }
   ghVia[name]='';
   return '';
 }

 const ttOf=s=>{ const m=String(s||'').slice(0,300).match(/GM v(\d+)-TT(\d+)/); return m ? [Number(m[1]),Number(m[2])] : null; };
 const ttNewer=(a,b)=>!!a && (!b || a[0]>b[0] || (a[0]===b[0] && a[1]>b[1]));
 let rulesOnline=(()=>{ try { const c=HOST.localStorage?.getItem(RULES_CACHE)||''; return ttOf(c) ? c : ''; } catch { return ''; } })();
 function decodeDocPage(raw) {
   let plain=String(raw||'');
   try { const doc=new DOMParser().parseFromString(plain,'text/html'); plain=doc.body?.textContent||plain; } catch {}
   plain=plain.replace(new RegExp('^'+String.fromCharCode(0xFEFF)),'').replace(new RegExp(String.fromCharCode(0xA0),'g'),' ');   // không viết chuỗi thoát kiểu backslash-u ở đây: công cụ sửa Google Doc tự giải chúng
   const i=plain.indexOf('"# '); if (i<0) return '';
   let j=i+1; for (; j<plain.length; j++) { const ch=plain[j]; if (ch==='\\') { j++; continue; } if (ch==='"') break; }
   if (j>=plain.length) return '';
   const s=JSON.parse(plain.slice(i,j+1)); return typeof s==='string' ? s : '';
 }
 async function loadRulesOnline() {
   try {
     if (typeof HOST.fetch!=='function') return;
     const txt=await fetchGh(RULES_FILE, 8000, t=>!!ttOf(t) && t.length>5000);
     if (ttOf(txt) && txt.length>5000) { rulesFetched=true; rulesOnline=txt; try { HOST.localStorage?.setItem(RULES_CACHE, txt); } catch {} }
     else console.warn('[Đại Phụng] không đọc được luật trên GitHub, dùng bản lưu hoặc luật trong thẻ');
   } catch (e) { console.warn('[Đại Phụng] tải luật từ GitHub lỗi', e); }
 }
 // Luật đang dùng cho lời nhắc: bản online nếu mới hơn luật trong thẻ, không thì luật trong thẻ.
 function activeRules(c) {
   const desc=String(c?.characters?.[c?.characterId]?.description||'');
   return (rulesOnline && ttNewer(ttOf(rulesOnline), ttOf(desc))) ? { text:rulesOnline, desc, online:true } : { text:desc, desc, online:false };
 }
 function rulesPrompt(data) {
   try {
     if (!data || !Array.isArray(data.chat)) return;
     const a=activeRules(getCtx()); if (!a.online || !a.desc) return;
     const d=a.desc, dt=d.trim();
     for (const m of data.chat) {
       if (!m || typeof m.content!=='string') continue;
       if (m.content.includes(d)) { m.content=m.content.replace(d,()=>a.text); return; }
       if (dt && m.content.includes(dt)) { m.content=m.content.replace(dt,()=>a.text.trim()); return; }
     }
     console.warn('[Đại Phụng] không tìm thấy đoạn luật của thẻ trong lời nhắc; giữ luật trong thẻ');
   } catch (e) { console.warn('[Đại Phụng luật online]', e); }
 }
 // Canon online: tệp canon.json ghi tên tệp gói canon đang dùng, dạng {dp:'tro', canon:'<tên tệp .txt>', v:<số bản, tăng mỗi lần sửa nội dung gói>, ten:'CN201-300', file:'<tên hiện trong lời nhắc>'}.
 const CANON_PTR='canon.json', CANON_CACHE='dp_canon_cache_v1';
 let canonOnline=(()=>{ try { const o=JSON.parse(HOST.localStorage?.getItem(CANON_CACHE)||'null'); return o && typeof o.text==='string' && o.text.length>10000 ? o : null; } catch { return null; } })();
 // Đọc một đối tượng JSON {"dp":"<loại>",...} nằm trong trang /mobilebasic của Doc.
 function decodeDocObject(raw, kind) {
   let plain=String(raw||'');
   try { const doc=new DOMParser().parseFromString(plain,'text/html'); plain=doc.body?.textContent||plain; } catch {}
   plain=plain.replace(new RegExp(String.fromCharCode(0xA0),'g'),' ');
   const i=plain.indexOf('{"dp":"'+kind+'"'); if (i<0) return null;
   for (let j=plain.lastIndexOf('}'); j>i; j=plain.lastIndexOf('}', j-1)) {
     try { const o=JSON.parse(plain.slice(i,j+1)); if (o && o.dp===kind) return o; } catch {}
   }
   return null;
 }
 async function loadCanonOnline() {
   try {
     if (typeof HOST.fetch!=='function') return;
     let ptr=null; try { ptr=JSON.parse(await fetchGh(CANON_PTR, 8000, t=>{ try { return JSON.parse(t).dp==='tro'; } catch { return false; } })); } catch {}
     if (!ptr || ptr.dp!=='tro' || !/^[\w.-]{5,80}\.txt$/.test(String(ptr.canon||''))) { console.warn('[Đại Phụng] không đọc được canon.json trên GitHub, dùng bản lưu hoặc canon trong thẻ'); return; }
     canonFetched=true;
     const banV=String(ptr.v??'');   // 1.93: số bản của gói
     if (canonOnline && canonOnline.id===ptr.canon && String(canonOnline.v??'')===banV) return;
     const text=await fetchGh(ptr.canon, 15000, t=>t.length>10000 && !/^\s*</.test(t));
     if (text.length>10000 && !/^\s*</.test(text)) {
       canonOnline={ id:ptr.canon, v:banV, ten:String(ptr.ten||''), file:String(ptr.file||ptr.canon), text };
       try { HOST.localStorage?.setItem(CANON_CACHE, JSON.stringify(canonOnline)); } catch {}
     } else console.warn('[Đại Phụng] tải gói canon '+ptr.canon+' không được, dùng bản lưu hoặc canon trong thẻ');
   } catch (e) { console.warn('[Đại Phụng] tải canon online lỗi', e); }
 }
 const STICKY={timeOut:0, extendedTimeOut:0, tapToDismiss:true, closeButton:true, preventDuplicates:true};
 const stickyLive=[];
 function stickyTrim(el){ try { if (el) stickyLive.push(el); for (let i=stickyLive.length-1;i>=0;i--) { const n=stickyLive[i] && (stickyLive[i][0]||stickyLive[i]); if (!n || !n.isConnected) stickyLive.splice(i,1); } while (stickyLive.length>3) { const old=stickyLive.shift(); try { const n=old[0]||old; n.remove(); } catch {} } } catch {} }
 // Báo lỗi và cảnh báo của cả app: không tự mất, chạm mới tắt.
 function stickyToasts(){
   try { const T=HOST.toastr; if (!T || T.__dpSticky===true || typeof T.error!=='function') return;
     for (const k of ['error','warning']) { const orig=T[k].bind(T); T[k]=(msg,title,opt)=>{ const el=orig(msg,title,Object.assign({},opt||{},STICKY)); setTimeout(()=>stickyTrim(el),30); if (k==='error' && title!=='Đại Phụng') setTimeout(()=>{ try { HOST.__dpGenError?.(0, String(title||'')+': '+String(msg||''), 'thông báo'); } catch {} },0); return el; }; }
     T.__dpSticky=true;
   } catch (e) { console.warn('[Đại Phụng thông báo]', e); }
 }
 const tell = (type, message, opt) => { try { const T=(()=>{ try { return HOST.toastr||toastr; } catch { return toastr; } })(); const sticky=(type==='error'||type==='warning'); const el=T[type](message, 'Đại Phụng', sticky?Object.assign({},opt||{},STICKY):opt); if (sticky && T.__dpSticky!==true) setTimeout(()=>stickyTrim(el),30); return el; } catch { console.log(message); } };
 const current = c => ({ id: String(c.chatId ?? c.getCurrentChatId?.() ?? ''), len: c.chat.length, tail: c.chat.at(-1)?.mes, character: c.characterId });
 const same = (a,b) => a.id===b.id && a.len===b.len && a.tail===b.tail && a.character===b.character;
 const isPacket = m => !!(m && m.extra && m.extra.dp_packet);

 const NL1=String.fromCharCode(10);

 // 1.80: bài tóm bị cắt vì quá dài → tự viết tiếp từ phần dang dở rồi ghép lại.
 const HET_GOI='=== HẾT GÓI ===';
 const HET_RE=/^[\s=*#`>]*HẾT GÓI[\s=*#`.]*$/mu, HET_RE_G=/^[\s=*#`>]*HẾT GÓI[\s=*#`.]*$/gmu;
 const MAX_LAN_VIET=4;       // một lần đầu + tối đa ba lần viết tiếp
 const NOI_NHO=8000;         // phần viết tiếp chỉ gồm mục cuối mà ngắn hơn mức này (token app đếm) thì không thể là bị cắt
 const KHOI_TEN=['HỒ SƠ NPC','HỒ SƠ HỨA THẤT AN','SAVE BLOCK NGUYÊN VĂN','HỒ SƠ CHUYỂN SINH'];
 const MUC_CUOI='[PHỤ LỤC - GM SECRET]';
 const baiDu=t=>HET_RE.test(String(t||''));
 const tenKhoi=l=>{ const k=String(l).trim().replace(/^[#*`>=\s]+|[#*`=:：\s]+$/gu,''); return KHOI_TEN.includes(k)?k:''; };
 const tenNpc=l=>{ const m=String(l).match(NPC_HEAD); return m ? m[1].split(/[|｜]/u)[0].replace(/[（(][^）)]*[）)]/gu,'').trim() : ''; };
 const tenMuc=l=>{ const t=String(l).trim(); if (t.startsWith(MUC_CUOI)) return MUC_CUOI; const m=t.match(/^\[([0-4])\.\s*[^\]\n]*\]/u); return m ? m[0] : ''; };
 // Các mốc (khối, hồ sơ từng NPC, mục của hồ sơ chuyển sinh) theo thứ tự xuất hiện trong bài.
 function mocBai(text){
   const L=String(text||'').split(NL1), seen=[]; let sauNpc=false, coSave=false;
   for (let i=0;i<L.length;i++){
     const k=tenKhoi(L[i]);
     if (k) { seen.push({i,kind:'khoi',name:k}); if (k!=='HỒ SƠ NPC') sauNpc=true; if (k==='SAVE BLOCK NGUYÊN VĂN'||k==='HỒ SƠ CHUYỂN SINH') coSave=true; continue; }
     if (/BẢNG TRẠNG THÁI/u.test(L[i])) { coSave=true; sauNpc=true; continue; }
     if (!sauNpc && NPC_HEAD.test(L[i])) { seen.push({i,kind:'npc',name:tenNpc(L[i])}); continue; }
     if (coSave) { const m=tenMuc(L[i]); if (m) seen.push({i,kind:'muc',name:m}); }
   }
   return { L, seen };
 }
 // Chỗ nối: mốc cuối cùng coi là dang dở, bỏ đi và viết lại từ đó. Không tìm được thì trả null.
 function diemNoi(text){
   const { L, seen }=mocBai(text); if (seen.length<2) return null;
   const cut=seen[seen.length-1], truoc=seen.slice(0,-1);
   const giu=L.slice(0,cut.i).join(NL1).replace(/\s+$/u,''); if (giu.length<200) return null;
   return { giu, kind:cut.kind, name:cut.name,
     khoi:truoc.filter(s=>s.kind==='khoi').map(s=>s.name), npc:truoc.filter(s=>s.kind==='npc').map(s=>s.name).filter(Boolean), muc:truoc.filter(s=>s.kind==='muc').map(s=>s.name) };
 }
 function lenhNoi(d, lan){
   let xong, tiep;
   if (d.kind==='npc') {
     xong='trong khối HỒ SƠ NPC đã có hồ sơ của: '+(d.npc.join('; ')||'(chưa ai)')+'.';
     tiep='in lại dòng tiêu đề === HỒ SƠ NPC ===, rồi hồ sơ của MỌI NPC còn lại, bắt đầu từ '+(d.name||'người kế tiếp')+'; sau đó các khối HỒ SƠ HỨA THẤT AN, SAVE BLOCK NGUYÊN VĂN, HỒ SƠ CHUYỂN SINH.';
   } else if (d.kind==='khoi') {
     const a=KHOI_TEN.slice(0,KHOI_TEN.indexOf(d.name));
     xong='các khối '+(a.join(', ')||'(chưa khối nào)')+'.';
     tiep='từ dòng tiêu đề === '+d.name+' === cho tới hết bài.';
   } else {
     xong='các khối HỒ SƠ NPC, HỒ SƠ HỨA THẤT AN, SAVE BLOCK NGUYÊN VĂN'+(d.muc.length?' và các mục '+d.muc.join(', ')+' của HỒ SƠ CHUYỂN SINH':'')+'.';
     tiep='từ mục '+d.name+' của HỒ SƠ CHUYỂN SINH cho tới hết bài; không in lại dòng tiêu đề === HỒ SƠ CHUYỂN SINH ===.';
   }
   return '[VIẾT TIẾP, LẦN '+lan+'] Bài tóm trước của chính lệnh trên bị cắt giữa chừng vì quá dài. Công cụ đã giữ phần viết xong. KHÔNG viết lại phần đã xong, không lời dẫn, giữ đúng định dạng của lệnh trên.'+NL1
     +'Đã xong: '+xong+NL1+'Viết tiếp: '+tiep+NL1+'Dòng cuối cùng ghi đúng: '+HET_GOI;
 }
 // Phần viết tiếp: bỏ mọi thứ đứng trước chỗ nối; trong khối NPC bỏ hồ sơ của người đã có.
 function catDau(them, d){
   let L=String(them||'').split(NL1);
   const a=L.findIndex(l=> d.kind==='npc' ? (tenKhoi(l)==='HỒ SƠ NPC'||NPC_HEAD.test(l)) : d.kind==='khoi' ? tenKhoi(l)===d.name : tenMuc(l).slice(0,3)===d.name.slice(0,3));
   if (a>0) L=L.slice(a);
   if (d.kind==='npc' && d.npc.length) {
     const co=new Set(d.npc), out=[]; let bo=false, sauNpc=false;
     for (const l of L) {
       const k=tenKhoi(l); if (k && k!=='HỒ SƠ NPC') sauNpc=true; if (/BẢNG TRẠNG THÁI/u.test(l)) sauNpc=true;
       if (sauNpc) { bo=false; out.push(l); continue; }
       if (NPC_HEAD.test(l)) bo=co.has(tenNpc(l));
       else if (k) bo=false;
       if (!bo) out.push(l);
     }
     L=out;
   }
   return L.join(NL1).replace(/^\s+/u,'');
 }
 // Gọi GM viết bài tóm; chưa có dòng kết thì gọi viết tiếp. Trả { text, lan }.
 async function vietBaiTom(c, version, hasOld, bao){
   const goc=buildCommand(version, hasOld);
   let acc=String(await askGM(c, goc)||''), lan=1;
   while (!baiDu(acc)) {
     const d=diemNoi(acc); if (!d) break;                    // không có chỗ nối: để bước đọc bài báo lỗi như cũ
     if (lan>=MAX_LAN_VIET) throw Error('Bài tóm vẫn bị cắt sau '+lan+' lần viết.');
     lan++; try { bao && bao(lan); } catch {}
     const them=String(await askGM(c, goc+NL1+NL1+lenhNoi(d, lan))||'');
     if (!them.trim()) throw Error('Lần viết tiếp thứ '+lan+' trả về rỗng.');
     acc=d.giu+NL1+catDau(them, d);
     if (!baiDu(acc) && d.name===MUC_CUOI && await sizeOf(c, them)<NOI_NHO) break;   // chỉ viết lại mục cuối, ngắn: GM quên dòng kết chứ không phải bị cắt
   }
   return { text:acc, lan };
 }
 function buildCommand(version, hasOld) {
     return `[LỆNH HỆ THỐNG: CƠ SỞ DỮ LIỆU THIÊN CƠ — LƯU VÀ TÓM MỘT LẦN]
Đây là lệnh quản trị của công cụ lưu ký ức: không kể truyện, không tăng Turn, không in Mini-Status, 【暗记】 hay Bảng Nhiệm vụ ngoài SAVE BLOCK. Sau lệnh này lịch sử cũ sẽ bị dọn, chỉ còn gói sắp xuất và vài lượt cuối, nên gói phải tự đủ.

XUẤT ĐÚNG BỐN KHỐI, theo đúng thứ tự và đúng bốn dòng tiêu đề sau, mỗi khối trong một code block, không lời dẫn.
MỖI ĐIỀU CHỈ NẰM Ở MỘT KHỐI: điều về một NPC → hồ sơ NPC đó; mọi điều khác người chơi đã dặn hay đã sửa, thói quen đã giao, sự thật về Hứa Thất An → HỒ SƠ HỨA THẤT AN. SAVE BLOCK và HỒ SƠ CHUYỂN SINH không nhắc lại điều nào trong khối HỒ SƠ HỨA THẤT AN.

=== HỒ SƠ NPC ===
Viết khối này TRƯỚC. Mỗi NPC đã tiếp xúc một hồ sơ, gom MỌI điều liên quan tới người đó trong cả ván, theo đúng các dòng sau; dòng nào không có dữ kiện thì ghi KHÔNG RÕ:
NPC: Tên Hán-Việt (中文名) | Gọi là: tên khác nếu có
Tóm lược: một dòng, tối đa 3 câu: là ai, quan hệ hiện tại với Hứa Thất An, điều GM không được quên về người này (vật đã trao nhận, lời hứa, món nợ, bí mật chung).
Nhận dạng: ngoại hình, thân phận; NPC do ván tự tạo thì ghi thêm (tự tạo).
Tính cách và giọng: tính cách, cách nói đã thể hiện.
Xưng hô: hai chiều.
Quan hệ: hiện tại, sự kiện làm đổi quan hệ; lời hứa, món nợ, lịch hẹn, cam kết còn hiệu lực giữa người này và Hứa Thất An (kèm hạn nếu có).
Việc đã xảy ra: mỗi việc một dòng dạng - D160: việc gì, diễn ra thế nào, hai bên đã nói gì đáng nhớ, kết quả; gồm việc người này làm với Hứa Thất An và Hứa Thất An làm với họ.
Biết gì: biết gì / KHÔNG biết gì / hiểu sai gì và nguồn (tận mắt thấy hay ai kể); biết bí mật nào của Hứa Thất An, có biết tu vi thật của hắn không.
Tình trạng: tình trạng và vị trí cuối biết; điểm đã lệch khỏi nguyên tác.
Dòng NPC: chỉ có tên và tên gọi khác, không viết gì thêm trên dòng đó. Việc dính tới nhiều người ghi chi tiết ở người chính, người kia một dòng nhắc. NPC đã chết hoặc chỉ thoáng qua: dòng NPC: và dòng Tóm lược là đủ. Thái độ thật và ý định giấu kín ghi ở GM SECRET.
Dòng có [tên NPC] ở mục Hồ sơ Hứa Thất An của sổ trí nhớ là điều người chơi đã sửa về NPC đó: viết vào hồ sơ người đó, coi là đúng.

=== HỒ SƠ HỨA THẤT AN ===
Danh sách ĐẦY ĐỦ sau khi gộp; công cụ sẽ THAY danh sách cũ bằng đúng các dòng này. Nguồn: mục Hồ sơ Hứa Thất An trong sổ trí nhớ, cộng mọi lời dặn ngoài vai (cách chơi, cách viết, luật riêng của ván, giá cả đã đặt), thói quen đã giao (việc Hứa Thất An làm đều đặn theo lời người chơi), điều người chơi đã sửa không gắn với NPC nào, và sự thật về Hứa Thất An (nhận dạng; cách hành xử; kiến thức thế giới cũ đã đem ra dùng; tu vi đang cho người ngoài thấy) còn rải trong gói ký ức cũ và lịch sử. Dòng có [tên NPC] thì đã vào hồ sơ NPC, không ghi lại ở đây. Mỗi điều một dòng, một câu ngắn, viết tiếng Việt; các dòng trùng ý gộp thành MỘT dòng; bỏ điều đã hết hiệu lực. Không có thì ghi: không

=== SAVE BLOCK NGUYÊN VĂN ===
SAVE BLOCK đầy đủ tại đúng thời điểm này, theo đúng mẫu SAVE BLOCK của gói ký ức đang có (dòng tiêu đề có chữ BẢNG TRẠNG THÁI): giữ đúng số liệu, vật phẩm, thời gian, trạng thái, không tự tiến diễn truyện. Ghi đủ mọi dòng của mẫu, kể cả ô 📖 (ngày D, ngày mốc cuối, tên gói canon), Nhiệm vụ đang mở (kèm nguyên văn dòng ✔ 成…｜败… của nó nếu có), Tạo Hóa Đan và 【GM笔记】 bản mới nhất. Riêng ba dòng sau: dòng Quan hệ BỎ, không ghi (danh sách NPC đã ở khối HỒ SƠ NPC); dòng Cảnh hiện tại chỉ ghi nơi chốn và những ai đang có mặt (diễn biến đang dở ghi ở Điểm dừng của mục [4.]); dòng Lưu ý ngoài vai và thói quen đã giao ghi đúng chữ: (công cụ giữ ở sổ trí nhớ, mục Hồ sơ Hứa Thất An).

=== HỒ SƠ CHUYỂN SINH ===
Hồ sơ lũy kế, Bản ${version}. ${hasOld ? 'Gộp hồ sơ cũ ở đầu chat với mọi diễn biến sau nó; bản mới thay hoàn toàn bản cũ, dữ kiện cũ chỉ bỏ khi đã bị thay thế hoặc đã khép lại không còn hậu quả.' : 'Lập từ toàn bộ lịch sử ván.'}

NGUỒN VÀ ĐỘ CHÍNH XÁC
- Chỉ ghi điều đã xác lập TRONG VÁN; ghi rõ tin đồn, suy đoán và KHÔNG RÕ. Không biến dự định thành việc đã làm. Lượt đã được /ooc viết lại thì chỉ tính bản viết lại.
- Không chép nội dung 【原著骨架】 hay 【破境表】 vào hồ sơ (chúng luôn có sẵn); chỉ ghi chỗ ván đã lệch khỏi canon.
- Trả lời của /xet, /qs, /nv, /gm, /canon (hoặc dạng !xet, !qs…) là ngoài lượt, KHÔNG phải sự kiện. Nhiệm vụ chưa làm là HÀNH ĐỘNG CHƯA XẢY RA.
- MỖI DỮ KIỆN CHỈ GHI Ở MỘT CHỖ, đúng mục của nó; mục khác chỉ nhắc tên, không viết lại.
- Đã có trong SAVE BLOCK thì hồ sơ KHÔNG chép lại: ngày D, Turn, gói canon, chỉ số, tiền, hành trang, Tạo Hóa Đan, Nhiệm vụ đang mở và hạn của nó, vật chứng, các tuyến 线 và 【GM笔记】.
- Đã có ở khối HỒ SƠ NPC thì SAVE BLOCK và các mục [0.] đến [4.] KHÔNG viết lại: việc đã xảy ra với từng người, lời hứa, món nợ, cam kết, ai biết bí mật gì.
- Không ép số chữ. Dùng dung lượng cho dữ kiện độc nhất, NPC, điều chưa giải quyết và điểm dừng; NPC ít hoạt động vẫn giữ hồ sơ ngắn đủ nhận ra.
- Hồ sơ viết tiếng Việt, tên riêng Hán-Việt, giờ và số đo theo đơn vị hiện đại. Chữ Hán chỉ dùng ở tên trong ngoặc của dòng NPC: và trong GM SECRET.
- Hồ sơ mỗi NPC và các mục khác phải khớp mọi dòng ở mục Hồ sơ Hứa Thất An trong sổ trí nhớ; viết gộp vào hồ sơ, không chép thành phần riêng.

CẤU TRÚC BẮT BUỘC
[0. TỔNG QUAN]
Phiên bản Hồ sơ: Bản ${version}
Cục diện đang hoạt động, hai ba câu.

[1. THẾ LỰC VÀ DANH TÍNH]
Thân phận, chức vụ, quyền tiếp cận của Hứa Thất An; danh tiếng và quan hệ với từng PHE (không viết về từng người); nơi ở, nơi còn hữu dụng và địa điểm tự đặt trong ván.

[2. HỒ SƠ NHÂN VẬT]
Hồ sơ Hứa Thất An đã ở khối HỒ SƠ HỨA THẤT AN, hồ sơ NPC đã ở khối HỒ SƠ NPC; không viết lại ở mục này.

[3. DÒNG THỜI GIAN]
Mỗi mốc một đoạn, dạng [ngày D/Turn]: việc ĐÃ DIỄN RA, ai làm gì, vì sao, diễn biến chính -> kết quả và hậu quả còn lại. Chi tiết gắn với một NPC đã nằm ở hồ sơ người đó, không kể lại. Ghi rõ chỗ ván đã lệch khỏi nguyên tác.

[4. VIỆC CÒN TREO VÀ ĐIỂM DỪNG]
Việc còn treo KHÔNG gắn với một NPC cụ thể và không phải nhiệm vụ: việc gì, hạn hoặc điều kiện kích hoạt, đã làm tới đâu; không có thì ghi không. Điểm dừng: ai ở đâu, đang làm gì, câu thoại hoặc hành động cuối để nối mạch, đang chờ ai đáp.

[PHỤ LỤC - GM SECRET]
仅用中文记录本局已确认的秘密：各人物最新的真实意图（意）、已知何事与起疑程度（知，疑一至疑五）、仍有效的底与伏、知情者、状态和触发条件。存档笔记里已有的「线」不必重复。日序写「第×日」，数字用汉字，不得出现越南语或拉丁字母。不得编造动机或未来发展，不得抄录正典中本局尚未触发的内容。没有则写“无已确认资料”。

RÀ SOÁT TRƯỚC KHI XUẤT: mỗi NPC đủ lời hứa, nợ, bí mật của người đó; điểm dừng đủ để nối mạch; không dữ kiện nào bị viết ở hai chỗ. Thiếu nguồn thì ghi 'KHÔNG RÕ', không tự bịa.

KẾT BÀI: viết xong mục GM SECRET thì xuống dòng và ghi đúng một dòng: ${HET_GOI} (công cụ dựa vào dòng này để biết bài không bị cắt).`;
 }

 // 1.52: dòng dạng "[Tên]｜câu", "Tên｜câu" hay "[Tên] câu" → {name, t}.
 function tachTen(t) {
   t = String(t||'').trim(); let m = t.match(/^\[([^\]\n]{1,40})\]\s*[｜|:：]?\s*(.+)$/u);
   if (m) return { name: m[1].trim(), t: m[2].trim() };
   const k = t.search(/[｜|]/u); if (k > 0 && k <= 40) return { name: t.slice(0, k).trim(), t: t.slice(k + 1).trim() };
   return { name: '', t };
 }
 function parseResult(text) {
     let plain = String(text).replace(/^[ \t]*```[^\n]*$/gm, '').replace(HET_RE_G, '').trim();
     // 1.42: khối LỜI DẶN được rút ra trước, đứng ở đâu cũng nhận, tiêu đề có thêm dấu #, *, = hay không cũng nhận.
     const hdrOf = l => { const k = String(l).trim().replace(/^[#*`>=\s]+|[#*`=:：\s]+$/gu, ''); return /^(LỜI DẶN|ĐÍNH CHÍNH|HỒ SƠ HỨA THẤT AN|HỒ SƠ NPC|SAVE BLOCK NGUYÊN VĂN|HỒ SƠ CHUYỂN SINH)$/u.test(k) ? k : ''; };
     const pull = name => { const L = plain.split(NL1), a = L.findIndex(l => hdrOf(l) === name); if (a < 0) return null;
       let b = a + 1; while (b < L.length && !hdrOf(L[b]) && !/BẢNG TRẠNG THÁI/u.test(L[b]) && !/^\s*\[0\./u.test(L[b]) && !NPC_HEAD.test(L[b])) b++;
       const out = L.slice(a + 1, b); L.splice(a, b - a); plain = L.join(NL1); return out; };
     const danRaw = pull('LỜI DẶN'), chinhRaw = pull('ĐÍNH CHÍNH'), htaRaw = pull('HỒ SƠ HỨA THẤT AN'), danLines = danRaw || [];
     const KHONG = /^(không( có)?|chưa có|无)[.。]?$/iu;
     const chinh = (chinhRaw || []).map(l => l.trim().replace(/^(?:[-–•*]|\d+[.)]|#\d+[:.)]?)\s*/u, '').trim()).filter(t => t.length >= 8 && !KHONG.test(t) && !/^Danh sách ĐẦY ĐỦ/iu.test(t)).map(tachTen).filter(e => e.t.length >= 6);
     const mSave = plain.match(/^.*BẢNG TRẠNG THÁI.*$/mu);
     const iD = plain.indexOf('[0.');
     if (!mSave) throw new Error('Không thấy SAVE BLOCK (thiếu dòng tiêu đề bảng trạng thái).');
     if (iD < 0) throw new Error('Không thấy hồ sơ (thiếu mục [0.).');
     if (iD < mSave.index) throw new Error('Hồ sơ đứng trước SAVE BLOCK, sai thứ tự.');
     const save = plain.slice(mSave.index, iD).replace(/\n[^\n]*HỒ SƠ CHUYỂN SINH[\s\S]*$/u, '').trim();
     let dossier = plain.slice(iD).trim();
     // 1.37: khối HỒ SƠ NPC viết trước được ghép vào cuối mục [2.]; hồ sơ NPC lỡ viết lại trong mục [2.] thì bỏ.
     const leadLines = plain.slice(0, mSave.index).split(NL1).filter(l => !hdrOf(l));
     const notes = danLines.map(l => l.trim().replace(/^(?:[-–•*]|\d+[.)])\s*/u, '').trim()).filter(t => t.length >= 8 && !/^(không( có)?|chưa có|无)[.。]?$/iu.test(t) && !/^(Lời dặn (ngoài vai|và thói quen) chỉ ghi ở khối này|Danh sách ĐẦY ĐỦ)/iu.test(t));
     const k0 = leadLines.findIndex(l => NPC_HEAD.test(l));
     if (k0 >= 0) {
       const npcBlock = leadLines.slice(k0).join(NL1).trim(), dl = dossier.split(NL1);
       const a2 = dl.findIndex(l => l.trim().startsWith(SEC2));
       if (a2 >= 0) {
         let e2 = dl.findIndex((l, i) => i > a2 && /^[[](?:[0-9]+[.]|PHỤ LỤC)/u.test(l.trim())); if (e2 < 0) e2 = dl.length;
         let c2 = dl.findIndex((l, i) => i > a2 && i < e2 && NPC_HEAD.test(l)); if (c2 < 0) c2 = e2;
         while (c2 > a2 + 1 && !dl[c2 - 1].trim()) c2--;
         dossier = [...dl.slice(0, c2), npcBlock, '', ...dl.slice(e2)].join(NL1);
       }
     }
     if (save.length < 200) throw new Error('SAVE BLOCK quá ngắn (' + save.length + ' ký tự).');
     const missing = ['[0.', '[1.', '[2.', '[3.', '[4.', 'GM SECRET'].filter(k => !dossier.includes(k));
     if (missing.length) throw new Error('Hồ sơ thiếu mục: ' + missing.join(', '));
     if (dossier.length < 800) throw new Error('Hồ sơ quá ngắn (' + dossier.length + ' ký tự), có thể bị cắt giữa chừng.');
     if (!/\[PHỤ LỤC - GM SECRET\][\s\S]{10,}/u.test(dossier)) throw new Error('Mục GM SECRET trống, có thể bị cắt giữa chừng.');
     const hta = (htaRaw || []).map(l => l.trim().replace(/^(?:[-–•*]|\d+[.)]|#\d+[:.)]?)\s*/u, '').trim()).filter(t => t.length >= 6 && !KHONG.test(t) && !/^Danh sách ĐẦY ĐỦ/iu.test(t)).map(tachTen).filter(e => e.t.length >= 6);
     return { save, dossier, notes, chinh, hta, hasDan: !!danRaw, hasChinh: !!chinhRaw, hasHta: !!htaRaw };
 }

 // 1.26b: lấy phần "Điểm dừng" trong mục [4.] của hồ sơ để hiện cho người chơi sau khi tóm.
 // 1.27: cỡ một đoạn chữ theo token (dùng bộ đếm của app, không có thì ước lượng).
 async function sizeOf(c, text) { const s=String(text||''); try { const n=await c.getTokenCountAsync(s); if (Number.isFinite(n) && n>0) return n; } catch {} return Math.round(s.length/3); }
 function stopPoint(dossier) {
   const d=String(dossier||'');
   const a=d.search(/\[4\.[^\]\n]*\]/u); if (a<0) return '';
   let sec=d.slice(a).replace(/^\[4\.[^\]\n]*\]\s*/u,'');
   const b=sec.search(/\n[ \t]*\[(?:5\.|PHỤ LỤC)/u); if (b>=0) sec=sec.slice(0,b);
   sec=sec.trim();
   const k=sec.search(/Điểm dừng\s*[:：]?/u);
   let out=k>=0 ? sec.slice(k).replace(/^Điểm dừng\s*[:：]?\s*/u,'') : sec;
   out=out.trim();
   if (out.length>1500) out=out.slice(0,1500).replace(/\s+\S*$/u,'')+'…';
   return out;
 }
 function buildPacket(parsed, version, keptCount) {
     return `[LỆNH HỆ THỐNG: KHÔI PHỤC TIẾN TRÌNH] Gói ký ức Bản ${version} của ván Đại Phụng Đả Canh Nhân, đã nạp sẵn, không cần xác nhận lại. Chỉ số, ngày D, Nhiệm vụ đang mở, Tạo Hóa Đan và 【GM笔记】 dùng SAVE BLOCK; quan hệ, xưng hô và tri thức dùng hồ sơ NPC; GM SECRET nhập lại vào 暗记 (意, 知, 底, 伏). Giữ ranh giới thông tin từng nhân vật. Luật GM, gói canon 【原著骨架】 và bảng 【破境表】 đã có sẵn trong lời nhắc. ${keptCount > 0 ? keptCount + ' tin ngay sau gói này là các lượt cuối cùng TRƯỚC thời điểm lưu, chép nguyên văn để nối mạch; trạng thái trong SAVE BLOCK đã tính tới hết các lượt đó, không cộng lại lần nữa.' : 'Sau gói này không còn lượt cũ nào: nối mạch theo Điểm dừng ở mục 4 của hồ sơ, chờ người chơi ra hành động kế tiếp.'} Lượt truyện kế tiếp mang Turn = Turn trong SAVE BLOCK + 1. Không diễn lại lịch sử, không tự tua thời gian.

=== SAVE BLOCK NGUYÊN VĂN ===
\`\`\`
${parsed.save}
\`\`\`

=== HỒ SƠ CHUYỂN SINH ===
\`\`\`
${parsed.dossier}
\`\`\``;
 }


 // Chỗ bắt đầu giữ lại: lùi từ cuối, đếm đủ số lượt (mỗi lượt mở bằng tin của người chơi).
 function keepStart(chat, turns) {
   let seen = 0;
   for (let i = chat.length - 1; i >= 0; i--) { if (chat[i].is_user && !isPacket(chat[i])) { seen++; if (seen >= turns) return i; } }
   return -1;
 }
 const headers = c => ({...c.getRequestHeaders(), 'Content-Type':'application/json'});
 async function backup(c,snapshot) {
   const name=String(c.chatId || c.getCurrentChatId?.() || 'daiphung')+'-saoluu-'+Date.now();
   const char=c.characters[c.characterId];
   if(!char?.avatar) throw Error('Không lấy được thẻ nhân vật để sao lưu.');
   const base={avatar_url:char.avatar};
   const full=[{chat_metadata:{...c.chatMetadata},user_name:c.name1||'user',character_name:char.name||''},...snapshot];
   const save=await HOST.fetch('/api/chats/save',{method:'POST',headers:headers(c),body:JSON.stringify({...base,ch_name:char.name,file_name:name,chat:full})});
   if(!save.ok) throw Error('Lưu bản sao lưu thất bại: HTTP '+save.status);
   const verify=await HOST.fetch('/api/chats/get',{method:'POST',headers:headers(c),body:JSON.stringify({...base,file_name:name})});
   if(!verify.ok) throw Error('Không đọc lại được bản sao lưu.');
   const data=await verify.json();
   if(!Array.isArray(data)||data.length!==full.length||data[1]?.mes!==snapshot[0]?.mes||data.at(-1)?.mes!==snapshot.at(-1)?.mes)
     throw Error('Nội dung bản sao lưu không khớp. Giữ nguyên chat.');
   return name;
 }
 async function saveAndVerify(c,expected) {
   await c.saveChat();
   const char=c.characters[c.characterId];
   const res=await HOST.fetch('/api/chats/get',{method:'POST',headers:headers(c),body:JSON.stringify({avatar_url:char.avatar,file_name:String(c.chatId)})});
   if(!res.ok) throw Error('Không xác nhận được chat sau khi lưu.');
   const stored=await res.json();
   if(!Array.isArray(stored)||stored.length!==expected.length+1||stored[1]?.mes!==expected[0]?.mes||stored.at(-1)?.mes!==expected.at(-1)?.mes)
     throw Error('Xác minh lưu chat không thành công.');
 }
 async function askGM(c, command) {
   if (typeof c.generateQuietPrompt === 'function')
     return await c.generateQuietPrompt({ quietPrompt: command, responseLength: SUMMARY_TOKENS, removeReasoning: true });
   if (typeof generate === 'function') return await generate({ user_input: command, should_silence: true });
   throw Error('Ứng dụng không có hàm gọi AI nền (generateQuietPrompt).');
 }
 let busy=false, lastRaw='', compacting=false;
 // 1.62: thông báo lúc tóm tắt đếm giây và ghi bước đang làm.
 function tienTrinh(note){
   const t0=Date.now(); let buoc='đang gửi';
   const el=()=>{ try { const n=note && (note[0]||note); return n && n.querySelector ? (n.querySelector('.toast-message')||n) : null; } catch { return null; } };
   const ve=()=>{ const e=el(); if (e) e.textContent='Đang tóm, đừng gửi tin cho tới khi xong… '+Math.round((Date.now()-t0)/1000)+' giây · '+buoc; };
   const iv=setInterval(ve,1000); ve();
   return { set:b=>{ buoc=b; ve(); }, stop:()=>clearInterval(iv) };
 }
 async function compact() {
   if(busy) return;
   const c=getCtx();
   migrateSec5(); migrateLuuY();
   if(!c.chatId || c.groupId){tell('warning','Chỉ hỗ trợ chat đơn đã mở, không áp dụng chat nhóm.');return;}
   const userTurns=c.chat.filter(m=>m.is_user&&!isPacket(m)).length;
   if(userTurns<Math.max(MIN_TURNS,KEEP_TURNS+1)){tell('info','Chat mới có '+userTurns+' lượt, chưa cần tóm tắt.');return;}
   const from=KEEP_TURNS>0?keepStart(c.chat,KEEP_TURNS):c.chat.length;
   busy=true;
   const old=c.chat.find(isPacket), version=(old && Number(old.extra.dp_version) || 0)+1;
   const mark=current(c), oldChat=c.chat.slice(), oldBackup=c.chatMetadata?.dp_backup;
   let note, tt=null;
   try {
     const confirmed=await c.callGenericPopup(
       '<b>Tóm tắt ván Đại Phụng?</b><p>GM sẽ lưu và tóm toàn bộ ván (mất vài phút, có tốn token). Chat được sao lưu đầy đủ, rồi <b>toàn bộ lịch sử</b> được thay bằng gói ký ức Bản '+version+(KEEP_TURNS>0?' cùng '+KEEP_TURNS+' lượt gần nhất':', không giữ lượt cũ nào')+'. Nếu không hoàn tất, chat giữ nguyên.</p>',
       c.POPUP_TYPE.CONFIRM, null, {okButton:'Đồng ý, tóm tắt',cancelButton:'Hủy'});
     if(confirmed!==true && confirmed!==1) return;
     if(!same(mark,current(getCtx())))throw Error('Chat đã thay đổi khi xác nhận; hãy thao tác lại.');
     note=tell('info','Đang tóm, đừng gửi tin cho tới khi xong…',{timeOut:0,extendedTimeOut:0}); tt=tienTrinh(note); tt.set('đang chờ AI viết');
     compacting=true; lastRaw='';
     let soLan=1;
     try { const kq=await vietBaiTom(c, version, !!old, n=>tt.set('bài dài, đang viết tiếp lần '+n)); lastRaw=kq.text; soLan=kq.lan; } finally { compacting=false; }
     const parsed=parseResult(lastRaw);
     { const lv=takeLuuY(parsed.save), ld=takeLuuY(parsed.dossier); const s5=cutSec5(ld.text), ng=cutNguoiChoi(s5.text); parsed.save=cutQuanHe(lv.text); parsed.dossier=ng.text; parsed.extraHta=ng.items; parsed.extra=[...lv.items, ...ld.items, ...s5.items]; }
     if(!same(mark,current(getCtx())))throw Error('Chat thay đổi khi GM đang tóm; giữ nguyên lịch sử.');
     tt.set('đang dựng gói'); const backupId=await backup(c,oldChat);
     if(!same(mark,current(getCtx())))throw Error('Chat thay đổi khi sao lưu.');
     const kept=oldChat.slice(from).filter(m=>!isPacket(m));
     const stamp=c.humanizedDateTime ? c.humanizedDateTime() : new Date().toISOString();
     const packet={ name:'Ký ức', is_user:false, is_system:false, send_date:stamp, mes:buildPacket(parsed, version, kept.length),
       extra:{ type:'narrator', dp_packet:true, dp_version:version } };
     c.chatMetadata.dp_backup=backupId;
     const stop=stopPoint(parsed.dossier);
     const recap=stop ? { name:'Lần trước', is_user:false, is_system:true, send_date:stamp, mes:'📌 **Lần trước** (trích điểm dừng trong gói ký ức, GM không đọc tin này)\n\n'+stop,
       extra:{ type:'narrator', dp_recap:true, dp_version:version } } : null;
     c.chat.splice(0,c.chat.length,packet,...(recap?[recap]:[]),...kept);
     tt.set('đang lưu');
     try { await saveAndVerify(c,c.chat); }
     catch(err) {
       c.chat.splice(0,c.chat.length,...oldChat);
       if(oldBackup===undefined) delete c.chatMetadata.dp_backup; else c.chatMetadata.dp_backup=oldBackup;
       try { await c.saveChat(); } catch {}
       throw err;
     }
     await c.reloadCurrentChat();
     const sz=await sizeOf(c,lastRaw);
     try { const cx=getCtx(), m2=buildMemory(cx.chat), kq=thayDanhSach(parsed, parsed.extra, m2); if (m2.packetIndex>=0) cx.chatMetadata.dp_luuy_moved=fnv(takeLuuY(cx.chat[m2.packetIndex].mes).items.join('|')); cx.chatMetadata.dp_gop_v=3; if (m2.packetIndex>=0) cx.chatMetadata.dp_hta_moved=fnv(cutNguoiChoi(cx.chat[m2.packetIndex].mes).items.join('|')); if (kq) tell('info','Đã gộp danh sách ở nút Trí nhớ. '+kq+'.',{timeOut:12000}); } catch (e) { console.warn('[Đại Phụng gộp danh sách]', e); }
     tell('success','Đã dọn: chat chỉ còn gói ký ức Bản '+version+(kept.length?' + '+kept.length+' tin cuối':'')+'. Bản sao lưu: '+backupId+'. Bài tóm ≈ '+Math.round(sz/1000)+'k token'+(soLan>1?', GM viết làm '+soLan+' lần vì dài.':' (mỗi lần viết tối đa '+Math.round(SUMMARY_TOKENS/1000)+'k).'));
   } catch(err) {
     console.error('[Đại Phụng tóm tắt]',err);
     let szNote=''; try { if (lastRaw) { const sz=await sizeOf(getCtx(),lastRaw); szNote=' (bài GM viết ≈ '+Math.round(sz/1000)+'k / '+Math.round(SUMMARY_TOKENS/1000)+'k token'+(sz>0.9*SUMMARY_TOKENS?', có thể bị cắt vì chạm giới hạn':'')+')'; } } catch {}
     tell('error','Chưa dọn gì, chat còn nguyên. Lỗi: '+String(err?.message||err)+szNote,{timeOut:15000});
   } finally { try { tt?.stop(); } catch {} try { if(note) toastr.clear(note); } catch {} busy=false; updateCounter(); }
 }

 // ---- Nút "Nhiệm vụ": gom các bảng nhiệm vụ GM đã in trong chat. Không gọi AI, không sửa chat. ----
 const BTN_NV = 'Nhiệm vụ';
 const tidy = s => String(s||'').replace(/[*_`]+/g,'').replace(/\s+/g,' ').trim();
 const normGoal = s => tidy(s).replace(/^[▸⭐\s:：-]+/u,'').replace(/[\s.。]+$/u,'').toLowerCase();
 const esc = s => String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
 const QUEST_RE = /(?:📋\s*NHIỆM VỤ[:：]?\s*(?:▸\s*)?|▸\s*)([^▸📍]*?)\s*📍([^▸⏰]*)⏰([^▸🎁]*)🎁([^\n]*)(?:\n[ \t]*(?:[✔☑]\uFE0F?|✅(?=[ \t]*(?:Xong khi|成)))[ \t]*([^\n]*))?/gu;   // 1.76: dòng ✔ ngay dưới dòng thưởng; 1.79: dòng ✔ là điều kiện xong/hỏng GM viết chữ Hán (luật TT34), không hiện cho người chơi
 const CLOSE_RE = /(✅|❌|⛔)\s*(Xong|Hỏng|Huỷ|Hủy)\s*[:：]\s*([\s\S]*?)(?=\n\s*\n|\n\s*(?:✅|❌|⛔|📋|▸|\[)|$)/gu;
 const STATUS_RE = /\[\s*☯(?:[\s\S]*?🔄\s*\d+\s*\]|[^\]]*\])/gu;
 function readQuests(chat) {
   let open = [], loose = [], packetLine = '', status = '';
   let lastPacket = -1; chat.forEach((m,i) => { if (isPacket(m)) lastPacket = i; });
   for (let i = Math.max(lastPacket,0); i < chat.length; i++) {
     const m = chat[i]; if (!m || m.is_user) continue;
     const text = String(m.mes||'').normalize('NFC');
     if (isPacket(m)) { const k = text.match(/^[ \t]*Thế giới:[ \t]*(.*)$/mu); packetLine = k ? tidy(k[1].split(/\s\|\s/)[0]) : ''; continue; }
     const st = [...text.matchAll(STATUS_RE)].pop(); if (st) status = st[0];
     const turn = (st && st[0].match(/🔄\s*(\d+)/u) || [])[1] || '';
     for (const c of text.matchAll(CLOSE_RE)) {
       const goal = normGoal(c[3].replace(/\(\s*\+[^)]*\)\s*$/u,''));
       if (!goal) continue;
       let k = open.findIndex(q => q.key === goal);
       if (k < 0) k = open.findIndex(q => Math.min(q.key.length, goal.length) >= 8 && (q.key.includes(goal) || goal.includes(q.key)));
       if (k < 0 && open.length === 1) k = 0;
       if (k >= 0) open.splice(k,1); else loose.push(c[1] + ' ' + c[2] + ': ' + tidy(c[3]));
     }
     for (const q of text.matchAll(QUEST_RE)) {
       const item = { goal: tidy(q[1]), place: tidy(q[2]), time: tidy(q[3].replace(/\([^)]*\)/g,'')), reward: tidy(q[4]), done: tidy(q[5]||''), turn };
       item.key = normGoal(item.goal); if (!item.key) continue;
       const k = open.findIndex(o => o.key === item.key);
       if (k >= 0) open[k] = item; else open.push(item);
     }
   }
   const cell = re => { const x = status.match(re); return x ? tidy(x[1]) : ''; };
   return { open, loose, packetLine, now: { time: cell(/⏳\s*([^|\]]+)/u), day: cell(/📖\s*([^|\]]+)/u), board: cell(/📋\s*([^|\]]+)/u), turn: cell(/🔄\s*([^|\]]+)/u) } };
 }
 function questsHtml(r) {
   const out = ['<div style="text-align:left;line-height:1.5"><b>Nhiệm vụ đang mở</b>'];
   const now = [r.now.time && '⏳ ' + r.now.time, r.now.day && '📖 ' + r.now.day, r.now.turn && 'lượt ' + r.now.turn].filter(Boolean).join(' · ');
   if (now) out.push('<p>Hiện tại: ' + esc(now) + '</p>');
   for (const q of r.open) out.push('<p>▸ ' + esc(q.goal) + '<br>📍 ' + esc(q.place) + '<br>⏰ ' + esc(q.time) + '<br>🎁 ' + esc(q.reward) + (q.turn ? '<br><small>(GM in ở lượt ' + esc(q.turn) + ')</small>' : '') + '</p>');
   if (r.packetLine) out.push('<p><b>Trong gói ký ức (lúc tóm tắt):</b><br>' + esc(r.packetLine) + '</p>');
   if (r.loose.length) out.push('<p><b>Đã đóng sau đó:</b><br>' + r.loose.map(esc).join('<br>') + '</p>');
   if (!r.open.length && !r.packetLine) out.push('<p>Chưa thấy bảng nhiệm vụ nào trong chat.</p>');
   out.push('<p><small>Gom từ các bảng GM đã in, không gọi AI.</small></p></div>');
   return out.join('');
 }
 async function showQuests() {
   try {
     const c = getCtx();
     if (!c.chatId) { tell('warning','Chưa mở chat nào.'); return; }
     await c.callGenericPopup(questsHtml(readQuests(c.chat)), c.POPUP_TYPE?.TEXT ?? 1, '', { okButton:'Đóng', allowVerticalScrolling:true });
   } catch (err) { console.error('[Đại Phụng nhiệm vụ]', err); tell('error','Không mở được bảng nhiệm vụ: ' + String(err?.message||err)); }
 }

 // ---- Số gieo thật ở cuối lời nhắc. Thẻ đã có macro điền sẵn; đây là lớp dự phòng khi macro chưa chạy. ----
 const DICE_LABEL = 'Số gieo lượt này';
 const DICE_OK = /Số gieo lượt này:\s*\d+(?:[ ,]+\d+){3,}/u;
 const DICE_BAD = /\[Số gieo lượt này:[^\]]*\]/u;
 function rollLine(n = 10) {
   const a = new Uint32Array(n); (HOST.crypto || crypto).getRandomValues(a);
   return '[' + DICE_LABEL + ': ' + Array.from(a, x => x % 100 + 1).join(' ') + ']';
 }
 // 1.20: số gieo, dòng nhắc và lệnh OOC gắn vào cuối tin cuối của người chơi trong lời nhắc.
 const TAIL_MARK='\n\n[Ghi chú của công cụ, không phải lời người chơi]\n';
 function applyTail(data){
   try {
     const items=(data.__dpTail||[]).filter(Boolean); if (!items.length) return;
     let at=-1; for (let i=data.chat.length-1;i>=0;i--) if (data.chat[i] && data.chat[i].role==='user' && typeof data.chat[i].content==='string') { at=i; break; }
     const body=items.join('\n');
     if (at<0) { data.chat.push({ role:'user', content:body }); return; }
     const m=data.chat[at], k=m.content.indexOf(TAIL_MARK);
     m.content=(k>=0?m.content.slice(0,k):m.content)+TAIL_MARK+body;
   } catch (e) { console.warn('[Đại Phụng đuôi lời nhắc]', e); }
 }
 function ensureDice(data) {
   try {
     if (!data || data.dryRun || !Array.isArray(data.chat) || !data.chat.length) return;
     const textOf = m => typeof m?.content === 'string' ? m.content : '';
     if (compacting) {
       if (!data.chat.some(m => DICE_OK.test(textOf(m)))) {
         const bad = data.chat.find(m => DICE_BAD.test(textOf(m)));
         if (bad) bad.content = bad.content.replace(DICE_BAD, rollLine());
       }
       return;
     }
     // Lấy dòng số gieo ra khỏi chỗ cũ (tin hệ thống của thẻ), đưa xuống đuôi.
     let line='';
     for (let i=data.chat.length-1;i>=0;i--) {
       const m=data.chat[i], t=textOf(m); if (!m || t.includes(TAIL_MARK)) continue;
       const ok=t.match(/\[?Số gieo lượt này:\s*\d+(?:[ ,]+\d+){3,}\]?/u), bad=ok?null:t.match(DICE_BAD);
       if (!ok && !bad) continue;
       if (!line) line=ok ? ok[0] : rollLine();
       const rest=t.replace(ok?ok[0]:bad[0],'').trim();
       if (!rest) data.chat.splice(i,1); else m.content=rest;
     }
     if (!line) line=rollLine();
     data.__dpTail=data.__dpTail||[];
     data.__dpTail.unshift(line, GOIY_NHAC);
     applyTail(data);
   } catch (err) { console.warn('[Đại Phụng số gieo]', err); }
 }
 const GOIY_NHAC='[NHẮC] 💡 Gợi ý: 3 hướng khác hẳn nhau, mỗi hướng ngắn gọn, đơn giản, chỉ một việc, không ghép hai việc.';
 let counter, fixed={key:null,tokens:0};
 function ensureCounter(){
   try{
     if(counter?.isConnected)return counter;
     const doc=HOST.document, form=doc.querySelector('#send_form')||doc.querySelector('#send_textarea')?.parentElement;
     if(!form)return null;
     counter=doc.getElementById(ID+'-count');
     if(!counter){counter=doc.createElement('span');counter.id=ID+'-count';counter.style.cssText='display:inline-block;padding:3px 7px;font-size:12px;opacity:.85;';form.appendChild(counter);}
     // 1.89: dòng đếm chỉ để xem. Phần tử cũ còn gắn việc chạm (từ bản script trước, khi app chưa tắt hẳn) thì thay bằng bản sao không gắn gì.
     if(counter.dataset.dpClick){ const moi=counter.cloneNode(true); delete moi.dataset.dpClick; moi.removeAttribute('role'); moi.removeAttribute('tabindex'); moi.removeAttribute('aria-label'); moi.style.cursor=''; moi.style.borderBottom=''; counter.replaceWith(moi); counter=moi; }
     return counter;
   }catch{return null;}
 }
 let serial=0;
 const MOC_GAN=10;   // 1.95: chỉ bám mốc số thật nằm trong chừng này tin cuối
 let demTin='';      // 1.95: câu nói bộ đếm đang lấy số từ đâu (hiện ở bảng Model)
 function mocThat(m){ try { if(!m || m.is_user || m.is_system) return 0; const a=Number(m.extra?.dp_vao); if(a>0) return a; const b=Number(m.extra?.prompt_cache?.input_tokens); return b>0?b:0; } catch { return 0; } }
 async function realTokens(c,total){
   try{
     const n=c.chat.length;
     for(let i=n-1;i>=0 && i>=n-MOC_GAN;i--){
       const m=c.chat[i], it=mocThat(m);
       if(!(it>0)) continue;
       const after=await c.getTokenCountAsync(c.chat.slice(i).filter(x=>!x.is_system).map(x=>String(x.mes||'')).join('\n'));
       return {tokens:Math.round(it+after*RATIO), exact:true, last:it, cach:n-1-i};
     }
   }catch(e){console.warn('[Đại Phụng bộ đếm thật]',e);}
   return {tokens:Math.round(total*RATIO), exact:false, last:0, cach:-1};
 }
 async function updateCounter(){
   const id=++serial;
   const c=getCtx(),n=ensureCounter();
   if(!n)return;
   try{
     const char=c.characters?.[c.characterId];
     const ar=activeRules(c); const key=String(c.characterId)+':'+(char?.description?.length||0)+':'+(ar.online?'on'+ar.text.length:'off')+':'+(canonOnline?canonOnline.id+'#'+String(canonOnline.v??''):'thecanon');
     const wbName=c.chatMetadata?.dp_wb_name||'', wbKey=key+'|'+wbName+'|'+(c.chatMetadata?.dp_wb_hash||'');
     if(fixed.key!==wbKey){
       let wbText='';
       try { const g=thFn('getWorldbook'); if (g && wbName) { const wb=await g(wbName); wbText=(wb||[]).filter(e=>e && e.enabled!==false && e.strategy?.type==='constant').map(e=>String(e.content||'')).join('\n'); } } catch {}
       fixed={key:wbKey,tokens:await c.getTokenCountAsync(String(ar.text||'')+'\n'+String(char?.data?.system_prompt||'')+'\n'+wbText+'\n'+String(canonOf(c)?.text||''))};
     }
     const chatTokens=await c.getTokenCountAsync(c.chat.filter(m=>!m.is_system).map(m=>String(m.mes||'')).join('\n'));
     if(id!==serial)return;
     const total=fixed.tokens+chatTokens, ctxLimit=configuredContextLimit(c);
     const low=ctxLimit>0 && ctxLimit<NEED_CTX, high=false, short=low;
     // Số thật: script ghi số token đầu vào của từng lượt GM vào extra.dp_vao (1.95); tin cũ thì dùng extra.prompt_cache của app. Lấy mốc gần nhất rồi cộng phần phát sinh sau đó.
     const real=await realTokens(c,total);
     if(id!==serial)return;
     const shown=real.tokens;
     n.textContent='≈ '+Math.round(shown/1000)+'k / '+Math.round(LIMIT/1000)+'k'+(short?' · ⚠ Ngữ cảnh '+Math.round(ctxLimit/1000)+'k':'');
     n.style.color=shown>=LIMIT?'#f44336':short?'#e0a040':'';
     n.style.fontWeight=(shown>=LIMIT||short)?'700':'400';
     demTin=real.exact?'Bộ đếm token: số thật của lượt GM gần nhất '+Math.round(real.last/1000)+'k'+(real.cach>0?' (cách '+real.cach+' tin)':'')+' + phần mới thêm '+Math.round((shown-real.last)/1000)+'k (ước tính).':'Bộ đếm token: chưa có số thật của lượt gần đây, đang ước tính (số của app '+Math.round(total/1000)+'k × '+RATIO+').';
     n.title=demTin+' Ước tính của app: '+Math.round(total/1000)+'k (luật + canon '+Math.round(fixed.tokens/1000)+'k, chat '+Math.round(chatTokens/1000)+'k).'+(low?' Ô Context của ứng dụng đang thấp: đặt từ 320000 trở lên (ví dụ 1000000), không thì lịch sử bị cắt trước khi tới mốc tóm tắt.':high?' Ô Context của ứng dụng đang quá cao: đặt 170000, không thì lời nhắc có thể vượt 250k token và bị Google từ chối.':'');
   }catch(e){console.warn('[Đại Phụng bộ đếm]',e);}
 }
 // 1.21: lề chữ trên điện thoại (chỉ khi đã ẩn avatar).
 try {
   const doc=HOST.document, ID_CSS='dp-le-chu';
   let st=doc.getElementById(ID_CSS); if(!st){ st=doc.createElement('style'); st.id=ID_CSS; (doc.head||doc.documentElement).appendChild(st); }
   st.textContent=[
     'body.hideChatAvatars #chat .mes:not(.smallSysMes){padding-left:20px !important;padding-right:8px !important;padding-bottom:18px !important;}',
     'body.hideChatAvatars #chat .mes.last_mes:not(.smallSysMes){padding-bottom:50px !important;}',
     'body.hideChatAvatars #chat .mes:not(.smallSysMes) > .mesAvatarWrapper{position:absolute !important;left:8px;bottom:2px;top:auto;display:flex !important;flex-direction:row;align-items:center;gap:8px;width:auto !important;min-width:0 !important;height:auto !important;min-height:0 !important;margin:0 !important;padding:0 !important;z-index:2;pointer-events:none;}',
     'body.hideChatAvatars #chat .mes:not(.smallSysMes) > .mesAvatarWrapper > *{font-size:11px !important;line-height:14px !important;margin:0 !important;padding:0 !important;text-align:left !important;}',
     'body.hideChatAvatars #chat .mes .mes_block{padding-left:0 !important;}',
     'body.hideChatAvatars #chat .mes .mes_text{padding-right:0 !important;}',
     'body.hideChatAvatars #chat .mes .mes_reasoning_details{margin-right:0 !important;}',
     'body.hideChatAvatars #chat .mes .mes_media_wrapper{padding-right:0 !important;}'
   ].join('\n');
 } catch(e){ console.warn('[Đại Phụng lề chữ]',e); }
 try { HOST.__DaiPhungHide100kObserver?.disconnect?.(); HOST.__DaiPhungHide100kObserver=null; } catch {}   // 1.20: bỏ phần ẩn bộ đếm 100k (quét cả trang mỗi lần trang đổi)
 try {
   const c=getCtx(),{SlashCommandParser,SlashCommand}=c;
   if(SlashCommandParser?.addCommandObject && SlashCommand?.fromProps)
     SlashCommandParser.addCommandObject(SlashCommand.fromProps({name:'dptomtat', callback:async()=>{await compact();return '';},
       helpString:'Đại Phụng: mở xác nhận tóm tắt ván, sao lưu rồi thay lịch sử bằng gói ký ức.'}));
 } catch(e){console.warn('[Đại Phụng lệnh /dptomtat]',e);}
 try {eventOn(getButtonEvent(BTN),compact);}catch(e){console.error('nút Tóm tắt',e);}
 try {eventOn(getButtonEvent(BTN_NV),showQuests);}catch(e){console.error('nút Nhiệm vụ',e);}
 try {if(tavern_events.CHAT_COMPLETION_PROMPT_READY)eventOn(tavern_events.CHAT_COMPLETION_PROMPT_READY,rulesPrompt);}catch(e){console.warn('[Đại Phụng luật online]',e);}
 loadRulesOnline().then(()=>{ try { fixed.key=null; updateCounter(); } catch {} });
 loadCanonOnline().then(()=>{ try { fixed.key=null; updateCounter(); } catch {} });
 try {if(tavern_events.CHAT_COMPLETION_PROMPT_READY)eventOn(tavern_events.CHAT_COMPLETION_PROMPT_READY,ensureDice);}catch(e){console.warn('[Đại Phụng số gieo]',e);}
 try {
   for(const ev of [tavern_events.MESSAGE_RECEIVED,tavern_events.MESSAGE_SENT,tavern_events.CHAT_CHANGED,tavern_events.MESSAGE_DELETED,tavern_events.MESSAGE_UPDATED].filter(Boolean)){
     try {eventOn(ev,()=>setTimeout(updateCounter,500));}catch{}
   }
 } catch {}
 setTimeout(updateCounter,1500);
 // ---- 1.6: nút cho dòng 💡 Gợi ý ở lượt GM cuối. Bấm thì gửi đúng con số đó; luật GM coi tin chỉ có một con số là chọn hướng mang số đó. ----
 const GOIY_CLS='dp-goiy-nut';
 function parseGoiY(text){
   const lines=String(text||'').split('\n'), at=lines.map(l=>/💡/u.test(l)).lastIndexOf(true);
   if(at<0) return [];
   // GM có lúc in mỗi hướng một dòng ngay dưới dòng 💡: gom các dòng 1. 2. 3. đó lại.
   let line=lines[at];
   for(let k=at+1;k<lines.length && k<=at+6;k++){ const l=lines[k].trim(); if(!l) continue; if(/^(?:[-*•]\s*)?\*{0,2}[1-9][.)．]/u.test(l)) line+=' '+l.replace(/^[-*•]\s*/u,''); else break; }
   const body=line.replace(/\*\*|__|`/g,'').replace(/^[^💡]*💡\s*(?:G[ợơ]i\s*ý)?\s*[:：]?/iu,' ');
   const parts=body.split(/(?:^|[\s·|;,])([1-9])[.)．]\s+/u), out=[];
   for(let i=1;i+1<parts.length;i+=2){ const t=parts[i+1].replace(/[\s·|;,]+$/u,'').trim(); if(t) out.push({n:parts[i],t}); }
   return out.slice(0,4);
 }
 function lastGmIndex(c){ for(let i=c.chat.length-1;i>=0;i--){ const m=c.chat[i]; if(!m||m.is_system) continue; return m.is_user?-1:i; } return -1; }
 function sendNumber(n){
   try{
     const doc=HOST.document, ta=doc.querySelector('#send_textarea');
     if(!ta) return;
     ta.value=String(n); ta.dispatchEvent(new HOST.Event('input',{bubbles:true}));
     doc.querySelectorAll('.'+GOIY_CLS).forEach(e=>e.remove());
     (doc.querySelector('#send_but')||{click(){}}).click();
   }catch(e){console.warn('[Đại Phụng nút gợi ý]',e);}
 }
 function goiYHost(doc){
   // Chỗ cố định: ngay trên ô nhập (#send_form). Không có thì nổi ở đáy màn hình.
   const form=doc.querySelector('#send_form');
   let box=doc.querySelector('.'+GOIY_CLS);
   if(!box){ box=doc.createElement('div'); box.className=GOIY_CLS; }
   if(form && form.parentNode){ if(box.parentNode!==form.parentNode || box.nextSibling!==form) form.parentNode.insertBefore(box, form); box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:4px 8px;'; }
   else if(!box.parentNode){ doc.body.appendChild(box); box.style.cssText='position:fixed;left:8px;right:8px;bottom:140px;z-index:3000;display:flex;flex-wrap:wrap;gap:6px;'; }
   return box;
 }
 let goiYKey='';
 function renderGoiY(){
   try{
     const c=getCtx(), doc=HOST.document;
     const i=lastGmIndex(c), opts=i<0?[]:parseGoiY(c.chat[i].mes);
     const key=String(c.chatId||'')+'|'+i+'|'+opts.map(o=>o.t).join('|');
     const had=doc.querySelector('.'+GOIY_CLS);
     if(!opts.length){ if(had) had.remove(); goiYKey=''; return; }
     if(had && key===goiYKey && had.childElementCount===opts.length){ goiYHost(doc); return; }
     const box=goiYHost(doc); box.textContent=''; goiYKey=key;
     for(const o of opts){
       const b=doc.createElement('button'); b.type='button'; b.className='menu_button';
       b.style.cssText='width:auto;flex:1 1 30%;margin:0;padding:6px 10px;font-size:0.95em;white-space:normal;text-align:left;';
       b.textContent=o.t; b.title='Gửi: '+o.t;
       b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();sendGoiY(o.t);});
       box.appendChild(b);
     }
   }catch(e){console.warn('[Đại Phụng nút gợi ý]',e);}
 }
 function sendGoiY(text){
   try{
     const doc=HOST.document, ta=doc.querySelector('#send_textarea');
     if(!ta) return;
     // Gợi ý ghi lệnh bằng dấu / (vd /skip); trên app dấu / là lệnh của app nên đổi sang dấu ! như luật thẻ.
     ta.value=String(text).replace(/^\s*\//,'!'); ta.dispatchEvent(new HOST.Event('input',{bubbles:true}));
     doc.querySelectorAll('.'+GOIY_CLS).forEach(e=>e.remove()); goiYKey='';
     try { ta.focus(); const n=ta.value.length; ta.setSelectionRange(n,n); } catch {}   // 1.65: không tự gửi; bật bàn phím, con trỏ ở cuối
   }catch(e){console.warn('[Đại Phụng nút gợi ý]',e);}
 }
 try {
   for(const ev of [tavern_events.CHARACTER_MESSAGE_RENDERED,tavern_events.USER_MESSAGE_RENDERED,tavern_events.CHAT_CHANGED,tavern_events.MESSAGE_DELETED,tavern_events.MESSAGE_UPDATED,tavern_events.MESSAGE_SWIPED,tavern_events.MESSAGE_EDITED,tavern_events.MORE_MESSAGES_LOADED].filter(Boolean)){
     try {eventOn(ev,()=>{ try{HOST.document.querySelectorAll('.'+GOIY_CLS).forEach(e=>e.remove());}catch{} });}catch{}
   }
   if(tavern_events.GENERATION_STARTED) eventOn(tavern_events.GENERATION_STARTED,()=>{try{HOST.document.querySelectorAll('.'+GOIY_CLS).forEach(e=>e.remove());}catch{}});
 } catch {}
 try { if (HOST.__dpGoiYTimer) { HOST.clearInterval(HOST.__dpGoiYTimer); HOST.__dpGoiYTimer=null; } HOST.document.querySelectorAll('.dp-goiy-nut').forEach(e=>e.remove()); } catch {}
 // 1.11: nút trong lượt GM do bộ lọc hiển thị của thẻ dựng (.dp-goiy-btn; app có thể thêm tiền tố custom-). Bắt cú bấm ở cả trang, kể cả khi khung chat nằm trong shadow DOM.
 // Gập mọi khung 💡 Gợi ý đang mở (tìm cả trong shadow DOM).
 function closeGoiY(){
   try {
     const seen=new Set();
     const walk=root=>{ if(!root || seen.has(root)) return; seen.add(root);
       root.querySelectorAll('details').forEach(d=>{ if([...d.classList].some(k=>/(^|-)dp-goiy$/.test(k))) d.removeAttribute('open'); });
       root.querySelectorAll('*').forEach(e=>{ if(e.shadowRoot) walk(e.shadowRoot); }); };
     walk(HOST.document);
   } catch(e){ console.warn('[Đại Phụng gập gợi ý]', e); }
 }
 try { for (const ev of [tavern_events.MESSAGE_SENT, tavern_events.USER_MESSAGE_RENDERED].filter(Boolean)) eventOn(ev, ()=>{ closeGoiY(); setTimeout(closeGoiY,300); }); } catch {}
 // 1.47: bộ lọc hiển thị trong thẻ chỉ dựng 3 nút; dòng "4. !skip" còn lại thành chữ thường bên dưới khung. Script đổi dòng đó thành nút thứ 4.
 // 1.62: tin Ký ức (gói ký ức) hiện gập thành một dòng; bấm để mở. Chỉ đổi cách hiện, nội dung trong chat giữ nguyên.
 function gapKyUc(){
   let n=0;
   try {
     const c=getCtx(); HOST.document.querySelectorAll('#chat .mes[mesid]').forEach(mes=>{
       const i=Number(mes.getAttribute('mesid')), m=c.chat[i]; if (!isPacket(m)) return;
       const tx=mes.querySelector('.mes_text'); if (!tx || tx.dataset.dpGap) return;
       const det=HOST.document.createElement('details'); det.className='dp-gap-kyuc'; const sm=HOST.document.createElement('summary'); sm.textContent='📦 Gói ký ức (bấm để mở)'; sm.style.cssText='cursor:pointer;opacity:.85;';
       det.appendChild(sm); while (tx.firstChild) det.appendChild(tx.firstChild); tx.appendChild(det); tx.dataset.dpGap='1'; n++;
     });
   } catch (e) { console.warn('[Đại Phụng gập ký ức]', e); }
   return n;
 }
 // 1.67: Bảng Nhiệm vụ và dòng kết thúc nhiệm vụ: thay khối code (bị tô màu như mã lập trình) bằng khung chữ thường.
 const NV_AN_RE=/^(?:[✔☑]\uFE0F?|✅\s*(?:Xong khi|成))/u;   // 1.79: dòng điều kiện xong, ẩn khỏi khung nhiệm vụ
 const NV_RE=/📋\s*NHIỆM VỤ|^\s*(✅|❌|⛔)\s*(Xong|Hỏng|Huỷ|Hủy)\s*[:：]/mu;
 function dongBangNV(){
   let n=0;
   try {
     const doc=HOST.document;
     doc.querySelectorAll('#chat .mes .mes_text pre').forEach(pre=>{
       const code=pre.querySelector('code')||pre, txt=String(code.textContent||'');
       if (!NV_RE.test(txt)) return;
       const box=doc.createElement('div'); box.className='dp-nv-box';
       box.style.cssText='margin:8px 0;padding:8px 12px;border:1px solid rgba(255,255,255,.18);border-radius:8px;background:rgba(255,255,255,.05);font-family:inherit;font-size:inherit;line-height:1.5;color:inherit;';
       txt.split('\n').map(l=>l.trim()).filter(l=>l && !NV_AN_RE.test(l)).forEach((l,k)=>{ const d=doc.createElement('div'); d.textContent=l; if (k===0 && /📋/.test(l)) d.style.fontWeight='600'; box.appendChild(d); });
       pre.replaceWith(box); n++;
     });
   } catch (e) { console.warn('[Đại Phụng khung nhiệm vụ]', e); }
   return n;
 }
 try { for (const ev of [tavern_events.CHARACTER_MESSAGE_RENDERED, tavern_events.MESSAGE_UPDATED, tavern_events.CHAT_CHANGED, tavern_events.MESSAGE_RECEIVED, tavern_events.MESSAGE_SWIPED].filter(Boolean)) eventOn(ev, ()=>{ setTimeout(gapKyUc,150); setTimeout(gapKyUc,600); setTimeout(dongBangNV,150); setTimeout(dongBangNV,600); }); setTimeout(gapKyUc,800); setTimeout(dongBangNV,800); } catch {}
 function addSkipBtn(){
   let n=0;
   try {
     const seen=new Set(), isCls=(e,re)=>e && e.classList && [...e.classList].some(k=>re.test(k));
     const skipText=node=>{ const t=String(node.textContent||'').replace(/\s+/g,' ').trim(), b=t.replace(/^4[.)．]\s*/u,''); return /^!skip\b/i.test(b) && b.length<=40 && (node.nodeType!==1 || /^(OL|P|DIV|LI|SPAN)$/.test(node.tagName)) ? b : ''; };
     const walk=root=>{ if(!root || seen.has(root)) return; seen.add(root);
       root.querySelectorAll('details').forEach(d=>{
         if (!isCls(d,/(^|-)dp-goiy$/) || d.dataset.dpSkip) return;
         const btns=[...d.querySelectorAll('*')].filter(e=>isCls(e,/(^|-)dp-goiy-btn$/)); if (btns.length!==3) return;
         // 1.78: hướng nào GM ghép hai việc kiểu "…, hoặc …" thì tách thành hai nút (chỉ khi "hoặc" đứng sau dấu phẩy/chấm phẩy, để nửa sau vẫn là câu đủ nghĩa).
         for (const b0 of btns) { try {
           const full=String(b0.textContent||'').replace(/\s+/g,' ').trim(), parts=full.split(/\s*[,;]\s*hoặc\s+/iu).map(x=>x.trim()).filter(Boolean);
           if (parts.length<2 || parts.some(x=>x.length<8)) continue;
           const cham=/[.!?…]$/u.test(full) ? (full.match(/[.!?…]+$/u)||['.'])[0] : '';
           const fix=(x,i)=>{ let y=x.replace(/[.!?…,;]+$/u,''); if (i>0) y=y.charAt(0).toLocaleUpperCase('vi')+y.slice(1); return y+cham; };
           b0.textContent=fix(parts[0],0); let sau=b0;
           parts.slice(1).forEach((x,i)=>{ const nb=b0.cloneNode(false); nb.textContent=fix(x,i+1); sau.parentNode.insertBefore(nb, sau.nextSibling); sau=nb; });
         } catch {} }
         let sib=d.nextSibling, k=0; const t='Tiếp';   // 1.59: luôn có nút 4; 1.72: nút 4 là "Tiếp"; GM lỡ viết dòng "4. !skip …" thì bỏ dòng thừa
         while (sib && k<4) { if (sib.nodeType===3 && !String(sib.textContent).trim()) { sib=sib.nextSibling; continue; }
           if (skipText(sib)) { sib.remove(); break; }
           sib=sib.nextSibling; k++; }
         const b=btns[2].cloneNode(false); b.textContent=t; btns[2].parentNode.appendChild(b); d.dataset.dpSkip='1'; n++;   // appendChild: nút Tiếp luôn nằm cuối, sau cả nút vừa tách
       });
       root.querySelectorAll('*').forEach(e=>{ if(e.shadowRoot) walk(e.shadowRoot); }); };
     walk(HOST.document);
   } catch(e){ console.warn('[Đại Phụng nút skip]', e); }
   return n;
 }
 try { for (const ev of [tavern_events.CHARACTER_MESSAGE_RENDERED, tavern_events.MESSAGE_UPDATED, tavern_events.MESSAGE_SWIPED, tavern_events.CHAT_CHANGED, tavern_events.MESSAGE_RECEIVED].filter(Boolean)) eventOn(ev, ()=>{ setTimeout(addSkipBtn,150); setTimeout(addSkipBtn,600); }); setTimeout(addSkipBtn,1500); } catch {}
 function onGoiYClick(ev){
   try {
     const path=typeof ev.composedPath==='function'?ev.composedPath():[ev.target];
     const el=path.find(n=>n && n.classList && [...n.classList].some(k=>/(^|-)dp-goiy-btn$/.test(k)));
     if(!el) return;
     ev.preventDefault(); ev.stopPropagation();
     const text=String(el.textContent||'').replace(/\s+/g,' ').trim(); if(!text) return;
     closeGoiY(); sendGoiY(text);
   } catch(e){ console.warn('[Đại Phụng nút gợi ý]', e); }
 }
 try { const doc=HOST.document; if (HOST.__dpGoiYClick) doc.removeEventListener('click',HOST.__dpGoiYClick,true); doc.addEventListener('click',onGoiYClick,true); HOST.__dpGoiYClick=onGoiYClick; } catch (e) { console.warn('[Đại Phụng nút gợi ý]', e); }

 // ==== 1.7: SỔ TRÍ NHỚ NPC ====
 // Dựng lại mỗi lần từ chính chat: gói ký ức gần nhất (hồ sơ [2.], GM SECRET, 【GM笔记】) + 【暗记】 của các lượt GM sau gói.
 // Không lưu riêng, nên xoá, vuốt, sửa lượt thì sổ tự khớp. Không gọi AI.
 const SU_MAX = 60;
 const PACKET_MARK = 'KHÔI PHỤC TIẾN TRÌNH', SEC2 = '[2. HỒ SƠ NHÂN VẬT]';
 const KEY_LINE = /^[\s>*`•\-]*(在场|线目|意|知|线|底|伏|判|价|秘|诺|场|事)\s*[:：]\s*(.*?)[\s*`]*$/u;
 const AJ_BLOCK = /【暗记】[\s\S]*?(?=\n[ \t]*(?:\*\*|`|>)?[ \t]*(?:🔁|💡|\[☯|📋)|$)/u;
 const AJ_STRIP = /\n?[ \t]*(?:\*\*|`)?【暗记】[\s\S]*?(?=\n[ \t]*(?:\*\*|`|>)?[ \t]*(?:🔁|💡|\[☯|📋)|$)/gu;
 const NPC_HEAD = /^\s*(?:[-•*]\s*)?NPC\s*[:：]\s*(.+)$/u;
 const ZH_IN = /[（(]\s*([㐀-鿿豈-﫿·・]{1,16})\s*[)）]/u;
 const lowerNFC = t => String(t||'').normalize('NFC').toLowerCase();
 const splitNames = v => String(v||'').split(/[、，,；;\s]+/u).map(x=>x.trim()).filter(x=>x && x!=='无');
 function keyLines(text) {
   const out=[];
   for (const raw of String(text||'').split('\n')) { const m=raw.match(KEY_LINE); if (m && m[2]) out.push({k:m[1], v:m[2].trim()}); }
   return out;
 }
 function anjiOf(text) { const m=String(text||'').match(AJ_BLOCK); return m ? keyLines(m[0].replace(/^【暗记】/u,'\n')) : []; }
 function packetNpcs(text) {
   const i=text.indexOf(SEC2); if (i<0) return null;
   let j=text.slice(i+SEC2.length).search(/\n[ \t]*\[(?:\d+\.|PHỤ LỤC)/u); j = j<0 ? text.length : i+SEC2.length+j;
   const sec=text.slice(i,j), lines=sec.split('\n'), npcs=[]; let cur=null, head=[];
   for (const ln of lines) {
     const m=ln.match(NPC_HEAD);
     if (m) { const zh=(m[1].match(ZH_IN)||[])[1]||''; const vi=m[1].split(/[（(|]/u)[0].trim(); const al=(m[1].match(/Gọi là\s*[:：]\s*([^|]+)/iu)||[])[1]||'';
       cur={zh, vi, alias:al.split(/[,，、;/]+/u).map(x=>x.trim()).filter(x=>x && !/^(không|chưa)/iu.test(x)), head:ln.trim(), body:[ln]}; npcs.push(cur); continue; }
     if (cur) { cur.body.push(ln); if (!cur.brief && /^[ •*-]*Tóm lược[ ]*[:：]/iu.test(ln)) cur.brief=ln.trim(); } else head.push(ln);
   }
   npcs.forEach(n=>{ n.body=n.body.join('\n').trimEnd(); n.short=n.head+(n.brief?NL1+'    '+n.brief:''); });
   return { start:i, end:j, head:head.join('\n'), npcs };
 }
 function buildMemory(chat) {
   chat = Array.isArray(chat) ? chat : [];
   let p=-1; chat.forEach((m,i)=>{ const t=String(m?.mes||''); if (t.includes(PACKET_MARK) && t.includes(SEC2)) p=i; });
   const mem={ packetIndex:p, packet:null, npc:{}, chung:{秘:'',诺:'',线目:'',场:''}, xian:{}, di:[], fu:[], zhiChung:[], su:[], gm:[] };
   const npc = (zh, vi) => { const k=zh||vi; if (!k) return null; if (!mem.npc[k]) mem.npc[k]={zh:zh||'', vi:vi||'', alias:[], base:'', y:'', zhi:[], tc:'', last:-1}; return mem.npc[k]; };
   const nameOf = v => { const m=String(v).match(/^([^：:｜|]{1,12}?)\s*[：:｜|]/u); return m ? m[1].trim() : ''; };
   const apply = (lines, at) => {
     for (const {k,v} of lines) {
       if (k==='意') { const n=nameOf(v); const r=n && npc(n); if (r) { r.y=v.slice(v.search(/[：:｜|]/u)+1).trim(); r.last=at; } }
       else if (k==='知') { const n=nameOf(v); const r=n && npc(n); if (r) { r.zhi.push(v.slice(v.search(/[：:｜|]/u)+1).trim()); r.zhi=r.zhi.slice(-8); r.last=at; } else { mem.zhiChung.push(v); mem.zhiChung=mem.zhiChung.slice(-6); } }
       else if (k==='在场') { const n=(v.match(/^([^至离｜|：:]{1,12})/u)||[])[1]; const r=n && npc(n.trim()); if (r) { r.tc=v; r.last=at; } }
       else if (k==='线') { const code=v.split(/[｜|]/u)[0].trim(); if (!code) continue; if (/已结/u.test(v)) delete mem.xian[code]; else mem.xian[code]=v; }
       else if (k==='底') { mem.di.push(v); mem.di=mem.di.slice(-8); }
       else if (k==='伏') { mem.fu.push(v); mem.fu=mem.fu.slice(-8); }
       else if (k==='事') { if (v && v!=='无') { mem.su.push(v); mem.su=mem.su.slice(-SU_MAX); } }
       else if (k in mem.chung) mem.chung[k]=v;
     }
   };
   if (p>=0) {
     const text=String(chat[p].mes||''); const pk=packetNpcs(text); mem.packet=pk;
     if (pk) for (const n of pk.npcs) { const r=npc(n.zh, n.vi); if (r) { r.vi=r.vi||n.vi; r.zh=r.zh||n.zh; r.alias=n.alias; r.base=n.body; } }
     apply(keyLines(text.slice(text.indexOf('GM SECRET')>=0 ? text.indexOf('GM SECRET') : text.length)), p);
     const gn=text.indexOf('【GM笔记】'); if (gn>=0) apply(keyLines(text.slice(gn).replace(/[;；]\s*(?=(?:在场|线目|意|知|线|底|伏|秘|诺|场)\s*[:：])/gu,'\n')), p);
     // 1.45: chụp lại những gì lấy từ gói, để sổ gửi mỗi lượt chỉ gồm điều mới hoặc đã đổi sau gói.
     mem.snap={ chung:Object.assign({},mem.chung), xian:Object.assign({},mem.xian), di:mem.di.slice(), fu:mem.fu.slice(), zhiChung:mem.zhiChung.slice(), npc:Object.fromEntries(Object.entries(mem.npc).map(([k,r])=>[k,{y:r.y, zhi:r.zhi.slice(), tc:r.tc}])) };
   }
   for (let i=Math.max(0,p+1); i<chat.length; i++) { const m=chat[i]; if (!m || m.is_user || m.is_system) continue; const a=anjiOf(m.mes); if (a.length) { apply(a, i); mem.gm.push(i); } }
   return mem;
 }
 function presentKeys(mem, chat) {
   const keys=new Set(), recent=mem.gm.slice(-2);
   for (const n of splitNames(mem.chung.场)) if (mem.npc[n]) keys.add(n);
   for (const [k,r] of Object.entries(mem.npc)) { if (r.last>=0 && recent.includes(r.last)) keys.add(k); }
   const lastUser=[...chat].reverse().find(m=>m && m.is_user && !String(m.mes||'').includes(PACKET_MARK));
   const lastGm=[...chat].reverse().find(m=>m && !m.is_user && !m.is_system);
   const text=lowerNFC((lastUser?.mes||'')+'\n'+(lastGm?.mes||''));
   for (const [k,r] of Object.entries(mem.npc)) {
     const names=[r.zh, r.vi, ...r.alias].filter(x=>x && x.length>=2);
     if (names.some(n=>text.includes(lowerNFC(n)))) keys.add(k);
   }
   return keys;
 }
 const label = r => r.vi && r.zh ? r.vi+'（'+r.zh+'）' : (r.vi||r.zh);
 function memoryText(mem, keys, full) {
   const L=['[SỔ TRÍ NHỚ GM — công cụ ghép từ gói ký ức và 【暗记】 các lượt trước. Dữ liệu nội bộ của GM như 【暗记】: không phải lời người chơi, không in ra, không nhắc tới. 【暗记】 cũ đã gộp vào đây; lượt này vẫn in 【暗记】 như luật.]'];
   const hs=hsLines(mem); if (hs.length) { L.push('Hồ sơ Hứa Thất An (mục này gồm cả lời dặn ngoài vai và điều người chơi đã sửa, tức đính chính của người chơi; phải theo; luôn đúng, đứng trên gói ký ức, 【暗记】 cũ và canon; dòng có [tên] là điều về NPC đó; số # dùng cho 正#n):'); hs.forEach(x=>L.push(x)); }
   const sn=full ? null : (mem.snap||null), moi=(arr,cu)=>sn ? arr.filter(x=>!cu.includes(x)) : arr;
   if (sn) L.push('(Dưới đây chỉ gồm ghi chú mới hoặc đã đổi SAU gói ký ức; điều còn nguyên thì xem GM SECRET và 【GM笔记】 trong gói. Hai bên khác nhau thì theo sổ này.)');
   L.push('暗记汇总：');
   for (const k of ['秘','诺','线目','场']) { if (sn && mem.chung[k]===sn.chung[k]) continue; L.push(k+'：'+(mem.chung[k]||'无')); }
   for (const [code,v] of Object.entries(mem.xian)) { if (sn && sn.xian[code]===v) continue; L.push('线：'+v); }
   if (sn) for (const code of Object.keys(sn.xian)) if (!(code in mem.xian)) L.push('线：'+code+'｜已结');
   const di=moi(mem.di, sn?sn.di:[]), fu=moi(mem.fu, sn?sn.fu:[]), zc=moi(mem.zhiChung, sn?sn.zhiChung:[]);
   if (di.length) L.push('底：'+di.join('；'));
   if (fu.length) L.push('伏：'+fu.join('；'));
   if (zc.length) L.push('知：'+zc.join('；'));
   if (mem.su.length) { L.push('近事（旧→新，自记忆包之后）：'); mem.su.forEach(x=>L.push('  '+x)); }
   const pick=Object.entries(mem.npc).filter(([k])=>full || keys.has(k));
   if (pick.length) {
     const rows=[];
     for (const [k,r] of pick) {
       const o=sn && sn.npc[k] ? sn.npc[k] : {y:'', zhi:[], tc:''}, parts=[], zhi=sn ? r.zhi.filter(x=>!o.zhi.includes(x)) : r.zhi;
       if (r.y && !(sn && r.y===o.y)) parts.push('意：'+r.y); if (zhi.length) parts.push('知：'+zhi.join('；')); if (r.tc && !(sn && r.tc===o.tc)) parts.push('在场：'+r.tc);
       if (!parts.length) continue;
       rows.push('◆ '+label(r)); parts.forEach(x=>rows.push('  '+x));
     }
     if (rows.length) { L.push(full ? '— Hồ sơ động của mọi NPC (từ 【暗记】) —' : '— NPC đang có mặt hoặc vừa được nhắc: ghi chú mới sau gói ký ức (hồ sơ nền và bí mật cũ nằm trong gói) —'); rows.forEach(x=>L.push(x)); }
   }
   const others=Object.values(mem.npc).filter(r=>!r.base && !full && !keys.has(r.zh||r.vi));
   if (others.length) L.push('NPC khác đã gặp (chưa có hồ sơ nền): '+others.map(label).join('、'));
   return L.join('\n');
 }
 function trimPacket(content, mem, keys) {
   const pk=mem.packet; if (!pk || !pk.npcs.length) return content;
   const i=content.indexOf(SEC2); if (i<0) return content;
   let j=content.slice(i+SEC2.length).search(/\n[ \t]*\[(?:\d+\.|PHỤ LỤC)/u); j = j<0 ? content.length : i+SEC2.length+j;
   const kept=pk.npcs.map(n=>keys.has(n.zh||n.vi) ? n.body : n.short);
   const sec=pk.head.trimEnd()+'\n'+kept.join('\n')+'\n(Công cụ cất hồ sơ đầy đủ của NPC không có mặt; trên đây chỉ còn dòng NPC: của họ. Khi họ xuất hiện, hồ sơ được gửi lại đầy đủ.)';
   return content.slice(0,i)+sec+content.slice(j);
 }
 const MINI_LINE=/^[ \t]*(?:\*\*)?\[☯[^\n]*\n?/gmu, GOIY_LINE=/^[ \t]*(?:\*\*)?💡[^\n]*\n?(?:[ \t]*(?:[-*•][ \t]*)?\*{0,2}[1-9][.)．][^\n]*\n?)*/gmu, LOOP_LINE=/^[ \t]*(?:\*\*)?🔁[^\n]*\n?(?:[ \t]*[-•][^\n]*\n?)*/gmu;
 let lastMemory='', oocFor=null;   // oocFor={idx,text,old,ids}: lệnh viết lại đang bám vào lượt GM số idx, tới khi người chơi gửi tin mới
 const turnNow=c=>{ for (let i=c.chat.length-1;i>=0;i--) { const m=c.chat[i]; if (!m || m.is_user || m.is_system) continue; const mm=[...String(m.mes||'').matchAll(/\[☯[^\n]*?(?:Turn|🔄)\s*(\d+)/gu)].pop(); if (mm) return Number(mm[1]); } return 0; };
 // ---- 1.52: Hồ sơ Hứa Thất An là danh sách DUY NHẤT ở nút Trí nhớ (chatMetadata.dp_hta, dp_hta_seq) ----
 // Mỗi dòng {id, t, key, npc, turn, at, src}; key/npc rỗng = chung hoặc về Hứa Thất An; có key/npc = điều người chơi sửa về NPC đó.
 // dp_notes (Lưu ý ngoài vai) và dp_chinh (Đính chính) chỉ còn đọc để dồn sang một lần.
 const chinhOf=()=>{ try { const x=getCtx().chatMetadata?.dp_chinh; return x && Array.isArray(x.list) ? x : {seq:0, list:[]}; } catch { return {seq:0, list:[]}; } };
 const notesOf=()=>{ try { const n=getCtx().chatMetadata?.dp_notes; return Array.isArray(n)?n:[]; } catch { return []; } };
 function htaOf(){ const c=getCtx(), a=c?.chatMetadata?.dp_hta; return Array.isArray(a) ? a.filter(n=>n && n.t) : []; }
 function saveHta(list, renumber){
   const c=getCtx(); if (!c.chatMetadata) return list;
   let seq=renumber ? 0 : Math.max(Number(c.chatMetadata.dp_hta_seq)||0, ...list.map(n=>Number(n.id)||0), 0);
   list=list.map(n=>(n.id && !renumber) ? n : Object.assign({},n,{id:++seq}));
   c.chatMetadata.dp_hta=list; c.chatMetadata.dp_hta_seq=seq; memCache.key='';
   try { (c.saveMetadataDebounced||c.saveMetadata)?.call(c); } catch {}
   return list;
 }
 const laTenHTA=n=>/Hứa Thất An|许七安|^(chung|通用|全局|无|người chơi)$/iu.test(String(n||'').trim());
 function ganTen(name, mem){ if (!name || laTenHTA(name)) return {key:'', npc:''}; const key=npcKeyOf(name, mem); return {key, npc:key?'':String(name).trim()}; }
 const cungTen=(a,b)=>(a.key||'')===(b.key||'') && (a.npc||'')===(b.npc||'');
 const chinhName=(e, mem)=>e.key && mem.npc[e.key] ? label(mem.npc[e.key]) : (e.npc||'chung');
 const hsLine=(e, mem)=>'#'+e.id+' '+((e.key||e.npc) ? '['+chinhName(e,mem)+'] ' : '')+e.t;
 function hsLines(mem){ return htaOf().map(e=>'  '+hsLine(e,mem)); }
 const CHINH_LINE=/^[\s>*`•\-]*正\s*(?:[#＃]\s*(\d+))?\s*[:：]\s*(.+?)[\s*`]*$/u;
 const normTxt=t=>lowerNFC(String(t||'')).replace(/[^\p{L}\p{N}]+/gu,'');
 function npcKeyOf(name, mem){
   const n=lowerNFC(String(name||'').replace(/[（(].*$/u,'').trim()); if (!n || /^(chung|通用|全局|无)$/u.test(n)) return '';
   for (const [k,r] of Object.entries(mem.npc)) { if ([r.zh, r.vi, ...(r.alias||[])].some(x=>x && lowerNFC(x)===n)) return k; }
   const zh=(String(name).match(/[㐀-鿿]{2,}/u)||[])[0]; if (zh && mem.npc[zh]) return zh;
   return '';
 }
 function parseChinh(mes){
   const blk=String(mes||'').match(AJ_BLOCK); if (!blk) return [];
   const out=[];
   for (const raw of blk[0].split('\n')) { const m=raw.match(CHINH_LINE); if (!m) continue;
     const id=m[1]?Number(m[1]):0; let v=m[2].trim();
     if (/^(xo[aá]|xoá|xóa|删除?|bỏ)$/iu.test(v)) { if (id) out.push({id, del:true}); continue; }
     const cut=v.search(/[｜|]/u); let name='chung', t=v;
     if (cut>0 && cut<=40) { name=v.slice(0,cut).trim(); t=v.slice(cut+1).trim(); }
     if (/^(xo[aá]|xoá|xóa|删除?|bỏ)$/iu.test(t)) { if (id) out.push({id, del:true}); continue; }
     if (t.length>=6) out.push({id, name, t});
   }
   return out;
 }

 // Áp các dòng 正 của một lượt viết lại vào Hồ sơ Hứa Thất An. prevIds: các dòng do chính lệnh OOC này thêm ở lần viết trước (gen lại thì thay chứ không cộng thêm).
 function applyChinh(lines, mem, turn, prevIds){
   let list=htaOf().slice(); const added=[], log=[];
   const fresh=lines.filter(l=>!l.del && !l.id);
   if (fresh.length && prevIds && prevIds.length) list=list.filter(e=>!prevIds.includes(e.id));
   let seq=Math.max(Number(getCtx().chatMetadata?.dp_hta_seq)||0, ...list.map(e=>Number(e.id)||0), 0);
   for (const l of lines) {
     if (l.del) { const n=list.length; list=list.filter(e=>e.id!==l.id); if (list.length<n) log.push('bỏ #'+l.id); continue; }
     const g=ganTen(l.name, mem), moi=Object.assign({t:l.t, turn, src:'ooc'}, g);
     if (l.id) { const i=list.findIndex(e=>e.id===l.id); if (i>=0) { list[i]=Object.assign({},list[i],moi); log.push('sửa #'+l.id+': '+l.t); added.push(l.id); continue; } }
     const nt=normTxt(l.t);
     if (list.some(e=>cungTen(e,moi) && (normTxt(e.t)===nt || normTxt(e.t).includes(nt) || ganGiong(e.t,l.t)))) continue;   // trùng hoặc nằm gọn trong dòng đã có
     list=list.filter(e=>!(cungTen(e,moi) && nt.includes(normTxt(e.t))));                                                // dòng cũ nằm gọn trong dòng mới thì thay
     const id=++seq; list.push(Object.assign({id}, moi, {at:Date.now()})); added.push(id); log.push('#'+id+': '+l.t);
   }
   saveHta(list);
   return {added, log};
 }
 function migrateNotes(){ try { const ns=notesOf(); const keep=ns.filter(n=>n && n.turn!==undefined); if (keep.length!==ns.length) { const c=getCtx(); c.chatMetadata.dp_notes=keep; } } catch {} }
 function onOocReceived(id){
   try {
     if (!oocFor) return; const c=getCtx(), i=oocFor.idx, m=c.chat[i];
     if (typeof id==='number' && id!==i) return;
     if (!m || m.is_user || /^\s*\[API Error\]/i.test(String(m.mes||''))) return;
     const tt=String(m.mes||'').trim(); if (!tt || tt==='...' || gen.handled || gen.wdStop) return;   // 1.57: bản mới rỗng hay lỗi: không coi là đã viết lại
     const sig=normTxt(m.mes).slice(0,200)+'|'+String(m.mes||'').length; if (oocFor.sig===sig || (!oocFor.fresh && String(m.mes||'')===oocFor.oldRaw)) return; oocFor.sig=sig;
     { const gid=gen.id; setTimeout(()=>{ if (gen.id===gid && !gen.handled) dropOldSwipe(getCtx(), i); },2000); }   // 1.57: chỉ bỏ bản cũ khi chắc lượt mới không lỗi
     const lines=parseChinh(m.mes), mem=buildMemory(c.chat);
     if (!lines.length) { tell('info','GM đã viết lại lượt trước. Không ghi thêm gì vào Hồ sơ Hứa Thất An (lời dặn chỉ dùng cho lượt này).',{timeOut:7000}); return; }
     const r=applyChinh(lines, mem, turnNow(c), oocFor.ids); oocFor.ids=r.added;
     tell('success', r.log.length ? 'GM đã viết lại và ghi vào Hồ sơ Hứa Thất An: '+r.log.join(' · ') : 'GM đã viết lại; điều sửa trùng với dòng đã có nên không ghi thêm.', {timeOut:12000});
   } catch (e) { console.warn('[Đại Phụng đính chính]', e); }
 }
 try { if (tavern_events.MESSAGE_RECEIVED) eventOn(tavern_events.MESSAGE_RECEIVED, (id)=>setTimeout(()=>onOocReceived(Number.isFinite(Number(id))?Number(id):undefined),400));
       for (const ev of [tavern_events.MESSAGE_SENT, tavern_events.CHAT_CHANGED].filter(Boolean)) eventOn(ev, ()=>{ oocFor=null; }); } catch (e) { console.warn('[Đại Phụng đính chính]', e); }
 function sec5Lines(text){
   const L=String(text||'').split('\n'); const a=L.findIndex(l=>/^\s*\[5\./u.test(l)); if (a<0) return [];
   const out=[];
   for (let i=a+1;i<L.length;i++) { const l=L[i].trim(); if (/^\[(?:\d+\.|PHỤ LỤC)/u.test(l) || /^```/.test(l) || /^===.*===$/.test(l)) break;
     const t=l.replace(/^[-–•*]\s*/u,'').trim(); if (t.length<8 || /^(không( có)?|không rõ|chưa có|无)[.。]?$/iu.test(t)) continue; out.push(t); }
   return out;
 }
 // 1.44: hai câu coi là trùng khi cùng các con số và trùng từ 80% số chữ (bỏ phần trong ngoặc như "(Turn 300)").
 const tuCua=t=>lowerNFC(String(t||'').replace(/[(（][^()（）]*[)）]/gu,' ')).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 function ganGiong(a,b){
   const A=new Set(tuCua(a)), B=new Set(tuCua(b)); if (!A.size || !B.size) return false;
   const so=S=>[...S].filter(x=>/\p{N}/u.test(x)).sort().join(',');
   if (so(A)!==so(B)) return false;
   let chung=0; for (const x of A) if (B.has(x)) chung++;
   return chung/(A.size+B.size-chung)>=0.8;
 }
 // Bỏ dòng gần giống dòng đứng trước; giữ bản dài hơn ở vị trí của dòng đầu.
 function gopGanGiong(list, same){
   const out=[]; let n=0;
   for (const e of list) { const i=out.findIndex(o=>same(o,e)); if (i<0) { out.push(e); continue; } n++; const x=String(out[i].t).replace(/\s*[(（](?:dặn ở )?Turn[^)）]*[)）]\s*$/iu,'').trim(), y=String(e.t).replace(/\s*[(（](?:dặn ở )?Turn[^)）]*[)）]\s*$/iu,'').trim(); if (y.length>x.length) out[i]=Object.assign({},out[i],{t:y}); }
   return { list:out, n };
 }

 // Thêm các dòng vào Hồ sơ Hứa Thất An, bỏ dòng trùng hay gần giống dòng đã có. lines: chuỗi hoặc {name,t}.
 function addHtaFrom(lines, src, mem){
   const c=getCtx(); if (!c.chatMetadata || !Array.isArray(lines) || !lines.length) return 0;
   mem=mem||buildMemory(c.chat);
   const list=htaOf().slice(), turn=turnNow(c)||0; let n=0;
   for (const x of lines) { const e=typeof x==='string' ? {name:'', t:x} : x, t=String(e.t||'').trim(), g=ganTen(e.name, mem);
     if (!normTxt(t) || list.some(o=>cungTen(o,g) && (normTxt(o.t)===normTxt(t) || ganGiong(o.t,t)))) continue;
     list.push(Object.assign({ t, turn, at:Date.now()+n, src:src||'tomtat' }, g)); n++; }
   if (n) saveHta(list);
   return n;
 }
 const addNotesFrom=addHtaFrom;
 function gopHs(list){ return gopGanGiong(list,(o,e)=>cungTen(o,e) && ganGiong(o.t,e.t)); }
 // Một lần mỗi chat: dồn Lưu ý ngoài vai và Đính chính vào Hồ sơ Hứa Thất An, gộp dòng trùng, đánh số lại từ 1.
 function gopTrung(force){
   try {
     const c=getCtx(); if (!c.chatMetadata || (!force && c.chatMetadata.dp_gop_v===3)) return 0;
     migrateHta();
     const ns=notesOf(), cl=chinhOf().list, hs=htaOf();
     if (ns.length || cl.length) c.chatMetadata.dp_bak152={ notes:ns, chinh:c.chatMetadata.dp_chinh||null, hta:hs };
     const all=[...ns.filter(n=>n.turn!==undefined).map(n=>({t:n.t, key:'', npc:'', turn:n.turn||0, at:n.at, src:n.src||'luuy'})), ...hs,
       ...cl.map(e=>{ const hta=!e.key && (!e.npc || laTenHTA(e.npc)); return {t:e.t, key:hta?'':(e.key||''), npc:hta?'':(e.npc||''), turn:e.turn||0, src:'dinhchinh'}; })];
     const g=gopHs(all);
     c.chatMetadata.dp_gop_v=3; c.chatMetadata.dp_notes=[]; c.chatMetadata.dp_chinh={seq:0, list:[]};
     saveHta(g.list.map(n=>Object.assign({},n,{id:0})), true);
     if (ns.length || cl.length) tell('info','Đã dồn '+ns.length+' lưu ý ngoài vai và '+cl.length+' đính chính vào Hồ sơ Hứa Thất An'+(g.n?', gộp '+g.n+' dòng trùng':'')+'. Còn '+g.list.length+' dòng.',{timeOut:12000});
     else if (g.n) tell('info','Đã gộp '+g.n+' dòng trùng ở Hồ sơ Hứa Thất An.',{timeOut:10000});
     return g.n;
   } catch (e) { console.warn('[Đại Phụng gộp trùng]', e); return 0; }
 }
 // Sau khi tóm tắt: thay Hồ sơ Hứa Thất An bằng bản AI đã gộp (AI không xuất khối, hoặc xuất rỗng khi danh sách cũ đang có, thì giữ bản cũ).
 function thayDanhSach(parsed, extra, mem){
   const c=getCtx(); if (!c.chatMetadata) return '';
   const turn=turnNow(c)||0, cu=htaOf();
   const ai=[...(parsed.hta||[]), ...(parsed.notes||[]).map(t=>({name:'', t})), ...(parsed.chinh||[])];
   let hs=cu, thay=false;
   if (parsed.hasHta && (ai.length || !cu.length)) { hs=ai.map((e,i)=>Object.assign({t:e.t, turn, at:Date.now()+i, src:'tomtat'}, ganTen(e.name, mem))); thay=true; }
   else if (ai.length) for (const e of ai) { const g=ganTen(e.name, mem); if (!hs.some(o=>cungTen(o,g) && ganGiong(o.t,e.t))) hs=[...hs, Object.assign({t:e.t, turn, at:Date.now()+hs.length, src:'tomtat'}, g)]; }
   for (const t of [...(extra||[]), ...(parsed.extraHta||[])]) if (!hs.some(n=>!n.key && !n.npc && ganGiong(n.t,t))) hs=[...hs, {t, key:'', npc:'', turn, at:Date.now()+hs.length, src:'goi'}];
   const g=gopHs(hs), txt=a=>a.map(n=>(n.key||n.npc||'')+'|'+n.t).join('\n');
   if (txt(g.list)===txt(cu)) return '';
   saveHta(thay ? g.list.map(n=>Object.assign({},n,{id:0})) : g.list, thay);
   return 'Hồ sơ Hứa Thất An: '+cu.length+' → '+g.list.length+' dòng';
 }
 function doiHs(id, t){ const list=htaOf().slice(), i=list.findIndex(e=>e.id===id); if (i<0) return false; if (t===null) list.splice(i,1); else list[i]=Object.assign({},list[i],{t}); saveHta(list); return true; }
 const HTA_MOVED='(công cụ giữ ở sổ trí nhớ, mục Hồ sơ Hứa Thất An)';
 function cutNguoiChoi(text){
   const L=String(text||'').split('\n'), a=L.findIndex(l=>/^[\s>*`•\-]*\**NGƯỜI CHƠI\**\s*[:：]/u.test(l));
   if (a<0) return { text:String(text||''), items:[] };
   const cut=L[a].search(/[:：]/u), label=L[a].slice(0,cut).replace(/[*`]+$/u,''), body=[L[a].slice(cut+1)]; let b=a+1;
   while (b<L.length) { const l=L[b]; if (!l.trim() || NPC_HEAD.test(l) || /^\s*\[(?:\d+\.|PHỤ LỤC)/u.test(l) || /^\s*Hồ sơ (?:NPC|Hứa Thất An) đã/u.test(l)) break; body.push(l); b++; }
   const items=body.join('\n').split(/\n|;|；|\s\|\s/u).map(t=>t.replace(/^\s*(?:[-–•*]|\d+[.)])\s*/u,'').replace(/[*`]+/gu,'').trim()).filter(t=>t.length>=6 && !t.startsWith('(công cụ') && !/^(không( có)?|chưa có|không rõ)[.。]?$/iu.test(t));
   L.splice(a, b-a, label+': '+HTA_MOVED);
   return { text:L.join('\n'), items };
 }

 function migrateHta(){
   try {
     const c=getCtx(); if (!c.chatMetadata) return 0;
     const mem=buildMemory(c.chat); if (mem.packetIndex<0) return 0;
     const items=cutNguoiChoi(c.chat[mem.packetIndex].mes).items; if (!items.length) return 0;
     const key=fnv(items.join('|')); if (c.chatMetadata.dp_hta_moved===key) return 0;
     c.chatMetadata.dp_hta_moved=key;
     const n=addHtaFrom(items,'goi',mem); if (!n) { try { (c.saveMetadataDebounced||c.saveMetadata)?.call(c); } catch {} }
     if (n) tell('info','Đã chuyển '+n+' dòng hồ sơ Hứa Thất An từ gói ký ức sang nút Trí nhớ.',{timeOut:10000});
     return n;
   } catch (e) { console.warn('[Đại Phụng chuyển hồ sơ người chơi]', e); return 0; }
 }
 // 1.42: dòng "Lưu ý ngoài vai và thói quen đã giao" của bảng trạng thái: script tự lấy các mục ra, không nhờ AI.
 const LUUY_MOVED='(công cụ giữ ở sổ trí nhớ, mục Hồ sơ Hứa Thất An)';
 function takeLabel(text, re){
   const L=String(text||'').split('\n'), a=L.findIndex(l=>re.test(l));
   if (a<0) return { text:String(text||''), items:[] };
   const cut=L[a].search(/[:：]/u), label=L[a].slice(0,cut).replace(/[*`]+$/u,''); let body=[L[a].slice(cut+1)], b=a+1;
   const ind=l=>(String(l).match(/^\s*/u)||[''])[0].length, empty=!L[a].slice(cut+1).trim();
   while (b<L.length && /^\s*(?:[-–•*]|\d+[.)])\s+\S/u.test(L[b]) && (ind(L[b])>ind(L[a]) || (empty && !/^\s*(?:[-–•*]|\d+[.)])\s*\**(Thế giới|Cảnh hiện tại|Quan hệ|Trạng thái|Hành trang|Tài sản|Nhiệm vụ|Thời gian|Vị trí|Tu vi|Chỉ số|Điểm dừng|Lưu ý ngoài vai|Thói quen)/iu.test(L[b])))) { body.push(L[b]); b++; }
   const items=body.join('\n').split(/\n|;|；|\s\|\s|•/u).map(t=>t.replace(/^\s*(?:[-–•*]|\d+[.)])\s*/u,'').replace(/[*`]+/gu,'').trim()).filter(t=>t.length>=6 && !t.startsWith('(công cụ') && !/^(không( có)?|chưa có|无)[.。]?$/iu.test(t));
   L.splice(a, b-a, label+': '+LUUY_MOVED);
   return { text:L.join('\n'), items };
 }
 // Lấy cả dòng "Lưu ý ngoài vai…" (bảng trạng thái) lẫn dòng "Thói quen đã giao" (mục nào cũng nhận).
 function takeLuuY(text){
   const r1=takeLabel(text, /^[\s>*`•\-]*Lưu ý ngoài vai[^:：\n]{0,40}[:：]/iu), r2=takeLabel(r1.text, /^[\s>*`•\-]*Thói quen(?: đã giao)?\s*[:：]/iu);
   return { text:r2.text, items:[...r1.items, ...r2.items] };
 }
 // 1.45: gói mới không còn mục [5.] và dòng Quan hệ; AI có viết ra thì script cắt.
 function cutSec5(text){
   const L=String(text||'').split('\n'), a=L.findIndex(l=>/^\s*\[5\./u.test(l)); if (a<0) return { text:String(text||''), items:[] };
   let b=a+1; while (b<L.length && !/^\s*\[(?:\d+\.|PHỤ LỤC)/u.test(L[b])) b++;
   const items=sec5Lines(L.slice(a,b).join('\n')); L.splice(a, b-a);
   return { text:L.join('\n').replace(/\n{3,}/g,'\n\n'), items };
 }
 function cutQuanHe(text){ const L=String(text||'').split('\n'), a=L.findIndex(l=>/^[\s>*`•\-]*Quan hệ\s*[:：]/iu.test(l)); if (a<0) return String(text||''); L.splice(a,1); return L.join('\n'); }

 function migrateLuuY(){
   try {
     const c=getCtx(); if (!c.chatMetadata) return 0;
     const mem=buildMemory(c.chat); if (mem.packetIndex<0) return 0;
     const items=takeLuuY(c.chat[mem.packetIndex].mes).items; if (!items.length) return 0;
     const key=fnv(items.join('|')); if (c.chatMetadata.dp_luuy_moved===key) return 0;
     c.chatMetadata.dp_luuy_moved=key;
     const n=addHtaFrom(items, 'goi', mem); if (!n) { try { (c.saveMetadataDebounced||c.saveMetadata)?.call(c); } catch {} }
     if (n) tell('info','Đã chuyển '+n+' mục ở dòng Lưu ý ngoài vai và thói quen đã giao của gói ký ức sang Hồ sơ Hứa Thất An.',{timeOut:10000});
     return n;
   } catch (e) { console.warn('[Đại Phụng chuyển lưu ý]', e); return 0; }
 }
 function migrateSec5(){
   try {
     const c=getCtx(); if (!c.chatMetadata || c.chatMetadata.dp_sec5_moved) return 0;
     const mem=buildMemory(c.chat); if (mem.packetIndex<0) return 0;
     const n=addHtaFrom(sec5Lines(c.chat[mem.packetIndex].mes), 'goi', mem);
     c.chatMetadata.dp_sec5_moved=true; try { (c.saveMetadataDebounced||c.saveMetadata)?.call(c); } catch {}
     if (n) tell('info','Đã chuyển '+n+' dòng ở mục 5 của gói ký ức sang Hồ sơ Hứa Thất An (xem, sửa, xoá ở nút Trí nhớ).',{timeOut:10000});
     return n;
   } catch (e) { console.warn('[Đại Phụng chuyển mục 5]', e); return 0; }
 }
 function memoryPrompt(data) {
   try {
     migrateSec5(); migrateLuuY(); migrateHta(); gopTrung();
     if (!data || data.dryRun || !Array.isArray(data.chat) || !data.chat.length) return;
     migrateNotes();
     const c=getCtx(), mem=buildMemory(c.chat), keys=presentKeys(mem, c.chat), full=compacting;
     const asst=[]; data.chat.forEach((m,i)=>{ if (m && m.role==='assistant' && typeof m.content==='string') asst.push(i); });
     if (full) asst.forEach(idx=>{ data.chat[idx].content=data.chat[idx].content.replace(GOIY_LINE,''); });
     if (!full) asst.forEach((idx,n)=>{ const back=asst.length-1-n; let t=data.chat[idx].content;
       if (back>=2) t=t.replace(AJ_STRIP,'');
       t=t.replace(GOIY_LINE,'');
       if (back>=1) t=t.replace(MINI_LINE,'').replace(LOOP_LINE,'');
       data.chat[idx].content=t.replace(/\n{3,}/g,'\n\n').trimEnd(); });
     insertCanon(data);
     packetInPrompt(data, mem, keys, full);
     if (oocFor && c.chat.length>oocFor.idx+1) oocFor=null;      // đã có tin mới sau lượt đó
     if (oocFor && !full) { data.__dpTail=data.__dpTail||[]; data.__dpTail.push(oocFor.fresh
       ? '[LỆNH NGOÀI VAI của người chơi: '+oocFor.text+'\nLượt GM trả lời tin cuối của người chơi phải theo lời dặn này. Không nhắc tới lệnh này trong lời kể. Nếu lời dặn là đính chính sự thật thì ghi dòng 正 trong 【暗记】 như luật; chỉ là lời dặn về cách viết thì không ghi 正.]'
       : '[LỆNH NGOÀI VAI của người chơi: '+oocFor.text+'\nNgười chơi yêu cầu viết lại lượt GM trả lời tin cuối của người chơi. Bản cũ của lượt đó (chỉ để biết phải sửa gì; KHÔNG phải diễn biến đã xảy ra, không kể tiếp từ nó):\n«\n'+oocFor.old+'\n»\nViết lại lượt đó theo lời người chơi: hoàn tác hệ quả của bản cũ, giữ cùng số Turn, in đủ 【暗记】, 💡 Gợi ý và Mini-Status như luật. Không nhắc tới lệnh này trong lời kể. Nếu lời người chơi là đính chính sự thật thì ghi dòng 正 trong 【暗记】 như luật; chỉ là lời dặn về cách viết thì không ghi 正.]'); applyTail(data); }
     const hasAny=Object.keys(mem.npc).length || Object.values(mem.chung).some(Boolean) || Object.keys(mem.xian).length || mem.su.length || htaOf().length;
     if (!hasAny) return;
     lastMemory=memoryText(mem, keys, full);
     let at=firstTurn(data.chat); const pi=data.chat.findIndex(m=>m && typeof m.content==='string' && (m.content.includes(WB_MARK) || isPacketText(m.content))); if (pi>=at) at=pi+1;   // ngay sau gói ký ức
     data.chat.splice(at,0,{ role:'system', content:lastMemory });
     applyTail(data);
   } catch (err) { console.warn('[Đại Phụng trí nhớ]', err); }
 }
 // ==== 1.36: NÚT TRÍ NHỚ: SỬA, XOÁ, RÀ LẠI HỒ SƠ HỨA THẤT AN ====
 let khungNho=null, raState=[];
 function dongKhungNho(){ if (khungNho) { khungNho.remove(); khungNho=null; } }
 async function hoiSua(title, cur){ const c=getCtx(); try { const v=await c.callGenericPopup('<b>'+esc(title)+'</b>', c.POPUP_TYPE.INPUT ?? 3, cur, {okButton:'Lưu',cancelButton:'Hủy',rows:4}); return (v===false||v===null||v===undefined)?null:String(v).trim(); } catch { return null; } }
 function parseRa(text){
   const out=[];
   for (const raw of String(text||'').normalize('NFC').split(NL1)) {
     const m=raw.match(/^[ >*`•-]*([DLH])[ ]*([0-9]+)[ ]*[｜|][ ]*(xo[aá]|xóa|sửa|sua)[ ]*[｜|][ ]*(.+)/iu); if (!m) continue;
     const del=!/^s/iu.test(m[3]); let why=m[4], moi=''; while (why && ' *`'.includes(why.slice(-1))) why=why.slice(0,-1);
     if (!del) { const k=why.search(/[｜|]/u); if (k<0) continue; moi=why.slice(k+1).trim(); why=why.slice(0,k).trim(); if (moi.length<4) continue; }
     out.push({loai:m[1].toUpperCase(), so:Number(m[2]), del, why, moi});
   }
   return out;
 }
 async function raLai(){
   const c=getCtx(), mem=buildMemory(c.chat), hs=htaOf();
   if (!hs.length) { tell('info','Hồ sơ Hứa Thất An chưa có dòng nào để rà.'); return null; }
   if (busy) { tell('info','Đang bận việc khác, chờ xong rồi rà.'); return null; }
   const L=['[LỆNH HỆ THỐNG: RÀ LỜI DẶN]',
     'Dưới đây là các dòng của Hồ sơ Hứa Thất An đang lưu (mã H; gồm cả lời dặn ngoài vai và điều người chơi đã sửa; dòng có [tên] là điều về NPC đó). Đối chiếu từng dòng với tình trạng hiện tại của ván: tu vi, ngày, quan hệ, việc đã xảy ra.',
     'Chỉ nêu dòng đã lỗi thời, đã sai so với hiện tại, hoặc trùng ý với dòng khác. Dòng còn đúng thì bỏ qua.',
     'Trả lời đúng một code block, mỗi dòng một mục, viết tiếng Việt, theo một trong hai dạng:',
     '<mã>｜xoá｜<lý do ngắn>',
     '<mã>｜sửa｜<lý do ngắn>｜<câu mới thay cho dòng cũ>',
     'Không có dòng nào thì ghi: không',
     'Lý do và câu mới chỉ dùng điều Hứa Thất An đã biết.',
     'Danh sách:'];
   hs.forEach(e=>L.push('H'+e.id+': '+((e.key||e.npc)?'['+chinhName(e,mem)+'] ':'')+e.t));
   busy=true;
   try {
     const rs=parseRa(await askGM(c, L.join(NL1))); raState=[];
     for (const r of rs) {
       const e=hs.find(x=>x.id===r.so); if (e && !raState.some(x=>x.id===e.id)) raState.push({loai:'H', id:e.id, cu:e.t, del:r.del, why:r.why, moi:r.moi});
     }
     return raState;
   } catch (e) { tell('error','Rà lại không thành công: '+((e&&e.message)||e),{timeOut:10000}); return null; }
   finally { busy=false; }
 }
 // 1.41: một dòng cho biết đang chạy bản nào và lấy từ đâu.
 function statusLine(){
   const c=getCtx(), LS=(()=>{ try { return HOST.localStorage; } catch { return null; } })();
   const verIn=k=>{ try { return (String(LS?.getItem(k)||'').slice(0,400).match(/Bản (\d+(?:\.\d+)+)/)||[])[1]||''; } catch { return ''; } };
   const sFrom=verIn('dp_script_gh_v1')===SCRIPT_VER ? 'GitHub' : (verIn('dp_script_cache_v1')===SCRIPT_VER ? 'Google Doc' : 'trong thẻ');
   const a=activeRules(c), tt=ttOf(a.text), rFrom=a.online ? (rulesFetched?'GitHub, '+(ghVia[RULES_FILE]||'?'):'bản GitHub đã lưu') : (rulesFetched?'trong thẻ, GitHub không mới hơn':'trong thẻ, chưa tải được GitHub');
   const cn=canonOf(c), cFrom=cn && cn.online ? (canonFetched?'GitHub, '+(ghVia[CANON_PTR]||'?'):'bản GitHub đã lưu') : (canonFetched?'trong thẻ':'trong thẻ, chưa tải được GitHub');
   return 'Script '+SCRIPT_VER+' ('+sFrom+') · Luật '+(tt?'TT'+tt[1]:'không rõ')+' ('+rFrom+') · Canon '+((cn && (cn.ten||cn.file))||'không có')+' ('+cFrom+')';
 }
 function moKhungNho(){
   migrateNotes(); migrateSec5(); migrateLuuY(); migrateHta(); gopTrung();
   const c=getCtx(), d=HOST.document, mem=buildMemory(c.chat), keys=presentKeys(mem, c.chat);
   dongKhungNho();
   const box=d.createElement('div'); box.className='dp-khung-nho';
   box.style.cssText='position:fixed;left:6px;right:6px;top:5vh;bottom:5vh;overflow:auto;z-index:9000;padding:12px 14px 16px;border-radius:12px;background:rgba(24,24,26,.98);color:#eee;font:14px/1.55 system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.6);text-align:left;';
   const el=(tag,t,css)=>{ const e=d.createElement(tag); if (t) e.textContent=t; if (css) e.style.cssText=css; return e; };
   const NEN='rgba(255,255,255,.14)';
   const nut=(t,fn,css)=>{ const b=el('button',t,'margin:0 0 0 6px;min-width:36px;height:32px;padding:0 10px;border:0;border-radius:8px;background:'+NEN+';color:#fff;font-size:14px;cursor:pointer;flex:none;'+(css||'')); b.type='button'; b.addEventListener('click',ev=>{ ev.preventDefault(); ev.stopPropagation(); fn(b); }); return b; };
   const xoa2=fn=>b=>{ if (b.dataset.sure) { fn(); return; } b.dataset.sure='1'; b.textContent='Xoá?'; b.style.background='#a33'; setTimeout(()=>{ try { delete b.dataset.sure; b.textContent='✕'; b.style.background=NEN; } catch {} },3000); };
   const bo=ra=>{ raState=raState.filter(x=>x!==ra); };
   const top=el('div','','display:flex;align-items:center;margin-bottom:6px;'); top.appendChild(el('div','Sổ trí nhớ GM','flex:1;font-weight:700;font-size:15px;'));
   top.appendChild(nut('Rà lại', async b=>{ if (b.disabled) return; b.disabled=true; b.textContent='Đang rà…'; const r=await raLai(); if (r && !r.length) tell('success','AI không thấy dòng nào lỗi thời.'); if (khungNho===box) moKhungNho(); }));
   top.appendChild(nut('Đóng',()=>dongKhungNho())); box.appendChild(top);
   try { box.appendChild(el('div', statusLine(), 'opacity:.75;font-size:12px;')); } catch (e) { console.warn('[Đại Phụng tình trạng]', e); }
   const head=t=>box.appendChild(el('div',t,'margin-top:10px;font-weight:600;opacity:.85;'));
   const dong=(txt, onSua, onXoa, ra, onTheo)=>{
     const w=el('div','','padding:8px 0;border-top:1px solid rgba(255,255,255,.12);'), r=el('div','','display:flex;align-items:flex-start;');
     r.appendChild(el('div',txt,'flex:1;white-space:pre-wrap;word-break:break-word;')); r.appendChild(nut('✎',onSua)); r.appendChild(nut('✕',xoa2(onXoa))); w.appendChild(r);
     if (ra) {
       const g=el('div','','margin-top:6px;padding:8px;border-radius:8px;background:rgba(255,200,80,.14);');
       g.appendChild(el('div',(ra.del?'Đề nghị xoá: ':'Đề nghị sửa: ')+ra.why)); if (!ra.del) g.appendChild(el('div','→ '+ra.moi,'margin-top:4px;font-weight:600;'));
       const h=el('div','','margin-top:6px;'); h.appendChild(nut(ra.del?'Xoá':'Sửa theo đề nghị',()=>onTheo(ra),'margin-left:0;')); h.appendChild(nut('Giữ',()=>{ bo(ra); moKhungNho(); })); g.appendChild(h); w.appendChild(g);
     }
     box.appendChild(w);
   };
   const hs=htaOf();
   head('Hồ sơ Hứa Thất An ('+hs.length+')');
   if (!hs.length) box.appendChild(el('div','Chưa có.','opacity:.7;'));
   hs.forEach(e=>{ const ra=raState.find(x=>x.id===e.id);
     dong(hsLine(e,mem),
       async ()=>{ const v=await hoiSua('Sửa dòng #'+e.id, e.t); if (v) { doiHs(e.id, v); bo(ra); moKhungNho(); } },
       ()=>{ doiHs(e.id, null); bo(ra); moKhungNho(); },
       ra, r=>{ doiHs(e.id, r.del?null:r.moi); bo(r); moKhungNho(); }); });
   head('Ghi chú GM gửi kèm lượt tới');
   box.appendChild(el('div', Object.keys(mem.npc).length+' NPC trong sổ, '+keys.size+' người đang có mặt hoặc vừa được nhắc.','opacity:.8;'));
   const txt=memoryText(mem, keys, false), cut=txt.indexOf('暗记汇总');
   box.appendChild(el('pre', cut>=0?txt.slice(cut):txt, 'white-space:pre-wrap;font-size:12px;margin:6px 0 0;'));
   d.body.appendChild(box); khungNho=box;
 }
 async function showMemory() {
   try { moKhungNho(); } catch (e) { console.warn('[Đại Phụng trí nhớ]', e); tell('error','Không mở được sổ trí nhớ: '+((e&&e.message)||e),{timeOut:8000}); }
 }

 // ==== 1.7: TỰ ĐỔI MODEL KHI HẾT LƯỢT ====
 const DEF_ORDER=['gemini-helium','gemini-4-hydrogen','gemini-3.8-flash','gemini-3.6-flash','gemini-4-neon','gemini-4-argon','gemini-3.1-pro-preview'];   // 1.75: thêm Helium; Helium, Hydrogen lên trước; Neon trước Argon
 const LS=(()=>{ try { return HOST.localStorage; } catch { return null; } })();
 const readJSON=(k,d)=>{ try { const v=LS&&LS.getItem(k); return v?JSON.parse(v):d; } catch { return d; } };
 const writeJSON=(k,v)=>{ try { LS&&LS.setItem(k,JSON.stringify(v)); } catch {} };
 try { if (readJSON('dp_model_order_v',0)!==5) { writeJSON('dp_model_order', DEF_ORDER); writeJSON('dp_model_order_v',5); } } catch {}   // 1.19: ghi đè thứ tự cũ một lần
 const autoOn=()=>readJSON('dp_model_auto',true)!==false;   // 1.25
 const order=()=>{ const o=readJSON('dp_model_order',null); return Array.isArray(o)&&o.length?o:DEF_ORDER; };
 const dayKey=()=>new Date(Date.now()-8*3600e3).toISOString().slice(0,10);   // lượt miễn phí hồi lúc nửa đêm giờ Thái Bình Dương
 const srcOf=c=>String(c.chatCompletionSettings?.chat_completion_source||'');
 const isCustom=c=>srcOf(c)==='custom';
 const isGoogle=c=>srcOf(c)==='makersuite' || isCustom(c);
 const rawModel=c=>String((isCustom(c)?c.chatCompletionSettings?.custom_model:c.chatCompletionSettings?.google_model)||'');
 // Proxy đặt tên kiểu "pg-gemini-3.8-flash": tách tiền tố để thứ tự vẫn ghi tên gốc.
 function splitModel(c){ const raw=rawModel(c); if (!isCustom(c)) return {pre:'', base:raw}; const hit=[...order()].sort((a,b)=>b.length-a.length).find(x=>raw.endsWith(x)); return hit?{pre:raw.slice(0,raw.length-hit.length), base:hit}:{pre:'', base:raw}; }
 const curModel=c=>splitModel(c).base;
 function setModel(m) {
   const c=getCtx();
   try {
     const $=HOST.jQuery||HOST.$, doc=HOST.document;
     if (isCustom(c)) {
       const full=splitModel(c).pre+m;
       for (const sel of ['#custom_model_id','#model_custom_select']) { const el=doc.querySelector(sel); if (!el) continue;
         if (el.tagName==='SELECT' && ![...el.options].some(o=>o.value===full)) el.appendChild(new HOST.Option(full,full));
         if ($) $(el).val(full).trigger('input').trigger('change'); else { el.value=full; el.dispatchEvent(new HOST.Event('input',{bubbles:true})); el.dispatchEvent(new HOST.Event('change',{bubbles:true})); } }
       if (c.chatCompletionSettings && c.chatCompletionSettings.custom_model!==full) { c.chatCompletionSettings.custom_model=full; try { c.saveSettingsDebounced?.(); } catch {} }
       return;
     }
     const el=doc.querySelector('#model_google_select');
     if (el) {
       if (![...el.options].some(o=>o.value===m)) el.appendChild(new HOST.Option(m,m));
       if ($) $(el).val(m).trigger('change'); else { el.value=m; el.dispatchEvent(new HOST.Event('change',{bubbles:true})); }
     }
   } catch (e) { console.warn('[Đại Phụng đổi model]', e); }
   if (!isCustom(c) && curModel(c)!==m && c.chatCompletionSettings) { c.chatCompletionSettings.google_model=m; try { c.saveSettingsDebounced?.(); } catch {} }
 }
 let retries=[];
 function regenerate() {
   const c=getCtx();
   try { if (typeof c.generate==='function') { c.generate('normal'); return; } } catch {}
   try { if (typeof triggerSlash==='function') { triggerSlash('/trigger'); return; } } catch {}
   try { const doc=HOST.document, ta=doc.querySelector('#send_textarea'); if (ta && !ta.value) doc.querySelector('#send_but')?.click(); } catch {}
 }
 function onQuota(detail, kind, noRetry) {
   if (!autoOn()) return null;   // 1.25: đã tắt tự đổi model
   const c=getCtx(); if (!isGoogle(c)) return null;
   const m=curModel(c), het=readJSON('dp_model_het',{}), day=dayKey(), tam=kind==='busy';
   if (!tam) { het[m]=day; writeJSON('dp_model_het',het); }
   const o=order(), from=o.indexOf(m);
   const next=[...o.slice(from+1), ...o.slice(0, Math.max(0,from))].find(x=>x!==m && het[x]!==day);
   if (!next) { tell('error', tam ? 'Model đang quá tải và không còn model nào khác trong danh sách; thử gửi lại sau ít phút.' : 'Mọi model trong danh sách đã hết lượt hôm nay (lượt hồi khoảng 14–15 giờ chiều giờ Việt Nam).',{timeOut:15000}); return null; }
   if (tam) { const back=readJSON('dp_model_tam',null); if (!back) writeJSON('dp_model_tam',m); }
   setModel(next);
   const now=Date.now(); retries=retries.filter(t=>now-t<120000); 
   tell('warning',m+(tam?' đang quá tải (503). Lượt này dùng tạm ':' hết lượt hôm nay. Đã chuyển sang ')+next+((busy||noRetry)?'.':', đang gửi lại…'),{timeOut:8000});
   if (!noRetry && !busy && retries.length<order().length) { retries.push(now); keepTamOnce=true; setTimeout(regenerate,1500); }
   else if (tam) keepTamOnce=true;   // 1.57: không tự gửi lại: lần gen kế tiếp vẫn dùng model tạm
   setTimeout(updateCounter,800);
   return next;
 }
 HOST.__dpOnQuota=onQuota;
 // Phân loại lỗi: hết lượt (đánh dấu cả ngày) hay quá tải tạm thời (chỉ đổi cho lượt đó).
 function errKind(status, t){ t=String(t||''); if (status===429 || /RESOURCE_EXHAUSTED|quota|rate.?limit|too many requests|exceeded your|limit (?:reached|exceeded)|daily limit|free tier|status 429|\b429\b|额度|配额|用尽|上限|次数已/i.test(t)) return 'quota'; if (status===503 || status===502 || status===504 || /status 50[234]|\b50[234]\b|UNAVAILABLE|overloaded|high demand|try again later|temporarily|DEADLINE_EXCEEDED|timed? ?out|繁忙|过载/i.test(t)) return 'busy'; return ''; }
 // Có bản app ghi lỗi API thành một tin của GM ("[API Error] …") thay vì báo lỗi: xoá tin đó rồi xử lý như trên.
 let lastErrAt=-1;
 // 1.57: bỏ bản vuốt lỗi (bản đang hiện, là bản cuối) của lượt GM số i; lượt và các bản cũ giữ nguyên.
 async function boBanVuot(i){
   const c=getCtx(), m=c.chat[i]; if (!m || !Array.isArray(m.swipes) || m.swipes.length<2) return false;
   const n=m.swipes.length;
   try { if (typeof c.executeSlashCommandsWithOptions==='function') { await c.executeSlashCommandsWithOptions('/delswipe',{showOutput:false}); if ((c.chat[i]?.swipes||[]).length<n) return true; } } catch {}
   try { const b=HOST.document.querySelector('#chat .mes[mesid="'+i+'"] .swipe_left'); if (b) { b.click(); return true; } } catch {}
   return false;
 }
 // 1.73: tự vuốt thêm một bản mới cho lượt GM cuối.
 function vuotLai(i){
   try { const c=getCtx(), m=c.chat[i]; if (i!==c.chat.length-1 || !m || m.is_user) return false;
     if (Array.isArray(m.swipes) && Number.isInteger(m.swipe_id) && m.swipe_id<m.swipes.length-1) { tell('warning','Đang không ở bản vuốt cuối nên không tự vuốt; vuốt tay để thử lại.',{timeOut:8000}); return false; }   // 1.74
   } catch { return false; }
   try { const b=HOST.document.querySelector('#chat .mes[mesid="'+i+'"] .swipe_right'); if (b) { b.click(); return true; } } catch {}
   try { if (typeof triggerSlash==='function') { triggerSlash('/swipes-swipe'); return true; } } catch {}
   tell('warning','Không bấm được nút vuốt; vuốt tay để thử lại.',{timeOut:8000}); return false;
 }
 // 1.57: sau lỗi ở một bản vuốt: bỏ bản lỗi; đang viết lại theo OOC thì tự viết lại theo đúng lời OOC (đã đổi model), không thì báo.
 async function sauVuotLoi(i, nx){
   if (gen.vuotXong) return; gen.vuotXong=true;
   const c=getCtx(), m=c.chat[i]; if (!m || m.is_user) return;
   const t=String(m.mes||'').trim(), hong=!t || t==='...' || isErrText(t);
   const n0=Array.isArray(m.swipes) ? m.swipes.length : 0;
   const bo=hong ? await boBanVuot(i) : false;
   const mat=!hong || (getCtx().chat[i]?.swipes||[]).length<n0;   // 1.74: bản lỗi đã mất thật; chỉ lùi về bản trước (không xoá được) thì không tự vuốt, kẻo quay lại đúng bản lỗi
   const ooc=oocFor && !oocFor.fresh && oocFor.idx===i;
   if (ooc && mat) {
     const now=Date.now(); retries=retries.filter(x=>now-x<120000);
     if (retries.length<order().length && !busy) { retries.push(now); keepTamOnce=true; const note=oocFor.text; setTimeout(()=>rewriteLast(note),1500); tell('warning','Lượt viết lại theo OOC bị lỗi. '+(nx?'Đã đổi sang '+nx+', ':'')+'đang viết lại theo đúng lời dặn cũ…',{timeOut:8000}); return; }
   }
   if (!ooc && nx && mat) {   // 1.73: bản vuốt lỗi: đổi model rồi tự vuốt lại
     const now=Date.now(); retries=retries.filter(x=>now-x<120000);
     if (retries.length<order().length && !busy) { retries.push(now); keepTamOnce=true; setTimeout(()=>vuotLai(i),1500); tell('warning','Bản vuốt bị lỗi'+(bo?', đã bỏ':'')+'. Đã đổi sang '+nx+', đang vuốt lại…',{timeOut:8000}); return; }
   }
   tell('warning','Bản vuốt bị lỗi'+(bo?' đã bỏ, lượt GM giữ nguyên':'')+'.'+(nx?' Đã đổi sang '+nx+'.':'')+(ooc?' Lời OOC vẫn giữ; bấm OOC để thử lại.':' Vuốt để thử lại.'),{timeOut:12000});
 }
 async function onApiErrorMessage(){
   try {
     if (!autoOn()) return;   // 1.25
     const c=getCtx(), i=c.chat.length-1, m=c.chat[i];
     if (!m || m.is_user || i===lastErrAt) return;
     const t=String(m.mes||''); if (!isErrText(t)) return;
     lastErrAt=i;
     // Lỗi rơi vào một bản vuốt (gen lại, viết lại theo OOC) của lượt đã có bản khác: KHÔNG xoá cả lượt, chỉ đổi model và báo.
     if (Array.isArray(m.swipes) && m.swipes.length>1) {
       let nx=null; if (!gen.handled) { gen.handled=true; const k=errKind(0,t)||'busy'; const md=curModel(c); nx=onQuota(t,k,true); ghiLoi({ model:md, text:t.slice(0,600), via:'tin', kind:k, act: nx ? 'đổi sang '+nx+', bỏ bản vuốt lỗi' : 'không đổi model, bỏ bản vuốt lỗi' }); }
       lastErrAt=-1; await sauVuotLoi(i, nx); return;
     }
     let gone=false;
     try { if (typeof c.deleteLastMessage==='function') { await c.deleteLastMessage(); gone=true; } } catch {}
     if (!gone) try { if (typeof c.executeSlashCommandsWithOptions==='function') { await c.executeSlashCommandsWithOptions('/del 1',{showOutput:false}); gone=true; } } catch {}
     lastErrAt=-1;
     if (!gone) return;
     await genError(0, t, 'tin');
   } catch (e) { console.warn('[Đại Phụng lỗi API]', e); }
 }
 // Sau một lượt dùng tạm vì quá tải: lượt người chơi gửi kế tiếp quay về model cũ (nếu nó chưa bị đánh dấu hết lượt).
 let keepTamOnce=false;
 // 1.19: thứ tự là ưu tiên thật. Trước mỗi lượt gen thật: dùng model đứng cao nhất chưa hết lượt hôm nay.
 // Chỉ làm khi model đang chọn nằm trong danh sách (đang dùng model ngoài danh sách thì để yên).
 function pickTop(){
   try {
     writeJSON('dp_model_tam',null);
     if (!autoOn()) return;   // 1.25
     const c=getCtx(); if (!isGoogle(c)) return;
     const o=order(), cur=curModel(c); if (!o.includes(cur)) return;
     const het=readJSON('dp_model_het',{}), day=dayKey(), top=o.find(x=>het[x]!==day);
     if (top && top!==cur) { setModel(top); tell('info','Dùng '+top+' (ưu tiên cao nhất còn lượt).'); setTimeout(updateCounter,800); }
   } catch (e) { console.warn('[Đại Phụng chọn model]', e); }
 }
 function restoreTam(){ if (!autoOn()) return; const back=readJSON('dp_model_tam',null); if (!back) return; writeJSON('dp_model_tam',null); const het=readJSON('dp_model_het',{}); if (het[back]===dayKey()) return; const c=getCtx(); if (curModel(c)!==back) { setModel(back); tell('info','Quay lại '+back+'.'); } }
 try { if (tavern_events.MESSAGE_RECEIVED) eventOn(tavern_events.MESSAGE_RECEIVED, ()=>setTimeout(onApiErrorMessage,200)); if (tavern_events.GENERATION_STARTED) eventOn(tavern_events.GENERATION_STARTED, (type, _opts, dryRun)=>{ if (dryRun || type==='quiet') return; if (keepTamOnce) { keepTamOnce=false; return; } pickTop(); }); else if (tavern_events.MESSAGE_SENT) eventOn(tavern_events.MESSAGE_SENT, restoreTam); } catch (e) { console.warn('[Đại Phụng lỗi API]', e); }
 // ==== 1.46: BẮT MỌI LỖI KHI GEN, CHỜ 60 GIÂY CHƯA CÓ PHẢN ỨNG THÌ ĐỔI MODEL ====
 // gen: lượt gen thật đang chạy (không tính chạy thử, quiet, impersonate).
 let gen={ id:0, type:'normal', t0:0, startLen:0, seen:false, alive:false, done:true, endAt:0, handled:false };
 // Bản app không có sự kiện bắt đầu gen: coi mỗi lệnh gen đi qua mạng là một lượt mới (như cách cũ).
 const GS_OK=!!tavern_events.GENERATION_STARTED;
 const CONN_ERR=/could not connect|ECONNREFUSED|Failed to fetch|NetworkError|connection refused|target service|ERR_CONNECTION|ENOTFOUND|socket hang up|Load failed/i;
 const streamOn=c=>c.chatCompletionSettings?.stream_openai===true;
 // 1.83: giọng Gemini qua GG Gateway
 const GG_NU=['Zephyr','Kore','Leda','Aoede','Callirrhoe','Autonoe','Despina','Erinome','Laomedeia','Achernar','Gacrux','Pulcherrima','Vindemiatrix','Sulafat'], GG_NAM=['Puck','Charon','Fenrir','Orus','Enceladus','Iapetus','Umbriel','Algieba','Algenib','Rasalgethi','Alnilam','Schedar','Achird','Zubenelgenubi','Sadachbia','Sadaltager'];
 const GG_GIONG=[...GG_NU,...GG_NAM], GG_CAU_THU='Đây là giọng đọc thử. Hắn bước ra sân, trời đã tối hẳn, gió thổi lạnh qua mái ngói.';
 const GG_MODEL='pg-gemini-3.8-flash-tts', GG_URL='http://127.0.0.1:18080', GG_LUOT=4000, GG_GIU=40, GG_RAM=80*1024*1024, GG_DIA=300*1024*1024;
 const ggToiDa=()=>{ const n=Number(readJSON('dp_doc_gg_khuc',0)); return n>=500 && n<=8000 ? Math.round(n) : GG_LUOT; };   // số chữ tối đa một lần tạo
 let ggCoNut=false;   // app có cho script tự thêm nút "Gen lại" không
 // 1.87, 1.90: nguồn giọng đọc: 'may' = giọng hệ thống, 'gg' = Gemini qua GG Gateway, 'vv' = ViVút, 'vn' = VieNeu (hai cái sau chạy trong app). Chưa chọn thì theo công tắc cũ dp_doc_gg.
 const docNguon=()=>{ const n=readJSON('dp_doc_nguon',''); return (n==='may'||n==='gg'||n==='vv'||n==='vn') ? n : (readJSON('dp_doc_gg',false)===true ? 'gg' : 'may'); };
 const tiengOn=()=>docNguon()!=='may';   // đọc bằng tiếng tạo sẵn (Gemini hoặc ViVút), khác với giọng hệ thống đọc từng câu
 const NGUON_TEN={may:'giọng máy', gg:'Gemini', vv:'ViVút', vn:'VieNeu'};
 const VV_VER='1.0.1', VV_SHA='75818306360b2bfa5ce3c145b495f701a04f661f', VV_GOC='https://cdn.jsdelivr.net/gh/ning16th3-ops/daiphung-userscripts@'+VV_SHA+'/tauritavern/vivut-'+VV_VER+'/src/';
 const VV_GIONG=[['mai-anh','Mai Anh (nữ, miền Bắc)'],['duc-tri','Đức Trí (nam, miền Bắc)'],['kim-thanh','Kim Thanh (nữ, miền Nam)'],['adam','Adam (nam, miền Nam)']];
 const VN_VER='0.5.0', VN_SHA='4f9d749b7ae7cd4498709be497c99f84aace92c2', VN_GOC='https://cdn.jsdelivr.net/gh/ning16th3-ops/daiphung-userscripts@'+VN_SHA+'/tauritavern/vieneu-web-'+VN_VER+'/';
 const VN_KHUC=600, VN_HZ=48000;   // VieNeu: mỗi phần của lượt tối đa VN_KHUC chữ (đơn vị lưu, và điểm đặt chân khi nhảy chỗ); tiếng nhả ra ở VN_HZ
 const VN_GIONG=[["Ngọc Linh","nữ, Bắc, kể chuyện"],["Quỳnh Anh","nữ, Bắc, đọc truyện"],["Đoan Trang","nữ, Bắc, tự nhiên"],["Trúc Ly","nữ, Bắc, tự nhiên"],["Ngọc Huyền","nữ, Bắc, đọc tự nhiên"],["Mai Anh","nữ, Bắc, tin tức"],["Thanh Bình","nam, Bắc, kể chuyện"],["Thiện Minh","nam, Bắc, kể chuyện"],["Thiền Tâm Đức","nam, Bắc, kể chuyện"],["Adam bựa","nam, Bắc, tự nhiên"],["Hải Đăng","nam, Bắc, tự nhiên"],["Phạm Tuyên","nam, Bắc, tự nhiên"],["Quốc Tuấn","nam, Bắc, tự nhiên"],["Xuân Vĩnh","nam, Bắc, tự nhiên"],["Minh Đức","nam, Bắc, tin tức"],["Ngọc Trân","nữ, Trung, tự nhiên"],["Quang Sơn","nam, Trung, tự nhiên"],["Thục Đoan","nữ, Nam, kể chuyện"],["Kim Thanh","nữ, Nam, đọc truyện"],["Mỹ Duyên","nữ, Nam, đọc truyện"],["Thùy Dung","nữ, Nam, tin tức"],["Thái Sơn","nam, Nam, kể chuyện"],["Đức Trí","nam, Nam, đọc truyện"],["Adam","nam, Nam, đọc tự nhiên"],["Minh Triết","nam, Nam, tin tức"]];
 const vnGiong=()=>{ const g=readJSON('dp_vn_giong',''); return VN_GIONG.some(x=>x[0]===g) ? g : VN_GIONG[0][0]; };
 const vvGiong=()=>{ const g=readJSON('dp_vv_giong',''); return VV_GIONG.some(x=>x[0]===g) ? g : VV_GIONG[0][0]; };
 const ggChu=k=>{ const v=readJSON(k,''); return typeof v==='string' ? v.trim() : ''; };
 const ggGiong=()=>ggChu('dp_doc_gg_giong')||GG_GIONG[0];
 const ggModel=()=>ggChu('dp_doc_gg_model')||GG_MODEL;
 const ggDanSach=t=>String(t||'').replace(/[|\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,300);   // dấu | là vách ngăn giữa tên giọng và lời dặn
 const ggDan=()=>ggDanSach(ggChu('dp_doc_gg_dan'));
 const ggGui=()=>{ const d=ggDan(); return d ? ggGiong()+'|'+d : ggGiong(); };
 const ggGoc=u=>{ const s=String(u||'').trim().replace(/\/+$/,'').replace(/\/v1(?:beta)?$/i,'').replace(/\/+$/,''); return /^https?:\/\/[^\s\/]+/i.test(s) ? s : ''; };   // đường TTS của app tự thêm /v1beta
 const ggUrlTu=c=>{ const s=c.chatCompletionSettings||{}; return ggGoc(isCustom(c)?s.custom_url:s.reverse_proxy) || ggGoc(s.reverse_proxy) || ggGoc(s.custom_url) || GG_URL; };
 function ggNoi(c){ const s=c.chatCompletionSettings||{}; return { url: ggGoc(ggChu('dp_doc_gg_url')) || ggUrlTu(c), khoa: ggChu('dp_doc_gg_khoa') || String(s.proxy_password||'').trim() }; }
 const docAm=()=>{ const a=Number(readJSON('dp_doc_am',100)); return a>=0 && a<=100 ? Math.round(a) : 100; };   // 1.82: âm lượng đọc, phần trăm; 100 = như cũ
 const docToc=()=>{ const r=Number(readJSON('dp_doc_toc',0)); return r>=0.5 && r<=3 ? Math.round(r*10)/10 : 0; };   // 1.77: tốc độ đọc người chơi đặt; 0 = chưa đặt
 const wdGiay=()=>{ const g=Number(readJSON('dp_wd_giay',60)); return g>=10 && g<=900 ? Math.round(g) : 60; };
 const wdMs=()=>Number(HOST.__dpWdMs)||wdGiay()*1000;
 function ghiLoi(o){ writeJSON('dp_model_loi_cuoi', Object.assign({ at:Date.now() }, o)); }
 const isErrText=t=>/^\s*\[API Error\]/i.test(String(t||''));
 // Lượt hỏng có để lại tin GM rỗng thì xoá; tin đã có chữ thì không gửi lại tự động (tránh hai tin GM liền nhau).
 async function prepRetry(){
   const c=getCtx();
   if (gen.type!=='normal' && gen.type!=='regenerate') return false;
   const i=c.chat.length-1, m=c.chat[i];
   if (!m || m.is_user || i<gen.startLen) return true;
   const t=String(m.mes||'').trim();
   if (t && t!=='...' && !isErrText(t)) return false;   // 1.69: lượt đã có chữ thì không bao giờ xoá để gửi lại
   try { if (typeof c.deleteLastMessage==='function') { await c.deleteLastMessage(); return true; } } catch {}
   try { if (typeof c.executeSlashCommandsWithOptions==='function') { await c.executeSlashCommandsWithOptions('/del 1',{showOutput:false}); return true; } } catch {}
   return false;
 }
 // Mọi lỗi khi gen đi qua đây. via: mạng, luồng, rỗng, thông báo, tin, chờ. forceKind: 'busy' cho trường hợp chờ quá lâu.
 async function genError(status, text, via, forceKind){
   try {
     text=String(text||'').replace(/\s+/g,' ').trim().slice(0,600);
     const c=getCtx(), m=curModel(c), tracked=!gen.done || Date.now()-gen.endAt<8000, active=tracked || via==='tin';
     if (!active && via!=='mạng') return null;
     if (tracked) { if (gen.handled) return null; gen.handled=true; }
     if (!autoOn()) { ghiLoi({ model:m, text, via, act:'không đổi: đang tắt tự đổi model' }); return null; }
     if (!isGoogle(c)) { ghiLoi({ model:m, text, via, act:'không đổi: nguồn kết nối là '+(srcOf(c)||'không rõ')+', không phải Google hay Custom' }); return null; }
     if (CONN_ERR.test(text)) { ghiLoi({ model:m, text, via, act:'không đổi: không kết nối được GGGateway, đổi model không giúp được' }); tell('error','Không kết nối được GGGateway. Mở GGGateway xem còn chạy không rồi gửi lại.',{timeOut:15000}); return null; }
     let k=forceKind || errKind(status, text), la='';
     if (!k && (via==='rỗng' || /bộ lọc|content_filter|SAFETY|PROHIBITED|BLOCKLIST/i.test(text))) { k='busy'; la=' (lượt rỗng hay bị chặn, không tính lỗi lạ)'; }   // 1.62
     if (!k) { const st=readJSON('dp_model_loila',{}), n=(st.model===m ? Number(st.n)||0 : 0)+1; writeJSON('dp_model_loila',{ model:m, n }); k = n>=2 ? 'quota' : 'busy'; la = n>=2 ? ' (lỗi lạ hai lượt liền)' : ' (lỗi lạ)'; }
     if (gen.type==='swipe' && active) {   // 1.57: lỗi ở bản vuốt: không gửi lại kiểu thường; bỏ bản lỗi, OOC thì viết lại
       const next=onQuota(text, k, true);
       ghiLoi({ model:m, text, via, kind:k, act:(next ? (k==='quota' ? 'đánh dấu hết lượt hôm nay'+la+', chuyển sang '+next : 'đổi tạm sang '+next+la) : 'không còn model nào để đổi')+', bản vuốt lỗi' });
       setTimeout(()=>{ const cc=getCtx(); sauVuotLoi(cc.chat.length-1, next); },600);
       return next;
     }
     const noRetry = !active || !(await prepRetry());
     const next=onQuota(text, k, noRetry);
     ghiLoi({ model:m, text, via, kind:k, act: next ? (k==='quota' ? 'đánh dấu hết lượt hôm nay'+la+', chuyển sang '+next : 'đổi tạm sang '+next+la) + (noRetry ? ', không tự gửi lại' : ', gửi lại') : 'không còn model nào để đổi' });
     if (next && noRetry && active) tell('warning','Lượt này dừng vì lỗi. Đã đổi sang '+next+'; bấm gửi lại hoặc vuốt để viết lại.',{timeOut:12000});
     return next;
   } catch (e) { console.warn('[Đại Phụng lỗi gen]', e); return null; }
 }
 // Đọc bản sao của luồng trả về: lỗi nằm bên trong luồng, hay luồng không có gì.
 // 1.66: gói dữ liệu có chữ thật (lời hay phần suy nghĩ), không tính gói rỗng.
 function coChu(o){
   try {
     const ch=o?.choices?.[0], d=ch?.delta||ch?.message||{};
     for (const v of [d.content, d.reasoning, d.reasoning_content, d.thinking, ch?.text]) if (typeof v==='string' && v.trim()) return true;
     const parts=o?.candidates?.[0]?.content?.parts; if (Array.isArray(parts) && parts.some(x=>typeof x?.text==='string' && x.text.trim())) return true;
   } catch {}
   return false;
 }
 // 1.95: số token đầu vào thật của lượt (OpenAI: usage.prompt_tokens; Gemini: usageMetadata.promptTokenCount).
 function tokVao(o){ try { const a=Number(o?.usage?.prompt_tokens); if (a>0) return a; const b=Number(o?.usageMetadata?.promptTokenCount); return b>0?b:0; } catch { return 0; } }
 // 1.95: ghi số đó vào tin GM mà lượt này sinh ra. Chỉ lượt thường, viết lại, vuốt; không ghi cho lượt viết tiếp, lượt chạy ngầm.
 function ghiVao(g){
   try {
     if (!g || g!==gen || !(g.vao>0)) return false;
     if (g.type!=='normal' && g.type!=='regenerate' && g.type!=='swipe') return false;
     const c=getCtx(), i=c.chat.length-1, m=c.chat[i];
     if (!m || m.is_user || m.is_system) return false;
     if (i < (g.type==='normal' ? g.startLen : g.startLen-1)) return false;
     if (!m.extra || typeof m.extra!=='object') m.extra={};
     if (m.extra.dp_vao===g.vao) return true;
     m.extra.dp_vao=g.vao; setTimeout(updateCounter,0); return true;
   } catch (e) { console.warn('[Đại Phụng ghi số token]', e); return false; }
 }
 async function scanStream(res, g){
   try {
     const rd=res.body.getReader(), TD=HOST.TextDecoder||TextDecoder, dec=new TD(); let buf='', any=false, evErr=false;
     for (;;) {
       const { value, done }=await rd.read(); if (done) break;
       buf+=dec.decode(value,{ stream:true });
       let i; while ((i=buf.indexOf(NL1))>=0) {
         const line=buf.slice(0,i).trim(); buf=buf.slice(i+1);
         if (/^event:\s*error/i.test(line)) { evErr=true; continue; }
         if (!line.startsWith('data:')) continue;
         const p=line.slice(5).trim(); if (!p || p==='[DONE]') continue;
         let o=null; try { o=JSON.parse(p); } catch {}
         if (evErr || (o && o.error)) { const er=o && o.error ? o.error : p; await genError(Number(er.code||er.status)||0, typeof er==='string' ? er : JSON.stringify(er), 'luồng'); try { rd.cancel(); } catch {} return; }
         any=true; if (coChu(o)) { gen.alive=true; gen.lastData=Date.now(); }
         if (g) { const tv=tokVao(o); if (tv>0) g.vao=tv; }
         const fr=o && (o.choices?.[0]?.finish_reason || o.candidates?.[0]?.finishReason || o.promptFeedback?.blockReason); if (fr) gen.lyDo=String(fr);
       }
     }
     if (!any && !gen.done) await genError(0,'Luồng trả về rỗng','rỗng');
     if (g && g.vao>0) { ghiVao(g); setTimeout(()=>ghiVao(g),400); setTimeout(()=>ghiVao(g),2000); }
   } catch (e) { console.warn('[Đại Phụng đọc luồng]', e); }
 }
 function wdFire(id){
   try {
     if (gen.id!==id || gen.done || gen.alive || !gen.seen || gen.handled) return;
     const c=getCtx(), giay=Math.round(wdMs()/1000); gen.wdStop=true;
     try { if (typeof c.stopGeneration==='function') c.stopGeneration(); else if (typeof HOST.stopAllGeneration==='function') HOST.stopAllGeneration(); else HOST.document.querySelector('#mes_stop')?.click(); } catch {}
     setTimeout(()=>{ genError(0,'Không có phản ứng đầu tiên sau '+giay+' giây','chờ','busy'); },1500);
   } catch (e) { console.warn('[Đại Phụng chờ phản hồi]', e); }
 }
 // 1.48–1.49: khi lượt GM viết xong: rung một phát và/hoặc kêu "ting", bật tắt riêng (mặc định rung bật, ting tắt).
 const rungOn=()=>readJSON('dp_rung',true)!==false, tingOn=()=>readJSON('dp_ting',false)===true;
 const cham3On=()=>readJSON('dp_cham3',true)!==false, tuDocOn=()=>readJSON('dp_tudoc',false)===true;   // 1.70
 const vnDanOn=()=>readJSON('dp_vn_dan',true)!==false;   // 1.92: giọng VieNeu phát ngay trong lúc tạo
 function ting(){ const AC=HOST.AudioContext||HOST.webkitAudioContext; if (!AC) return false; const ac=HOST.__dpAC||(HOST.__dpAC=new AC()); try { ac.resume?.(); } catch {} const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime; o.frequency.value=880; g.gain.setValueAtTime(0.15,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.25); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+0.26); return true; }
 async function rung(){
   try { const T=HOST.__TAURI__, inv=T?.core?.invoke || HOST.__TAURI_INTERNALS__?.invoke;
     if (typeof T?.haptics?.vibrate==='function') { await T.haptics.vibrate(200); return 'tauri'; }
     if (typeof inv==='function') { await inv('plugin:haptics|vibrate',{ duration:200 }); return 'tauri'; } } catch {}
   try { const nv=HOST.navigator; if (nv && typeof nv.vibrate==='function' && nv.vibrate(200)) return 'web'; } catch {}
   if (!readJSON('dp_rung_bao',false)) { writeJSON('dp_rung_bao',true); tell('info','Máy không cho rung.',{timeOut:8000}); }
   return '';
 }
 // 1.60: thông báo hệ thống qua phần thông báo của Tauri. Trả 'ok' | 'tuchoi' (không được cho phép) | 'khong' (không có) | 'loi'.
 function tauriNotif(){ const T=HOST.__TAURI__; return { N:T?.notification, inv:T?.core?.invoke || HOST.__TAURI_INTERNALS__?.invoke }; }
 async function tbQuyen(hoi){
   const {N, inv}=tauriNotif();
   if (N && typeof N.sendNotification==='function') { let ok=typeof N.isPermissionGranted==='function' ? await N.isPermissionGranted() : true; if (!ok && hoi && typeof N.requestPermission==='function') ok=(await N.requestPermission())==='granted'; return ok ? 'ok' : 'tuchoi'; }
   if (typeof inv==='function') { let ok=await inv('plugin:notification|is_permission_granted'); if (ok!==true && hoi) ok=(await inv('plugin:notification|request_permission'))==='granted'; return ok===true ? 'ok' : 'tuchoi'; }
   return 'khong';
 }
 async function thongBao(title, body){
   try {
     const q=await tbQuyen(false); if (q!=='ok') return q;
     const {N, inv}=tauriNotif();
     if (N && typeof N.sendNotification==='function') { await N.sendNotification({ title, body }); return 'ok'; }
     await inv('plugin:notification|notify', { options:{ title, body } }); return 'ok';
   } catch (e) { console.warn('[Đại Phụng thông báo]', e); return 'loi'; }
 }
 const appAn=()=>{ try { return HOST.document.visibilityState==='hidden'; } catch { return false; } };
 let tbLoi='';
 function xongLucNen(){ thongBao('Đại Phụng','GM đã viết xong.').then(r=>{ if (r!=='ok') tbLoi=r; }); }
 try {
   HOST.document.addEventListener('visibilitychange', ()=>{ if (appAn() || !tbLoi) return; const r=tbLoi; tbLoi=''; if (readJSON('dp_tb_bao',false)) return; writeJSON('dp_tb_bao',true);
     tell('info','Không gửi được thông báo khi app nằm nền'+(r==='tuchoi'?' (TauriTavern chưa được cho phép gửi thông báo).':'.'),{timeOut:10000}); });
   setTimeout(()=>{ if (appAn() || readJSON('dp_tb_hoi',false)) return; tbQuyen(false).then(q=>{ if (q!=='tuchoi') return; writeJSON('dp_tb_hoi',true); tbQuyen(true).catch(()=>{}); }).catch(()=>{}); },3000);   // hỏi quyền một lần, lúc app đang hiện
 } catch {}
 async function buzz(){
   const out=[];
   if (rungOn()) { const r=await rung(); if (r) out.push(r); }
   if (tingOn()) { let ok=false; try { ok=ting(); } catch {} if (ok) out.push('ting'); }
   return out.join('+');
 }
 // 1.73: tính theo giờ thật từ lúc gửi (Android giãn nhịp hẹn giờ khi nằm nền); nhịp tới sau quãng ngắt dài thì chờ thêm 3 giây (một lần) cho chữ dồn về rồi mới xét.
 function wdArm(id){
   const buoc=()=>Math.min(1000, wdMs()), t0=Date.now(); let last=t0, cho=0;
   const tick=()=>{
     if (gen.id!==id || gen.done || gen.alive || gen.handled) return;   // 1.69: có chữ thật rồi thì thôi canh
     const now=Date.now(); if (now-last>buoc()*4+1000 && !cho) cho=now+3000; last=now;   // chỉ chờ một lần, để nhịp giãn ~1 phút lúc nằm nền không hoãn mãi
     if (now-t0>=wdMs() && now>=cho) { wdFire(id); return; }
     setTimeout(tick, buoc());
   };
   setTimeout(tick, buoc());
 }
 function onGenStart(type, _opts, dryRun){
   if (dryRun || type==='quiet' || type==='impersonate') return;
   const c=getCtx();
   gen={ id:gen.id+1, type:type||'normal', t0:Date.now(), startLen:c.chat.length, seen:false, alive:false, done:false, endAt:0, handled:false, lastData:0, tokLen:0 };
   if (autoOn() && isGoogle(c) && streamOn(c) && (gen.type==='normal' || gen.type==='regenerate' || gen.type==='swipe')) wdArm(gen.id);
 }
 function onGenEnd(){ if (!gen.done) { gen.done=true; gen.endAt=Date.now(); } }
 // 1.61: người chơi tự bấm ngừng (không phải bộ canh của script dừng): bỏ qua mọi lỗi của lượt đó.
 function nguoiDung(){ if (gen.wdStop || gen.handled) return; gen.userStop=true; gen.handled=true; }
 try { HOST.document.addEventListener('click', ev=>{ try { const t=ev.target; if (t && t.closest && t.closest('#mes_stop') && !gen.done) nguoiDung(); } catch {} }, true); } catch {}
 // 1.56: lượt rỗng: đọc lý do dừng Google gửi kèm trong luồng.
 function lyDoRong(r){ const x=String(r||'');
   if (!x) return { ten:'Google không gửi lý do', loai:'' };
   if (/^(length|MAX_TOKENS)$/i.test(x)) return { ten:'hết token cho phép ('+x+')', loai:'token' };
   if (/content_filter|SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION|IMAGE_SAFETY|blocked/i.test(x)) return { ten:'bị bộ lọc của Google chặn ('+x+')', loai:'chan' };
   if (/^stop$/i.test(x)) return { ten:'model dừng bình thường mà không có chữ (stop)', loai:'' };
   return { ten:'lý do '+x, loai:'' };
 }
 function luotRong(){
   const L=lyDoRong(gen.lyDo), text='Lượt trả về rỗng: '+L.ten;
   if (L.loai==='token') { gen.handled=true; ghiLoi({ model:curModel(getCtx()), text, via:'rỗng', act:'không đổi model: model dùng hết số token cho phép (thường do phần suy nghĩ quá dài), đổi model không giúp được' });
     tell('warning','Lượt rỗng vì model dùng hết số token cho phép, thường do phần suy nghĩ quá dài. Nâng độ dài trả lời tối đa (Max Response Length) trong cài đặt API rồi gửi lại.',{timeOut:15000}); return; }
   genError(0, text, 'rỗng');
 }
 function onGenReceived(){
   try {
     const c=getCtx(), m=c.chat.at(-1); onGenEnd();
     if (!m || m.is_user) return;
     ghiVao(gen);
     const t=String(m.mes||'').trim();
     if (!t || t==='...') { const id=gen.id; setTimeout(()=>{ if (gen.id===id && !gen.handled && Date.now()-gen.endAt<8000) luotRong(); },800); return; }
     if (isErrText(t)) return;
     if (gen.t0 && !gen.buzzed && !busy && Date.now()-gen.endAt<10000) { gen.buzzed=true; buzz(); if (appAn()) xongLucNen();
       if (tuDocOn() && !doc.on) { const gid=gen.id; setTimeout(()=>{ try { const cc=getCtx(), i=lastGmAny(cc); if (gen.id===gid && !gen.handled && !doc.on && i>=0 && speechItems(cc.chat[i].mes).length) startDoc(i,0); } catch {} },400); }   // 1.70: tự đọc; đang đọc dở thì không cắt ngang (đọc tới lượt mới tự đọc tiếp)
     }
     const st=readJSON('dp_model_loila',{}); if (st.model && st.model===curModel(c)) writeJSON('dp_model_loila',{});
   } catch (e) { console.warn('[Đại Phụng nhận lượt]', e); }
 }
 try {
   if (tavern_events.GENERATION_STARTED) eventOn(tavern_events.GENERATION_STARTED, onGenStart);
   if (tavern_events.STREAM_TOKEN_RECEIVED) eventOn(tavern_events.STREAM_TOKEN_RECEIVED, txt=>{ const n=String(txt||'').trim().length; if (n>(gen.tokLen||0)) { gen.tokLen=n; gen.alive=true; gen.lastData=Date.now(); } });
   for (const ev of [tavern_events.GENERATION_ENDED, tavern_events.GENERATION_STOPPED].filter(Boolean)) eventOn(ev, onGenEnd);
   if (tavern_events.GENERATION_STOPPED) eventOn(tavern_events.GENERATION_STOPPED, nguoiDung);
   if (tavern_events.MESSAGE_RECEIVED) eventOn(tavern_events.MESSAGE_RECEIVED, ()=>setTimeout(onGenReceived,100));
 } catch (e) { console.warn('[Đại Phụng theo dõi gen]', e); }
 HOST.__dpGenError=genError;
 try {
   if (!HOST.__dpFetchWrapped && typeof HOST.fetch==='function') {
     const orig=HOST.fetch.bind(HOST);
     HOST.fetch=async function(input, init) {
       let isGen=false;
       try { isGen=/\/api\/backends\/chat-completions\/generate/.test(String(input?.url||input||'')); if (isGen && !GS_OK) gen={ id:gen.id+1, type:'normal', t0:Date.now(), startLen:getCtx().chat.length, seen:true, alive:false, done:false, endAt:0, handled:false }; else if (isGen && !gen.done) gen.seen=true; } catch {}
       const gLuot=(isGen && !gen.done) ? gen : null;   // 1.95: lượt đang được theo dõi (lượt chạy ngầm thì không có)
       const res=await orig(input, init);
       try {
         if (isGen) {
           if (!res.ok) { const t=await res.clone().text(); HOST.__dpGenError?.(res.status, t, 'mạng'); }
           else if (/event-stream/i.test(res.headers?.get?.('content-type')||'') && res.body) scanStream(res.clone(), gLuot);
           else { gen.alive=true; if (gLuot) res.clone().json().then(o=>{ const tv=tokVao(o); if (tv>0) { gLuot.vao=tv; ghiVao(gLuot); setTimeout(()=>ghiVao(gLuot),400); setTimeout(()=>ghiVao(gLuot),2000); } }).catch(()=>{}); }
         }
       } catch {}
       return res;
     };
     HOST.__dpFetchWrapped=true;
   }
 } catch (e) { console.warn('[Đại Phụng bắt lỗi hết lượt]', e); }
 try { if (!HOST.__dpGgInput) { HOST.__dpGgInput=true; HOST.document.addEventListener('change', ev=>{ const el=ev.target; if (!el || !el.id) return;
   if (el.id==='dp-doc-nguon') { const n=String(el.value||''); if (!NGUON_TEN[n]) { el.value=docNguon(); return; } try { stopDoc(); } catch {} writeJSON('dp_doc_nguon',n); tell('info','Nguồn giọng đọc: '+NGUON_TEN[n]+'.'); return; }
   if (el.id==='dp-vn-giong') { const g=String(el.value||''); if (!VN_GIONG.some(x=>x[0]===g)) { el.value=vnGiong(); return; } writeJSON('dp_vn_giong',g); tell('success','Giọng VieNeu: '+g+' ('+VN_GIONG.find(x=>x[0]===g)[1]+'). Áp dụng từ lần đọc kế tiếp.'); return; }
   if (el.id==='dp-vv-giong') { const g=String(el.value||''); if (!VV_GIONG.some(x=>x[0]===g)) { el.value=vvGiong(); return; } writeJSON('dp_vv_giong',g); tell('success','Giọng ViVút: '+VV_GIONG.find(x=>x[0]===g)[1]+'. Áp dụng từ lần đọc kế tiếp.'); return; }
   if (el.id==='dp-gg-giong') { const g=String(el.value||''); if (!GG_GIONG.includes(g)) { el.value=ggGiong(); return; } writeJSON('dp_doc_gg_giong',g); tell('success','Giọng Gemini: '+g+'. Áp dụng từ lần đọc kế tiếp.'); return; }
   if (el.id==='dp-gg-dan') { const t=ggDanSach(el.value); writeJSON('dp_doc_gg_dan',t); el.value=t; tell(t?'success':'info', t?'Lời dặn giọng: '+t+'. Áp dụng từ lần đọc kế tiếp.':'Lời dặn giọng: không dặn gì.'); return; }
   if (el.id==='dp-gg-url') { const t=String(el.value||'').trim(); if (!t) { writeJSON('dp_doc_gg_url',''); tell('info','Địa chỉ GG Gateway: tự lấy.'); return; } const g=ggGoc(t); if (!g) { el.value=ggChu('dp_doc_gg_url'); tell('warning','Địa chỉ phải bắt đầu bằng http:// hoặc https://.'); return; } writeJSON('dp_doc_gg_url',g); el.value=g; tell('success','Địa chỉ GG Gateway: '+g); return; }
   if (el.id==='dp-gg-khoa') { const t=String(el.value||'').trim(); writeJSON('dp_doc_gg_khoa',t); tell(t?'success':'info', t?'Đã lưu khoá GG Gateway.':'Khoá GG Gateway: tự lấy khoá proxy của app.'); return; }
   if (el.id==='dp-gg-khuc') { const r=Math.round(Number(String(el.value).trim())); if (!(r>=500 && r<=8000)) { el.value=ggToiDa(); tell('warning','Số chữ tối đa mỗi lần tạo phải từ 500 đến 8000.'); return; } writeJSON('dp_doc_gg_khuc',r); el.value=r; tell('success','Số chữ tối đa mỗi lần tạo: '+r+'. Áp dụng từ lần đọc kế tiếp.'); return; }
   if (el.id==='dp-gg-model') { const t=String(el.value||'').trim(); if (t && !/^[\w.\-:\/]+$/.test(t)) { el.value=ggChu('dp_doc_gg_model'); tell('warning','Tên model chỉ gồm chữ, số, dấu chấm, gạch.'); return; } writeJSON('dp_doc_gg_model',t); tell(t?'success':'info','Model đọc: '+(t||GG_MODEL+' (mặc định)')); return; }
 }, true); } } catch {}
 try { if (!HOST.__dpDocAmInput) { HOST.__dpDocAmInput=true; HOST.document.addEventListener('change', ev=>{ const el=ev.target; if (!el || el.id!=='dp-doc-am') return; const t=String(el.value).trim().replace(',','.'), r=Math.round(Number(t)); if (!t || !(r>=0 && r<=100)) { el.value=docAm(); tell('warning','Âm lượng đọc phải từ 0 đến 100.'); return; } writeJSON('dp_doc_am',r); el.value=r; tell('success','Âm lượng đọc: '+r+'%. Áp dụng từ lần đọc kế tiếp.'); }, true); } } catch {}
 try { if (!HOST.__dpDocTocInput) { HOST.__dpDocTocInput=true; HOST.document.addEventListener('change', ev=>{ const el=ev.target; if (!el || el.id!=='dp-doc-toc') return; const r=Math.round(Number(String(el.value).replace(',','.'))*10)/10; if (!(r>=0.5 && r<=3)) { el.value=docToc()||1; tell('warning','Tốc độ đọc phải từ 0,5 đến 3.'); return; } writeJSON('dp_doc_toc',r); el.value=r; tell('success','Tốc độ đọc: '+String(r).replace('.',',')+'. Áp dụng từ lần đọc kế tiếp.'); }, true); } } catch {}
 try { if (!HOST.__dpWdInput) { HOST.__dpWdInput=true; HOST.document.addEventListener('change', ev=>{ const el=ev.target; if (!el || el.id!=='dp-wd-giay') return; const g=Math.round(Number(el.value)); if (!(g>=10 && g<=900)) { el.value=wdGiay(); tell('warning','Số giây chờ phải từ 10 đến 900.'); return; } writeJSON('dp_wd_giay',g); tell('success','Chờ phản ứng đầu tiên tối đa '+g+' giây.'); }, true); } } catch {}
 // 1.71: các mục bật tắt nằm trong thân bảng Model, xếp dọc; bấm là đổi ngay.
 const stTxt=()=>autoOn()?'<b style="color:#7c7">BẬT</b>: mỗi lượt dùng model ưu tiên cao nhất còn lượt; hết lượt hay quá tải thì tự đổi và gửi lại.':'<b style="color:#e77">TẮT</b>: script không đổi model; lỗi hết lượt hay quá tải để nguyên cho người chơi tự xử lý.';
 const CONG_TAC=[
   {k:'auto', ten:'Tự đổi model', key:'dp_model_auto', on:()=>autoOn(), bao:on=>['Tự đổi model: '+(on?'BẬT':'TẮT')+'.', on?'success':'warning'], sau:on=>{ if (!on) writeJSON('dp_model_tam',null); }},
   {k:'rung', ten:'Rung khi có lượt GM mới', key:'dp_rung', on:()=>rungOn(), bao:on=>['Rung: '+(on?'BẬT':'TẮT')+'.','info'], sau:on=>{ if (on) { try { rung(); } catch {} } }},
   {k:'ting', ten:'Tiếng ting khi có lượt GM mới', key:'dp_ting', on:()=>tingOn(), bao:on=>['Tiếng ting: '+(on?'BẬT':'TẮT')+'.','info'], sau:on=>{ if (on) { try { ting(); } catch {} } }},
   {k:'tudoc', ten:'Tự đọc khi GM viết xong', key:'dp_tudoc', on:()=>tuDocOn(), bao:on=>['Tự đọc khi GM viết xong: '+(on?'BẬT':'TẮT')+'.','info'], sau:()=>{}},
   {k:'cham3', ten:'Chạm ba lần vào lời kể để đọc hoặc dừng', key:'dp_cham3', on:()=>cham3On(), bao:on=>['Chạm ba lần để đọc hoặc dừng: '+(on?'BẬT':'TẮT')+'.','info'], sau:()=>{}},
   {k:'vndan', ten:'Giọng VieNeu: phát ngay trong lúc tạo', key:'dp_vn_dan', on:()=>vnDanOn(), bao:on=>['Giọng VieNeu phát ngay trong lúc tạo: '+(on?'BẬT':'TẮT')+'.','info'], sau:()=>{}},
 ];
 const nutCT=on=>'<button type="button" class="menu_button dp-ct-nut" style="margin:0;min-width:4.5em;flex:0 0 auto;color:'+(on?'#7c7':'#e77')+'">'+(on?'BẬT':'TẮT')+'</button>';
 function congTacHtml(){ return '<div id="dp-congtac">'+CONG_TAC.map(t=>'<div class="dp-ct" data-k="'+t.k+'" style="display:flex;align-items:center;gap:8px;margin:6px 0;text-align:left"><span style="flex:1 1 auto;min-width:0;overflow-wrap:anywhere">'+esc(t.ten)+'</span>'+nutCT(t.on())+'</div>').join('')+'</div>'; }
 function doiCongTac(k, row){
   const t=CONG_TAC.find(x=>x.k===k); if (!t) return null;
   const on=!t.on(); writeJSON(t.key,on); try { t.sau(on); } catch {}
   try { if (row) { const b=row.querySelector('.dp-ct-nut'); if (b) b.outerHTML=nutCT(on); } if (k==='auto') { const el=HOST.document.getElementById('dp-auto-state'); if (el) el.innerHTML='Tự đổi model: '+stTxt(); } } catch {}
   const [m,kind]=t.bao(on); tell(kind,m); return on;
 }
 try { const doc=HOST.document; if (HOST.__dpCongTac) doc.removeEventListener('click',HOST.__dpCongTac,true); HOST.__dpCongTac=ev=>{ const b=ev.target&&ev.target.closest&&ev.target.closest('.dp-ct-nut'); if (!b) return; const row=b.closest('.dp-ct'); if (!row || !row.closest('#dp-congtac')) return; ev.preventDefault(); ev.stopPropagation(); doiCongTac(row.getAttribute('data-k'), row); }; doc.addEventListener('click',HOST.__dpCongTac,true); } catch {}
 async function editModels() {
   const c=getCtx(), het=readJSON('dp_model_het',{}), day=dayKey();
   const done=Object.entries(het).filter(([,d])=>d===day).map(([m])=>m);
   const html='<style>.popup:has(#dp-model-pop) .popup-input{width:100%;box-sizing:border-box;min-height:6.5em;font-size:1.05em;line-height:1.5}</style><b id="dp-model-pop" tabindex="-1" autofocus style="outline:none">Model</b><p id="dp-auto-state">Tự đổi model: '+stTxt()+'</p><p id="dp-dem-tin" style="opacity:.75;font-size:12px">'+esc(demTin||'Bộ đếm token: chưa tính xong.')+'</p>'+congTacHtml()+'<p>Nguồn giọng đọc <select id="dp-doc-nguon" style="width:auto;max-width:14em;display:inline-block">'+[['may','Giọng máy'],['gg','Gemini (qua GG Gateway)'],['vv','ViVút (chạy trong app)'],['vn','VieNeu (chạy trong app)']].map(([v,t])=>'<option value="'+v+'"'+(v===docNguon()?' selected':'')+'>'+t+'</option>').join('')+'</select> (lưu ngay khi đổi).</p><p>Chưa có phản ứng đầu tiên sau <input id="dp-wd-giay" type="number" min="10" max="900" step="5" value="'+wdGiay()+'" style="width:5em"> giây thì dừng, đổi tạm model, gửi lại (lưu ngay khi đổi số).</p><p>Tốc độ đọc <input id="dp-doc-toc" type="number" min="0.5" max="3" step="0.1" value="'+(docToc()||1)+'" style="width:5em"> (từ 0,5 đến 3; lưu ngay khi đổi số).</p><p>Âm lượng đọc <input id="dp-doc-am" type="number" min="0" max="100" step="5" value="'+docAm()+'" style="width:5em"> % (từ 0 đến 100; lưu ngay khi đổi số).</p><p>Giọng Gemini <select id="dp-gg-giong" style="width:auto;max-width:12em;display:inline-block">'+[['Nữ',GG_NU],['Nam',GG_NAM]].map(([ten,ds])=>'<optgroup label="'+ten+'">'+ds.map(g=>'<option value="'+g+'"'+(g===ggGiong()?' selected':'')+'>'+g+'</option>').join('')+'</optgroup>').join('')+'</select> <button type="button" id="dp-gg-thu" class="menu_button" style="display:inline-block;width:auto;margin:0 0 0 6px">Nghe thử</button>'+(ggCoNut?'':' <button type="button" id="dp-gg-genlai" class="menu_button" style="display:inline-block;width:auto;margin:0 0 0 6px">Gen lại lượt đang xem</button>')+'<br>(lưu ngay khi đổi; Nghe thử đọc một câu mẫu bằng giọng đang chọn, bấm lần nữa để dừng).</p><p>Giọng ViVút <select id="dp-vv-giong" style="width:auto;max-width:14em;display:inline-block">'+VV_GIONG.map(([v,t])=>'<option value="'+v+'"'+(v===vvGiong()?' selected':'')+'>'+t+'</option>').join('')+'</select> <button type="button" id="dp-vv-thu" class="menu_button" style="display:inline-block;width:auto;margin:0 0 0 6px">Nghe thử</button><br>(lưu ngay khi đổi; chạy trong app, không tốn lượt).</p><p>Giọng VieNeu <select id="dp-vn-giong" style="width:auto;max-width:15em;display:inline-block">'+VN_GIONG.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===vnGiong()?' selected':'')+'>'+esc(v+' ('+t+')')+'</option>').join('')+'</select> <button type="button" id="dp-vn-thu" class="menu_button" style="display:inline-block;width:auto;margin:0 0 0 6px">Nghe thử</button><br>(lưu ngay khi đổi; chạy trong app, không tốn lượt; lần đầu tải model khoảng 272 MB).</p><p>Lời dặn giọng<br><input id="dp-gg-dan" type="text" class="text_pole" autocomplete="off" value="'+esc(ggDan())+'" placeholder="để trống là không dặn gì"><br>(chỉ cho giọng Gemini; lưu ngay khi đổi; lời dặn không bị đọc thành tiếng; cần GG Gateway bản tts-build-2 trở lên).</p><details id="dp-gg-noi" style="margin:6px 0;text-align:left"><summary>Kết nối giọng Gemini</summary><p>Để trống ô nào thì script tự lấy ô đó. Lưu ngay khi đổi.</p><p>Địa chỉ GG Gateway<br><input id="dp-gg-url" type="text" class="text_pole" autocomplete="off" value="'+esc(ggChu('dp_doc_gg_url'))+'" placeholder="'+esc(ggUrlTu(c))+'"></p><p>Khoá GG Gateway<br><input id="dp-gg-khoa" type="password" class="text_pole" autocomplete="off" value="'+esc(ggChu('dp_doc_gg_khoa'))+'" placeholder="'+(String(c.chatCompletionSettings?.proxy_password||'').trim()?'tự lấy khoá proxy của app':'app chưa có khoá proxy, điền ở đây')+'"></p><p>Model đọc<br><input id="dp-gg-model" type="text" class="text_pole" autocomplete="off" value="'+esc(ggChu('dp_doc_gg_model'))+'" placeholder="'+GG_MODEL+'"></p><p>Số chữ tối đa mỗi lần tạo<br><input id="dp-gg-khuc" type="number" min="500" max="8000" step="100" value="'+ggToiDa()+'" style="width:7em"> (từ 500 đến 8000; lượt dài hơn số này thì chia thành nhiều phần).</p></details><p>Đang dùng: <b>'+esc(curModel(c)||'?')+'</b>'+(isGoogle(c)?(isCustom(c)?' qua proxy ('+esc(rawModel(c))+')':''):' (nguồn hiện tại không phải Google hay Custom)')+'.<br>Hết lượt hôm nay: '+(done.length?esc(done.join(', ')):'chưa có')+'.</p><p>Mỗi lượt script dùng model đứng đầu danh sách còn lượt. Thứ tự ưu tiên, cũng là thứ tự đổi khi hết lượt, ở ô dưới: mỗi dòng một model. Bấm OK là lưu thứ tự và xoá đánh dấu hết lượt. Để trống là về mặc định.</p>'+(()=>{ const L=readJSON('dp_model_loi_cuoi',null); if (!L) return '<p>Lỗi gần nhất: chưa có.</p>'; const d=new Date(L.at||0), hh=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' '+d.getDate()+'/'+(d.getMonth()+1); return '<p>Lỗi gần nhất ('+hh+(L.model?', '+esc(L.model):'')+', bắt qua '+esc(L.via||'?')+'): <i>'+esc(String(L.text||'').slice(0,240))+'</i><br>Script đã: '+esc(L.act||'?')+'.</p>'; })();
   let v;
   try { v=await c.callGenericPopup(html, c.POPUP_TYPE.INPUT ?? 3, order().join('\n'), {okButton:'Lưu',cancelButton:'Hủy',rows:Math.max(4,order().length+1),allowVerticalScrolling:true,onOpen:()=>{ try { const a=HOST.document.activeElement; if (a && a.classList && a.classList.contains('popup-input') && a.closest('.popup') && a.closest('.popup').querySelector('#dp-model-pop')) a.blur(); } catch {} }}); } catch { return; }
   if (v===false || v===null || v===undefined) return;
   const list=String(v).split(/[,\n]+/).map(x=>x.trim()).filter(Boolean);
   writeJSON('dp_model_order', list.length?list:DEF_ORDER); writeJSON('dp_model_het',{});
   tell('success','Thứ tự model: '+(list.length?list:DEF_ORDER).join(' → '));
 }

 // ==== 1.7: NÚT LỆNH NHANH VÀ OOC ====
 function fill(text) {
   try { const ta=HOST.document.querySelector('#send_textarea'); if (!ta) return null; ta.value=text; ta.dispatchEvent(new HOST.Event('input',{bubbles:true})); return ta; } catch { return null; }
 }
 function sendText(text) { const ta=fill(text); if (!ta) return; HOST.document.querySelector('#send_but')?.click(); }
 async function ask(title, hint, okText) {
   const c=getCtx();
   try { const v=await c.callGenericPopup('<b>'+esc(title)+'</b>'+(hint?'<p>'+hint+'</p>':''), c.POPUP_TYPE.INPUT ?? 3, '', {okButton:okText||'Gửi',cancelButton:'Hủy',rows:3}); return (v===false||v===null||v===undefined)?null:String(v).trim(); } catch { return null; }
 }
 function lastIsGm(c){ const i=lastGmIndex(c); return i>=0 ? i : -1; }
 // Lượt sẽ bị OOC nhắm tới: tin cuối không ẩn của chat.
 function oocTarget(c){
   for (let i=c.chat.length-1;i>=0;i--) { const m=c.chat[i]; if (!m || m.is_system) continue;
     const raw=String(m.mes||''), first=raw.replace(AJ_STRIP,'\n').replace(GOIY_LINE,'').replace(MINI_LINE,'').replace(LOOP_LINE,'').split('\n').map(l=>cleanLine(l)).find(Boolean)||'';
     return { idx:i, user:!!m.is_user, preview: first.length>70 ? first.slice(0,70)+'…' : first };
   }
   return null;
 }
 function rewriteLast(note) {
   const c=getCtx(), tg=oocTarget(c);
   if (!tg) { tell('info','Chat chưa có lượt nào để sửa. Muốn giữ lời dặn lâu dài thì chọn "Chỉ ghi nhớ".',{timeOut:8000}); return false; }
   if (tg.user) {   // câu trả lời của GM đã bị xoá: viết câu trả lời mới kèm lời dặn
     oocFor={ idx:c.chat.length, fresh:true, text:note, old:'', oldRaw:'', ids:[], sig:'', oldSwipe:null };
     regenerate(); return true;
   }
   const i=tg.idx, m=c.chat[i], raw=String(m.mes||'');
   const old=raw.replace(AJ_STRIP,'\n').replace(GOIY_LINE,'').replace(LOOP_LINE,'').replace(/\n{3,}/g,'\n\n').trim().slice(0,9000);
   oocFor={ idx:i, text:note, old, oldRaw:raw, ids:[], sig:'', oldSwipe:Number(m.swipe_id ?? 0) };
   const doc=HOST.document, mes=doc.querySelector('#chat .mes[mesid="'+i+'"]'), btn=mes&&mes.querySelector('.swipe_right');
   if (btn) { btn.click(); return true; }
   try { if (typeof triggerSlash==='function') { triggerSlash('/swipes-swipe'); return true; } } catch {}
   oocFor=null; tell('error','Không bấm được nút vuốt của lượt GM cuối nên chưa viết lại được. Cuộn xuống cuối chat rồi thử lại.',{timeOut:8000}); return false;
 }
 // Viết lại xong (không lỗi): xoá bản cũ của lượt đó.
 async function dropOldSwipe(c, i){
   try {
     const o=oocFor; if (!o || o.oldSwipe==null) return; const m=c.chat[i], k=o.oldSwipe; o.oldSwipe=null;
     if (i!==c.chat.length-1 || !m || !Array.isArray(m.swipes) || m.swipes.length<2 || Number(m.swipe_id)===k || k<0 || k>=m.swipes.length) return;
     if (typeof c.executeSlashCommandsWithOptions==='function') await c.executeSlashCommandsWithOptions('/delswipe '+(k+1), {showOutput:false});
     else if (typeof triggerSlash==='function') await triggerSlash('/delswipe '+(k+1));
   } catch (e) { console.warn('[Đại Phụng xoá bản cũ]', e); }
 }
 function addNote(t){ const list=htaOf().slice(); list.push({t, key:'', npc:'', at:Date.now(), turn:turnNow(getCtx()), src:'ooc'}); saveHta(list); }
 async function oocFlow(preset, mode) {
   const c=getCtx();
   let text=preset;
   if (text==null) text=await ask('Lưu ý ngoài vai (OOC)', 'Viết điều muốn GM sửa hoặc ghi nhớ.', 'Tiếp');
   if (!text) return;
   const pre=String(text).match(/^\s*[!\/](ooc|note)\b\s*([\s\S]*)$/iu);
   if (pre) { text=pre[2].trim(); if (!mode && pre[1].toLowerCase()==='note') mode='nho'; if (!text) return; }
   if (!mode) {
     let r;
     const tg=oocTarget(c), dich=!tg?'Chat chưa có lượt nào.':(tg.user?'GM viết câu trả lời mới cho tin cuối của người chơi: «'+esc(tg.preview)+'», theo lời dặn này.':'GM viết lại lượt cuối: «'+esc(tg.preview)+'». Viết xong thì bản cũ bị xoá.');
     try { r=await c.callGenericPopup('<b>Làm gì với lời dặn này?</b><p>'+esc(text)+'</p><p><b>Sửa lượt trước</b>: '+dich+' Nếu đây là đính chính sự thật, GM tự ghi lại kèm ngữ cảnh và nhớ lâu dài.<br><b>Chỉ ghi nhớ</b>: giữ nguyên câu này làm lời dặn lâu dài về cách chơi, cách viết; không viết lại.</p>', c.POPUP_TYPE.CONFIRM ?? 2, '', {okButton:'Sửa lượt trước', cancelButton:'Chỉ ghi nhớ'}); } catch { r=null; }
     if (r===null || r===undefined) return;
     mode=(r===true||r===1)?'sua':'nho';
   }
   if (mode==='sua') { if (rewriteLast(text)) tell('info','Đang cho GM viết lại lượt trước…'); }
   else { addNote(text); tell('success','Đã ghi vào Hồ sơ Hứa Thất An; áp dụng từ lượt tới.'); }
 }
 // 1.53: bỏ chặn !ooc / !note gõ tay; gỡ bộ chặn của bản cũ nếu còn.
 try { const doc=HOST.document; if (HOST.__dpInterceptSend) { doc.removeEventListener('click',HOST.__dpInterceptSend,true); doc.removeEventListener('keydown',HOST.__dpInterceptSend,true); HOST.__dpInterceptSend=null; } } catch {}
 try {
   eventOn(getButtonEvent('Trí nhớ'), showMemory);
   eventOn(getButtonEvent('Model'), editModels);
   eventOn(getButtonEvent('OOC'), ()=>oocFlow(null, null));
   eventOn(getButtonEvent('Skip'), async ()=>{ const v=await ask('Skip tới đâu?', 'Ví dụ: tới tối, tới giờ Thân, tới khi Khương Luật Trung về. Để trống thì dừng ở diễn biến mới đầu tiên.', 'Skip'); if (v!==null) sendText('!skip '+v); });
   eventOn(getButtonEvent('GM'), async ()=>{ const v=await ask('Hỏi GM ngoài vai', 'Hỏi về luật, phán định, logic. GM không kể truyện, không lộ canon chưa tới.', 'Hỏi'); if (v) sendText('!gm '+v); });
 } catch (e) { console.error('[Đại Phụng nút]', e); }

 // ==== 1.8: SỔ THẾ GIỚI GẮN CHAT ====
 // Gói ký ức (tin có KHÔI PHỤC TIẾN TRÌNH + [2. HỒ SƠ NHÂN VẬT]) được chép vào sổ thế giới gắn riêng chat này:
 // một mục "Ký ức chung" luôn bật (mọi phần trừ hồ sơ NPC, kèm danh sách NPC), mỗi NPC một mục bật khi tên xuất hiện.
 // Tin gói trong chat bị ẩn (như /hide) để không gửi trùng; app cắt lịch sử cũ cũng không mất gói.
 // Chỉ đụng các mục do script tạo (extra.dp='dp_kyuc'); mục người chơi tự viết trong sổ giữ nguyên.
 const WB_TAG='dp_kyuc', WB_MARK='【DP-GÓI ';
 const fnv=t=>{ let h=0x811c9dc5; const s=String(t||''); for (let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h.toString(16).padStart(8,'0'); };
 const thFn=n=>{ try { if (typeof globalThis[n]==='function') return globalThis[n]; } catch {} try { const T=HOST.TavernHelper; if (T && typeof T[n]==='function') return T[n].bind(T); } catch {} return null; };
 const isPacketText=t=>{ t=String(t||''); return t.includes(PACKET_MARK) && t.includes(SEC2); };
 function packetIndexOf(chat){ let p=-1; (chat||[]).forEach((m,i)=>{ if (m && isPacketText(m.mes)) p=i; }); return p; }
 const CJK=/[㐀-鿿]/u;
 // Biệt danh chung chung (viết thường, hoặc kiểu Bệ hạ, Đại sư) bật nhầm hồ sơ ở mọi lượt nên không làm từ khoá; tên Hán và tên Việt vẫn đủ.
 const ALIAS_STOP=/^(Bệ hạ|Hoàng thượng|Điện hạ|Đại sư|Tiên sư|Đại nhân|Nương nương|Công tử|Tiểu thư|Sư phụ|Sư tỷ|Sư huynh|Lão gia|Phu nhân|Số (một|hai|ba|bốn|năm|sáu|bảy|tám|chín))$/iu;
 function npcKeys(n){
   const out=[]; const al=(n.alias||[]).filter(a=>/^\p{Lu}/u.test(a) && !ALIAS_STOP.test(a));
   for (const k of [n.zh, n.vi, ...al]) { const v=String(k||'').trim(); if (!v) continue; if (CJK.test(v) ? v.length<2 : v.length<4) continue; if (!out.includes(v)) out.push(v); }
   return out;
 }
 function wbEntries(text, h){
   const pk=packetNpcs(text); if (!pk) return null;
   const heads=pk.npcs.map(n=>'  '+n.short).join('\n');
   const general=text.slice(0,pk.start).trimEnd()+'\n'+SEC2+'\n'+pk.head.replace(SEC2,'').trim()+'\nDanh sách NPC (hồ sơ đầy đủ của từng người tự hiện khi người đó có mặt hoặc được nhắc tới):\n'+heads+'\n'+text.slice(pk.end).replace(/^\n+/,'');
   const base={ enabled:true, probability:100, extra:{dp:WB_TAG, ver:h} };
   const list=[{ ...base, name:'Ký ức chung (gói '+h+')', content:WB_MARK+h+'】 Gói ký ức của ván, đã nạp sẵn.\n'+general,
     strategy:{ type:'constant', keys:[], keys_secondary:{logic:'and_any', keys:[]}, scan_depth:'same_as_global' },
     position:{ type:'after_character_definition', role:'system', depth:4, order:100 },
     recursion:{ prevent_incoming:true, prevent_outgoing:true, delay_until:null }, effect:{ sticky:null, cooldown:null, delay:null } }];
   pk.npcs.forEach((n,i)=>{ const keys=npcKeys(n); if (!keys.length) return;
     list.push({ ...base, name:'NPC: '+(n.vi||n.zh)+(n.zh&&n.vi?' ('+n.zh+')':''), content:'[Hồ sơ NPC trong gói ký ức]\n'+n.body,
       strategy:{ type:'selective', keys, keys_secondary:{logic:'and_any', keys:[]}, scan_depth:4 },
       position:{ type:'after_character_definition', role:'system', depth:4, order:200+i },
       recursion:{ prevent_incoming:true, prevent_outgoing:true, delay_until:null }, effect:{ sticky:6, cooldown:null, delay:null } }); });
   return { list, npcs:pk.npcs.length };
 }
 const wbReady=(c,h)=>!!(c.chatMetadata && c.chatMetadata.dp_wb_hash===h && c.chatMetadata.dp_wb_name);
 let wbBusy=false, wbWarned=false;
 async function hideMessage(c, i){
   if (c.chat[i]?.is_system) return true;
   try { if (typeof c.executeSlashCommandsWithOptions==='function') { await c.executeSlashCommandsWithOptions('/hide '+i, {showOutput:false}); if (c.chat[i]?.is_system) return true; } } catch {}
   try { if (typeof triggerSlash==='function') { await triggerSlash('/hide '+i); if (c.chat[i]?.is_system) return true; } } catch {}
   try { c.chat[i].is_system=true; await c.saveChat?.(); HOST.document.querySelector('#chat .mes[mesid="'+i+'"]')?.setAttribute('is_system','true'); return true; } catch { return false; }
 }
 async function syncWorldbook(){
   if (wbBusy || busy) return;
   const c=getCtx(); if (!c || !Array.isArray(c.chat) || c.groupId) return;
   const p=packetIndexOf(c.chat); if (p<0) return;
   // Gói người chơi tự dán: đợi GM trả lời xong (xác nhận điểm dừng) rồi mới chép và ẩn, để lượt đó GM còn thấy tin của người chơi.
   if (c.chat[p].is_user && !isPacket(c.chat[p]) && !c.chat[p].is_system && !c.chat.slice(p+1).some(m=>m && !m.is_user && !m.is_system && !/^\s*\[API Error\]/i.test(String(m.mes||'')))) return;
   const text=String(c.chat[p].mes||''), h=fnv(text);
   if (wbReady(c,h)) { if (!c.chat[p].is_system) await hideMessage(c,p); return; }
   const getOrCreate=thFn('getOrCreateChatWorldbook'), update=thFn('updateWorldbookWith');
   if (!getOrCreate || !update) { if (!wbWarned) { wbWarned=true; tell('warning','Không thấy hàm sổ thế giới của Tavern Helper; gói ký ức vẫn nằm trong chat như cũ.'); } return; }
   const built=wbEntries(text,h); if (!built) return;
   wbBusy=true;
   try {
     const md=c.chatMetadata;
     const name=await getOrCreate('current', md.dp_wb_name || ('Dai Phung ky uc '+new Date().toISOString().slice(0,16).replace(/[-:T]/g,'')));
     await update(name, wb=>{
       const mine=e=>e && e.extra && e.extra.dp===WB_TAG;
       const other=wb.filter(e=>!mine(e));
       const prev=wb.filter(e=>mine(e) && !e.extra.cu && e.extra.ver!==h).map(e=>({ ...e, enabled:false, name:'[cũ] '+e.name, extra:{ ...e.extra, cu:true } }));
       return [...other, ...prev, ...built.list];
     });
     if (getCtx().chatMetadata!==md) throw Error('Chat đã đổi khi đang chép.');
     md.dp_wb_name=name; md.dp_wb_hash=h;
     try { (c.saveMetadataDebounced||c.saveMetadata)?.call(c); } catch {}
     await hideMessage(c,p);
     tell('success','Đã chép gói ký ức vào sổ thế giới "'+name+'": 1 mục chung + '+(built.list.length-1)+' NPC. Tin gói trong chat đã ẩn khỏi lời nhắc.',{timeOut:8000});
   } catch (e) { console.warn('[Đại Phụng sổ thế giới]', e); tell('error','Chưa chép được gói vào sổ thế giới, gói vẫn nằm trong chat như cũ. Lỗi: '+String(e?.message||e),{timeOut:12000}); }
   finally { wbBusy=false; }
 }
 // Trong lời nhắc: sổ đã nạp (thấy dấu WB_MARK) thì bỏ tin gói nếu còn; sổ chưa nạp mà tin gói đã ẩn thì chèn lại gói (gọn) để không mất.
 function packetInPrompt(data, mem, keys, full){
   const c=getCtx(), p=packetIndexOf(c.chat); if (p<0) return;
   const text=String(c.chat[p].mes||''), h=fnv(text);
   const hasWb=data.chat.some(m=>m && typeof m.content==='string' && m.content.includes(WB_MARK+h+'】'));
   const idx=[]; data.chat.forEach((m,i)=>{ if (m && typeof m.content==='string' && isPacketText(m.content) && !m.content.includes(WB_MARK)) idx.push(i); });
   if (hasWb) {
     for (let k=idx.length-1;k>=0;k--) data.chat.splice(idx[k],1);
     if (full) { const pk=packetNpcs(text); if (pk) data.chat.splice(firstTurn(data.chat),0,{ role:'system', content:'[Hồ sơ đầy đủ mọi NPC trong gói ký ức, dùng để tóm]\n'+text.slice(pk.start,pk.end) }); }
     return;
   }
   if (idx.length) { if (!full && mem.packet) idx.forEach(i=>{ data.chat[i].content=trimPacket(data.chat[i].content, mem, keys); }); return; }
   data.chat.splice(firstTurn(data.chat),0,{ role:'system', content: WB_MARK+h+'】 Gói ký ức của ván, đã nạp sẵn.\n'+(full||!mem.packet ? text : trimPacket(text, mem, keys)) });
 }
 // 1.13: gói canon như tệp đính kèm: tin người chơi ở đầu lịch sử chat, sau luật (mô tả thẻ) và sổ thế giới.
 const CANON_HEAD='FILE ĐÍNH KÈM: ';
 let canonWarned=false;
 function canonOf(c){ try { if (canonOnline && canonOnline.text) return { file:canonOnline.file, text:canonOnline.text, online:true, ten:canonOnline.ten }; const ch=c.characters?.[c.characterId]; const x=ch?.data?.extensions?.dp_canon; return x && typeof x.text==='string' ? x : null; } catch { return null; } }
 function insertCanon(data){
   try {
     const c=getCtx(), cn=canonOf(c);
     if (!cn || !cn.text) { if (!canonWarned) { canonWarned=true; tell('warning','Thẻ không nạp được gói canon đính kèm; lượt này GM chơi không có canon. Thử tắt app mở lại, hoặc cài lại thẻ (Replace / Update).',{timeOut:15000}); } return; }
     const head=CANON_HEAD+(cn.file||'canon.txt');
     if (data.chat.some(m=>m && typeof m.content==='string' && m.content.startsWith(head))) return;
     data.chat.splice(firstTurn(data.chat),0,{ role:'user', content: head+'\n\n'+cn.text });
   } catch (e) { console.warn('[Đại Phụng canon]', e); }
 }
 function firstTurn(arr){ let i=0; while (i<arr.length && arr[i] && arr[i].role==='system') i++; return i; }
 try {
   for (const ev of [tavern_events.CHAT_CHANGED, tavern_events.MESSAGE_SENT, tavern_events.MESSAGE_UPDATED, tavern_events.MESSAGE_RECEIVED].filter(Boolean)) eventOn(ev, ()=>setTimeout(syncWorldbook,300));
 } catch (e) { console.warn('[Đại Phụng sổ thế giới]', e); }
 setTimeout(syncWorldbook,2000);

 // ==== 1.16–1.17: ĐỌC ====
 const synthApi=()=>{ try { const sy=HOST.speechSynthesis, U=HOST.SpeechSynthesisUtterance; return (sy && typeof sy.speak==='function' && typeof sy.cancel==='function' && typeof U==='function') ? {sy,U} : null; } catch { return null; } };
 const EMOJI=/[\p{Extended_Pictographic}️‍⃣▸►•]/gu;
 // 1.77: bỏ dấu ngoặc kép; "..." và "…" thành một nhịp ngắt (dấu phẩy), để giọng đọc không đọc tên dấu.
 const cleanLine=line=>String(line||'').replace(EMOJI,' ').replace(/[*_`#>|~]+/g,' ').replace(/[㐀-鿿豈-﫿]+/gu,' ')
   .replace(/["“”„‟‘’«»「」『』]+/gu,' ').replace(/(?:\.\s?){2,}|…+/gu,', ')
   .replace(/\s+/g,' ').replace(/([.!?;:])\s*,/g,'$1').replace(/,(?:\s*,)+/g,',').replace(/\s+([,.!?;:])/g,'$1').replace(/^[\s,.;:]+/,'').replace(/[\s,]+$/,'').trim();
 const normKey=t=>lowerNFC(String(t||'')).replace(/[^\p{L}\p{N}]+/gu,'');
 function readableText(mes){
   let t=String(mes||'');
   if (/^\s*\[API Error\]/i.test(t)) return '';
   t=t.replace(AJ_STRIP,'\n').replace(GOIY_LINE,'').replace(MINI_LINE,'').replace(LOOP_LINE,'');
   return t.replace(/^[ \t]*```[^\n]*$/gmu,'').replace(/【GM笔记】[^\n]*/gu,'');
 }
 // Từng đoạn đọc của một lượt: t = chữ đọc, line = số dòng gốc, key = chữ của dòng để khớp với đoạn trên màn hình.
 function speechItems(mes){
   const out=[]; let line=-1;
   for (const raw of readableText(mes).split('\n')) {
     const l=cleanLine(raw);
     if (!l || !/[\p{L}\p{N}]/u.test(l)) continue;
     line++; const key=normKey(l);
     if (l.length<=360) { out.push({t:l,line,key}); continue; }
     let buf='';
     for (const sen of l.split(/(?<=[.!?…:;]["”’)]?)\s+/u)) {
       if (buf && (buf.length+sen.length+1)>360) { out.push({t:buf,line,key}); buf=sen; } else buf=buf?buf+' '+sen:sen;
     }
     if (buf) out.push({t:buf,line,key});
   }
   return out;
 }
 const speechChunks=mes=>speechItems(mes).map(x=>x.t);
 const isGmMsg=m=>!!(m && !m.is_user && !m.is_system && !isPacket(m) && !/^\s*\[API Error\]/i.test(String(m.mes||'')));
 function lastGmAny(c){ for(let i=c.chat.length-1;i>=0;i--){ if(isGmMsg(c.chat[i])) return i; } return -1; }
 function nextGm(c,i){ for(let j=i+1;j<c.chat.length;j++){ if(isGmMsg(c.chat[j])) return j; } return -1; }
 // Chữ của một đoạn trên màn hình → số thứ tự đoạn đọc trong lượt.
 function itemIndexFor(items, text){
   const k=normKey(cleanLine(text)); if (!k) return -1;
   const head=k.slice(0,24);
   let at=items.findIndex(x=>x.key && (x.key.startsWith(head) || k.startsWith(x.key.slice(0,24))));
   if (at<0 && head.length>=8) at=items.findIndex(x=>x.key.includes(head));
   return at;
 }
 const BLOCKS='p,li,h1,h2,h3,h4,h5,h6,pre,blockquote';
 const skipBlock=el=>!!el.closest('details,summary,button,a');
 // Lượt GM đang chiếm nhiều màn hình nhất; đọc từ đầu lượt đó: {msg, item:0}.
 function firstVisible(c){
   const d=HOST.document, box=d.querySelector('#chat'); if (!box) return null;
   const vr=box.getBoundingClientRect(), top=vr.top, bottom=vr.bottom>vr.top ? vr.bottom : (HOST.innerHeight||0);
   let best=null, area=0;
   for (const el of box.querySelectorAll('.mes[mesid]')) {
     const i=Number(el.getAttribute('mesid')); if (!isGmMsg(c.chat[i])) continue;
     const r=el.getBoundingClientRect(), vis=Math.min(r.bottom,bottom)-Math.max(r.top,top); if (!(vis>0)) continue;
     if (!speechItems(c.chat[i].mes).length) continue;
     if (vis>area || (vis===area && best!==null && i<best)) { area=vis; best=i; }
   }
   return best===null ? null : {msg:best, item:0};
 }
 async function voiceForDoc(api, c){
   let list=[]; try { list=api.sy.getVoices()||[]; } catch {}
   if (!list.length) { await new Promise(r=>{ let done=false; const f=()=>{ if(!done){done=true;r();} }; try { api.sy.addEventListener('voiceschanged', f, {once:true}); } catch {} setTimeout(f,2500); }); try { list=api.sy.getVoices()||[]; } catch {} }
   const sys=c.extensionSettings?.tts?.System||{}, vm=sys.voiceMap||{}, name=c.characters?.[c.characterId]?.name||'';
   let want=vm[name]; if (!want || want==='[Default Voice]') want=vm['[Default Voice]'];
   let voice=(want && want!=='disabled') ? list.find(v=>v.name===want||v.voiceURI===want) : null;
   if (voice && !/^vi/i.test(String(voice.lang||''))) voice=null;
   if (!voice) { const vi=list.filter(v=>/^vi/i.test(String(v.lang||''))); voice=vi.find(v=>v.localService)||vi[0]||null; }
   const rate=Number(sys.rate), pitch=Number(sys.pitch);
   return { voice, rate: rate>0?rate:1, pitch: Number.isFinite(pitch)&&pitch>0?pitch:1 };
 }
 const doc={ on:false, token:0, msg:-1, v:null, tam:null };
 // ==== 1.83–1.86: GIỌNG GEMINI QUA GG GATEWAY ====
 const gg={ au:null, xong:null, kho:new Map(), co:new Map(), cur:null, phat:false, db:null, luong:null };
 // Chia một lượt thành các phần gửi đi: thường là một phần; lượt dài hơn ggToiDa() chữ thì chia thành ít phần nhất, gần bằng nhau, cắt ở ranh đoạn. off = vị trí chữ đầu của từng đoạn trong phần.
 function ggChia(items, nguon){
   if (!items.length) return [];
   if (nguon==='vn') {   // VieNeu: mỗi phần ≤ VN_KHUC chữ, cắt ở ranh đoạn
     const out=[]; let buf=[], off=[], len=0, from=0;
     const chot=to=>{ out.push({t:buf.join('\n'), from, to, off}); buf=[]; off=[]; len=0; from=to+1; };
     items.forEach((it,i)=>{ if (buf.length && len+it.t.length+1>VN_KHUC) chot(i-1); off.push(len); buf.push(it.t); len+=it.t.length+1; });
     if (buf.length) chot(items.length-1);
     return out;
   }
   const max=ggToiDa(); let total=0; for (const it of items) total+=it.t.length+1;
   const n=Math.max(1, Math.ceil(total/max)), dich=total/n;
   const out=[]; let buf=[], off=[], len=0, from=0;
   const chot=to=>{ out.push({t:buf.join('\n'), from, to, off}); buf=[]; off=[]; len=0; from=to+1; };
   items.forEach((it,i)=>{
     if (buf.length && len+it.t.length+1>max) chot(i-1);
     off.push(len); buf.push(it.t); len+=it.t.length+1;
     if (len>=dich && out.length<n-1 && i<items.length-1) chot(i);
   });
   if (buf.length) chot(items.length-1);
   return out;
 }
 const ggBam=s=>{ let h1=0xdeadbeef^s.length, h2=0x41c6ce57^s.length; for (let i=0;i<s.length;i++) { const ch=s.charCodeAt(i); h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677); } h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909); return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0'); };
 // Khoá của một phần tiếng: theo model, giọng kèm lời dặn, và chữ. Đổi một trong ba là tiếng khác.
 const ggKhoa=(text,n)=>{ const m=n||docNguon(), s=(m==='vv' ? 'vivut'+VV_VER+'|'+vvGiong() : m==='vn' ? 'vieneu'+VN_VER+'|'+vnGiong() : ggModel()+'|'+ggGui())+'|'+text; return ggBam(s)+'-'+s.length; };
 // Kho tiếng trên máy (IndexedDB): 'tieng' giữ tệp, 'so' giữ lúc dùng gần nhất và cỡ. Không mở được kho thì chỉ còn bộ nhớ tạm, việc đọc vẫn chạy.
 function ggDb(){
   if (gg.db) return gg.db;
   gg.db=new Promise((res,rej)=>{ try {
     const idb=HOST.indexedDB; if (!idb) { rej(new Error('không có IndexedDB')); return; }
     const rq=idb.open('dp_tieng',1);
     rq.onupgradeneeded=()=>{ const db=rq.result; if (!db.objectStoreNames.contains('tieng')) db.createObjectStore('tieng'); if (!db.objectStoreNames.contains('so')) db.createObjectStore('so'); };
     rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error||new Error('không mở được kho tiếng')); rq.onblocked=()=>rej(new Error('kho tiếng đang bị khoá'));
   } catch (e) { rej(e); } });
   gg.db.catch(e=>{ console.warn('[Đại Phụng kho tiếng]', e); });
   return gg.db;
 }
 const ggRq=rq=>new Promise((res,rej)=>{ rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error); });
 const ggTx=tx=>new Promise((res,rej)=>{ tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); tx.onabort=()=>rej(tx.error); });
 async function ggDiaLay(k){
   try {
     const db=await ggDb(), b=await ggRq(db.transaction('tieng').objectStore('tieng').get(k));
     if (!b || !b.size) return null;
     try { db.transaction('so','readwrite').objectStore('so').put({at:Date.now(), size:b.size}, k); } catch {}
     return b;
   } catch { return null; }
 }
 async function ggDiaDon(db){
   const st=db.transaction('so').objectStore('so'), [keys, vals]=await Promise.all([ggRq(st.getAllKeys()), ggRq(st.getAll())]);
   const all=keys.map((k,i)=>({k, at:Number(vals[i]&&vals[i].at)||0, size:Number(vals[i]&&vals[i].size)||0}));
   let sum=all.reduce((a,x)=>a+x.size,0); if (sum<=GG_DIA) return 0;
   all.sort((a,b)=>a.at-b.at);
   const tx=db.transaction(['tieng','so'],'readwrite'); let bo=0;
   for (const x of all) { if (sum<=GG_DIA || all.length-bo<=1) break; tx.objectStore('tieng').delete(x.k); tx.objectStore('so').delete(x.k); sum-=x.size; bo++; }
   await ggTx(tx); return bo;
 }
 async function ggDiaGhi(k, blob){
   try {
     const db=await ggDb(), tx=db.transaction(['tieng','so'],'readwrite');
     tx.objectStore('tieng').put(blob,k); tx.objectStore('so').put({at:Date.now(), size:blob.size||0}, k);
     await ggTx(tx); await ggDiaDon(db); return true;
   } catch (e) { console.warn('[Đại Phụng kho tiếng] không lưu được', e); return false; }
 }
 async function ggDiaXoa(k){ try { const db=await ggDb(), tx=db.transaction(['tieng','so'],'readwrite'); tx.objectStore('tieng').delete(k); tx.objectStore('so').delete(k); await ggTx(tx); } catch {} }
 // 1.87: nạp bộ đọc ViVút từ bản sao ghim ở kho (một lần mỗi phiên). Thử chạy trong luồng phụ trước; app không cho thì chạy ngay trong trang.
 const vv={ p:null, kieu:'' };
 function vvNap(){
   if (vv.p) return vv.p;
   vv.p=(async()=>{
     tell('info','Đang nạp bộ đọc ViVút…',{timeOut:4000});
     const nhap=typeof HOST.__dpVvImport==='function' ? HOST.__dpVvImport : (u=>import(u));
     const m=await nhap(VV_GOC+'index.js');
     if (!m || !m.ViVut || typeof m.ViVut.load!=='function') throw new Error('tệp ViVút tải về không đúng');
     let tts, luong=true;
     try { tts=await m.ViVut.load({baseUrl:VV_GOC, worker:true}); }
     catch (e) { luong=false; console.warn('[Đại Phụng ViVút] không chạy được trong luồng phụ, chạy trong trang', e); tts=await m.ViVut.load({baseUrl:VV_GOC, worker:false}); }
     vv.kieu=String(tts.engine||'?')+(luong?', có luồng phụ':', không có luồng phụ');
     tell('success','Bộ đọc ViVút đã sẵn sàng (kiểu chạy: '+vv.kieu+').',{timeOut:6000});
     return tts;
   })();
   vv.p.catch(()=>{ vv.p=null; });
   return vv.p;
 }
 async function vvTao(text){
   const tts=await vvNap(), a=await tts.speak(text, {voice:vvGiong()});
   if (!a || !a.samples || !a.samples.length) throw new Error('ViVút không tạo ra tiếng');
   const b=a.toWav('blob');
   if (!b || !b.size) throw new Error('ViVút không tạo ra tiếng');
   return b;
 }
 // 1.90: bộ đọc VieNeu. Miếng đệm: lớp Worker thay thế, gặp địa chỉ trong thư mục VieNeu thì tạo luồng phụ từ một Blob chỉ gồm hai dòng import (miếng đệm rồi mã thật),
 // nên mã thật vẫn biết địa chỉ của nó để tìm tệp bên cạnh, và luồng phụ con tạo từ bên trong cũng đi qua miếng đệm.
 const vn={ p:null, m:null, viec:new Map(), ctx:null, tep:new Map(), noi:null, khongNoi:false };
 const vnDemMa=goc=>'const GOC='+JSON.stringify(goc)+', SHIM=import.meta.url, W=self.Worker;\nif (W && !self.__dpVnDem) { self.__dpVnDem=true; self.Worker=class extends W { constructor(url, opt) { const u=String(url); if (u.indexOf(GOC)===0) { const code=\'import \'+JSON.stringify(SHIM)+\';\\nimport \'+JSON.stringify(u)+\';\\n\'; super(URL.createObjectURL(new Blob([code], {type:\'text/javascript\'})), Object.assign({}, opt, {type:\'module\'})); } else super(url, opt); } }; }\n';
 // Model đã nằm đủ trong bộ nhớ của app chưa (Cache API): chưa đủ thì phải hỏi trước khi tải.
 async function vnDaCo(m){ try { if (!HOST.caches || !m.MODEL_FILES || !m.CACHE_NAME) return false; const kho=await HOST.caches.open(m.CACHE_NAME); for (const f of Object.values(m.MODEL_FILES)) { if (!(await kho.match(f.url))) return false; } return true; } catch { return false; } }
 function vnNap(){
   if (vn.p) return vn.p;
   vn.p=(async()=>{
     const nhap=typeof HOST.__dpVnImport==='function' ? HOST.__dpVnImport : (u=>import(u));
     await nhap(URL.createObjectURL(new Blob([vnDemMa(VN_GOC)], {type:'text/javascript'})));
     const m=await nhap(VN_GOC+'index.js');
     if (!m || typeof m.VieneuTTS!=='function' || typeof m.toWav!=='function') throw new Error('tệp VieNeu tải về không đúng');
     const vd=typeof m.supportIssue==='function' ? m.supportIssue() : null;
     if (vd) throw new Error(vd==='too-small' ? 'máy báo bộ nhớ dưới 2 GB, không đủ cho VieNeu' : 'app không có WebAssembly SIMD hoặc luồng phụ');
     const co=await vnDaCo(m), mb=Math.round((Number(m.DOWNLOAD_SIZE)||272e6)/1e6);
     if (!co) {
       const c=getCtx(); let dy=false;
       try { dy=await c.callGenericPopup('Giọng VieNeu cần tải model về máy một lần, khoảng '+mb+' MB. Nên dùng Wi-Fi. Tải bây giờ?', c.POPUP_TYPE?.CONFIRM ?? 2, '', {okButton:'Tải', cancelButton:'Để sau'}); } catch {}
       if (!dy) throw Object.assign(new Error('chưa tải model VieNeu'), {dpHuy:true});
       tell('info','Bắt đầu tải model VieNeu ('+mb+' MB)…',{timeOut:5000});
     } else tell('info','Đang nạp bộ đọc VieNeu…',{timeOut:4000});
     let moc=0;
     const tts=new m.VieneuTTS({onProgress:({loaded,total})=>{ try { const pt=Math.floor(10*loaded/Math.max(1,total))*10; if (!co && pt>moc && pt<100) { moc=pt; tell('info','Đang tải model VieNeu: '+pt+'% ('+Math.round(loaded/1e6)+'/'+Math.round(total/1e6)+' MB)',{timeOut:5000}); } } catch {} }});
     try { await tts.load(); } catch (e) { try { tts.dispose(); } catch {} throw e; }
     vn.m=m; tell('success','Bộ đọc VieNeu đã sẵn sàng.',{timeOut:5000});
     return tts;
   })();
   vn.p.catch(()=>{ vn.p=null; });
   return vn.p;
 }
 // 1.91: mỗi phần tiếng VieNeu là một "việc". Việc nhận tiếng về từng mẩu để phát ngay trong lúc tạo; tạo xong thì thành tệp WAV, vào bộ nhớ tạm và kho trên máy.
 // Bộ đọc chỉ tạo từng việc một, theo thứ tự gọi, nên việc nào không còn cần thì huỷ ngay để việc cần được làm trước.
 function vnViec(key, text){
   let v=vn.viec.get(key); if (v) return v;
   let ctrl=null; try { ctrl=new HOST.AbortController(); } catch {}
   const giong=vnGiong();
   v={key, manh:[], nghe:new Set(), xong:false, loi:null, uoc:null, ctrl};
   const goi=()=>{ for (const f of [...v.nghe]) { try { f(); } catch {} } };
   const tep=(async()=>{
     const tts=await vnNap();
     if (ctrl && ctrl.signal.aborted) throw Object.assign(new Error('đã huỷ'), {name:'AbortError'});
     const r=await tts.synthesize(text, {voice:giong, signal:ctrl ? ctrl.signal : undefined, onAudio:a=>{ if (a && a.length) { v.manh.push(a); goi(); } }, onEstimate:e=>{ v.uoc=e; goi(); }});
     if (!r || !r.audio || !r.audio.length) throw new Error('VieNeu không tạo ra tiếng');
     const b=vn.m.toWav(r.audio, r.sampleRate);
     if (!b || !b.size) throw new Error('VieNeu không tạo ra tiếng');
     return b;
   })();
   const p=tep.then(b=>{ ggDiaGhi(key, b); if (gg.kho.get(key)===p) { gg.co.set(key, Number(b.size)||0); vn.tep.set(key, b); ggDonRam(); } return HOST.URL.createObjectURL(b); });
   p.then(()=>{ v.xong=true; if (vn.viec.get(key)===v) vn.viec.delete(key); goi(); }, e=>{ v.loi=e||new Error('lỗi'); if (vn.viec.get(key)===v) vn.viec.delete(key); if (gg.kho.get(key)===p) { gg.kho.delete(key); gg.co.delete(key); } goi(); });
   v.url=p; vn.tep.delete(key); if (vn.noi && vn.noi.id.indexOf(key)>=0) vnBoNoi(); vn.viec.set(key, v); gg.kho.set(key, p); ggDonRam();
   return v;
 }
 // Huỷ mọi việc đang tạo hoặc đang chờ, trừ các khoá trong giu. Việc bị huỷ được gỡ khỏi sổ và khỏi bộ nhớ tạm NGAY (không chờ bộ đọc báo lại), để lần tạo kế tiếp của cùng phần ấy là một việc mới.
 function vnHuyTru(giu){ for (const [k,v] of [...vn.viec]) { if (giu && giu.has(k)) continue; if (!v.ctrl) continue; vn.viec.delete(k); if (gg.kho.get(k)===v.url) { gg.kho.delete(k); gg.co.delete(k); } try { v.ctrl.abort(); } catch {} } }
 // Phần này đã có tệp tiếng chưa (bộ nhớ tạm, hoặc kho trên máy: có thì nạp lên bộ nhớ tạm). Đang tạo dở thì tính là chưa.
 async function vnSanSang(key){
   if (vn.viec.has(key)) return false;
   if (gg.kho.has(key)) return true;
   const b=await ggDiaLay(key);
   if (vn.viec.has(key)) return false;
   if (gg.kho.has(key)) return true;
   if (!b) return false;
   gg.kho.set(key, Promise.resolve(HOST.URL.createObjectURL(b))); gg.co.set(key, Number(b.size)||0); vn.tep.set(key, b); ggDonRam();
   return true;
 }
 // Tạo sẵn các phần còn lại của lượt (sau phần n), theo thứ tự; phần nào đã có tệp hoặc đang tạo thì bỏ qua.
 async function vnSan(ks, n, my){
   try { for (let m=n+1; m<ks.length; m++) { if (my!==doc.token || !vn.m) return; const key=ggKhoa(ks[m].t,'vn'); if (await vnSanSang(key)) continue; if (my!==doc.token) return; vnViec(key, ks[m].t); } } catch {}
 }
 // Phần cắt từ đoạn k tới hết phần x: dùng khi người chơi chọn một đoạn nằm giữa một phần chưa có tiếng.
 const vnDuoi=(items, x, k)=>{ const buf=[], off=[]; let len=0; for (let j=k; j<=x.to; j++) { off.push(len); buf.push(items[j].t); len+=items[j].t.length+1; } return {t:buf.join('\n'), from:k, to:x.to, off}; };
 // Đường tiếng để phát dần (Web Audio). Mở ngay trong lúc người chơi chạm vì máy chỉ cho mở tiếng sau một thao tác chạm; không dùng tới thì cho nghỉ để đỡ tốn pin.
 function vnNghi(ms){ try { HOST.setTimeout(()=>{ try { if (!gg.luong && vn.ctx && vn.ctx.state==='running') { const p=vn.ctx.suspend(); if (p && p.catch) p.catch(()=>{}); } } catch {} }, ms); } catch {} }
 function vnMoTieng(){
   try {
     if (!vn.ctx || vn.ctx.state==='closed') { const AC=HOST.AudioContext||HOST.webkitAudioContext; if (!AC) return null; try { vn.ctx=new AC({latencyHint:'playback'}); } catch { vn.ctx=new AC(); } }
     if (vn.ctx.state!=='running') { const p=vn.ctx.resume(); if (p && p.catch) p.catch(()=>{}); }
     return vn.ctx;
   } catch { return null; }
 }
 const vnDanDuoc=()=>{ try { return vnDanOn() && Math.abs((docToc()||1)-1)<0.01 && !!vn.m && typeof vn.m.StreamPlayer==='function' && !!(HOST.AudioContext||HOST.webkitAudioContext); } catch { return false; } };
 // Phát một việc ngay trong lúc nó đang tạo, bằng bộ phát dần của chính gói (StreamPlayer: máy tạo chậm hơn tốc độ đọc thì nó tự giữ lại một quãng để tiếng không đứt giữa chừng).
 // tu: giây bắt đầu (chạy tiếp sau tạm dừng). Trả về true khi đã phát xong hoặc bị dừng; false khi không phát dần được (máy chưa cho mở tiếng, bộ đọc không nhả mẩu) để nơi gọi chờ tệp rồi phát kiểu tệp.
 async function vnPhatDan(v, my, tu){
   const ctx=vnMoTieng(); if (!ctx) return false;
   if (ctx.state!=='running') { try { await Promise.race([ctx.resume(), new Promise(r=>HOST.setTimeout(r, 600))]); } catch {} }
   if (ctx.state!=='running') return false;
   if (my!==doc.token) return true;
   return new Promise((res, rej)=>{
     let pl=null, g=null, ket=false, daEnd=false, daUoc=false, i=0, bo=Math.max(0, Math.round((Number(tu)||0)*VN_HZ)), hen=null;
     const nguon=[];
     const xong=(kq, e)=>{
       if (ket) return; ket=true; v.nghe.delete(day); if (hen) HOST.clearTimeout(hen);
       try { if (pl) pl.stop(); } catch {} try { if (g) g.disconnect(); } catch {}
       if (gg.luong===st) { gg.luong=null; gg.phat=false; }
       vnNghi(2000);
       if (e) rej(e); else res(kq);
     };
     const kiem=()=>{ if (ket || !daEnd) return; if (nguon.every(o=>o.het)) xong(true); };
     const st={ dung:()=>xong(true), viTri:()=>{ let s=Number(tu)||0; try { const now=ctx.currentTime; for (const o of nguon) s+=Math.min(o.dur, Math.max(0, now-o.at)); } catch {} return s; } };
     const day=()=>{
       if (ket) return;
       if (my!==doc.token) { xong(true); return; }
       try {
         if (v.uoc && !daUoc) { daUoc=true; pl.expect(v.uoc); }
         while (i<v.manh.length) { let a=v.manh[i++]; if (bo>=a.length) { bo-=a.length; continue; } if (bo>0) { a=a.subarray(bo); bo=0; } pl.push(a, VN_HZ); }
       } catch (e) { xong(true, e); return; }
       if (v.loi) { xong(true, v.loi); return; }
       if (v.xong && !daEnd) {
         if (!v.manh.length) { xong(false); return; }   // bộ đọc không nhả mẩu nào: để nơi gọi phát tệp
         daEnd=true;
         try { pl.end(); } catch (e) { xong(true, e); return; }
         let con=0; try { const now=ctx.currentTime; for (const o of nguon) con=Math.max(con, o.at+o.dur-now); } catch {}
         hen=HOST.setTimeout(()=>xong(true), (Math.max(0, con)+1.5)*1000);   // phòng khi máy không báo hết tiếng
       }
       kiem();
     };
     try {
       g=ctx.createGain(); g.gain.value=docAm()/100; g.connect(ctx.destination);
       // Bộ phát dần của gói nối thẳng ra loa; đưa cho nó một đường tiếng "qua trung gian" để chỉnh được âm lượng và biết đã phát tới giây nào.
       const gia={ get currentTime(){ return ctx.currentTime; }, get state(){ return ctx.state; }, get sampleRate(){ return ctx.sampleRate; }, destination:g, resume:()=>ctx.resume(), suspend:()=>Promise.resolve(), createBuffer:(a,b,c2)=>ctx.createBuffer(a,b,c2),
         createBufferSource:()=>{ const s=ctx.createBufferSource(), o={at:0, dur:0, het:false}, st0=s.start.bind(s); s.start=(when, ...kh)=>{ o.at=Number(when)||ctx.currentTime; o.dur=s.buffer ? s.buffer.duration : 0; nguon.push(o); return st0(when, ...kh); }; s.addEventListener('ended', ()=>{ o.het=true; kiem(); }); return s; } };
       pl=new vn.m.StreamPlayer({context:gia});
       pl.start(v.uoc||undefined); if (v.uoc) daUoc=true;
     } catch (e) { console.warn('[Đại Phụng phát dần]', e); xong(false); return; }
     gg.luong=st; gg.phat=true;
     v.nghe.add(day); day();
   });
 }
 // 1.92: nối các phần liền nhau đã có tệp thành MỘT tệp WAV để phát một mạch. Màn hình tắt thì script không sang được phần kế, nên phần nào đã có tiếng thì không để ranh phần cắt ngang việc phát.
 // Đọc đầu tệp WAV: định dạng (16 byte), chỗ bắt đầu dữ liệu, số byte dữ liệu, số byte mỗi giây.
 async function vnDau(b){
   const a=new Uint8Array(await b.slice(0, 4096).arrayBuffer()), dv=new DataView(a.buffer), chu=o=>String.fromCharCode(a[o],a[o+1],a[o+2],a[o+3]);
   if (a.length<44 || chu(0)!=='RIFF' || chu(8)!=='WAVE') return null;
   let o=12, fmt=null;
   while (o+8<=a.length) {
     const id=chu(o), sz=dv.getUint32(o+4,true);
     if (id==='fmt ') { if (sz<16 || o+24>a.length) return null; fmt=a.slice(o+8,o+24); }
     else if (id==='data') { if (!fmt) return null; const bps=new DataView(fmt.buffer).getUint32(8,true), len=Math.min(sz, b.size-(o+8)); return (bps>0 && len>0) ? {fmt, o:o+8, len, bps} : null; }
     o+=8+sz+(sz&1);
   }
   return null;
 }
 function vnBoNoi(){ const cu=vn.noi; vn.noi=null; if (cu) { try { HOST.URL.revokeObjectURL(cu.url); } catch {} } }
 // Từ phần n, gom mọi phần liền nhau đã có tệp. Được từ hai phần trở lên và cùng định dạng thì trả về tệp nối: {url, tu, den, moc: giây bắt đầu của từng phần trong tệp nối, dai: độ dài từng phần}. Không thì null.
 async function vnNoi(ks, n){
   if (vn.khongNoi) return null;
   try {
     const ds=[];
     for (let j=n; j<ks.length; j++) { const key=ggKhoa(ks[j].t,'vn'); if (!(await vnSanSang(key))) break; const b=vn.tep.get(key); if (!b) break; ds.push({key, b}); }
     if (ds.length<2) return null;
     const id=ds.map(x=>x.key).join('+');
     if (vn.noi && vn.noi.id===id) return vn.noi;
     const dau=[]; for (const x of ds) { const d=await vnDau(x.b); if (!d) return null; dau.push(d); }
     for (const d of dau) { for (let q=0; q<16; q++) { if (d.fmt[q]!==dau[0].fmt[q]) return null; } }
     let tong=0; const moc=[], dai=[]; for (const d of dau) { moc.push(tong/d.bps); dai.push(d.len/d.bps); tong+=d.len; }
     const h=new Uint8Array(44), dv=new DataView(h.buffer), chu=(o,s)=>{ for (let q=0; q<s.length; q++) h[o+q]=s.charCodeAt(q); };
     chu(0,'RIFF'); dv.setUint32(4, 36+tong, true); chu(8,'WAVEfmt '); dv.setUint32(16, 16, true); h.set(dau[0].fmt, 20); chu(36,'data'); dv.setUint32(40, tong, true);
     const tep=new Blob([h].concat(ds.map((x,q)=>x.b.slice(dau[q].o, dau[q].o+dau[q].len))), {type:'audio/wav'});
     vnBoNoi();
     vn.noi={id, url:HOST.URL.createObjectURL(tep), tu:n, den:n+ds.length-1, moc, dai};
     return vn.noi;
   } catch (e) { console.warn('[Đại Phụng nối tiếng]', e); return null; }
 }
 // Đọc một phần bằng giọng VieNeu: có tệp rồi thì phát tệp (nhảy chỗ, tốc độ nào cũng được); chưa có thì tạo và phát dần ngay trong lúc tạo.
 async function vnDocPhan(c, u, ks, n, my, vt, lai){
   const key=ggKhoa(u.t,'vn'), sau=new Set();
   for (let m=n+1; m<ks.length; m++) sau.add(ggKhoa(ks[m].t,'vn'));
   const co=await vnSanSang(key); if (my!==doc.token) return;
   let v=null;
   if (co) vnHuyTru(sau);   // có tệp rồi: chỉ giữ các việc tạo sẵn cho những phần phía sau
   else {
     await vnNap(); if (my!==doc.token) return;
     if (vn.viec.has(key)) { sau.add(key); vnHuyTru(sau); }   // phần này đang tạo hoặc đang chờ: giữ nó và các phần sau, bỏ những việc đứng trước nó
     else vnHuyTru(new Set());   // chưa có việc: dọn cả hàng để phần này được tạo ngay; các phần sau xếp lại phía sau nó
     v=vnViec(key, u.t);
   }
   vnSan(ks, n, my);
   try {
     if (v && !(vt && vt.frac>0) && vnDanDuoc()) { if (await vnPhatDan(v, my, vt && vt.time>0 ? vt.time : 0)) return; if (my!==doc.token) return; }
     if (v && !v.xong) tell('info','Đang tạo giọng đọc…',{timeOut:2500});
     const p=gg.kho.get(key) || ggLay(c, u.t, false, 'vn'), url=await p;
     if (my!==doc.token) return;
     await ggPhat(url, my, vt);
   } catch (e) {
     if (my===doc.token && !lai && e && e.name==='AbortError') return vnDocPhan(c, u, ks, n, my, vt, true);   // vướng một việc đã bị huỷ: tạo lại một lần
     throw e;
   }
 }
 async function ggTao(c, text, nguon){
   if ((nguon||docNguon())==='vv') return vvTao(text);
   const n=ggNoi(c);
   const r=await HOST.fetch('/api/google/generate-native-tts',{method:'POST',headers:headers(c),body:JSON.stringify({text, voice:ggGui(), model:ggModel(), api:'makersuite', reverse_proxy:n.url, proxy_password:n.khoa})});
   if (!r || !r.ok) {
     let m='HTTP '+(r?r.status:'?');
     try { const t=String(await r.text()||'').trim(); if (t) { try { const j=JSON.parse(t), e=j&&j.error; m=String((e&&typeof e==='object'?e.message:e) || j.message || t); } catch { m=t; } } } catch {}
     throw new Error(m.replace(/\s+/g,' ').slice(0,300));
   }
   const b=await r.blob();
   if (!b || !b.size) throw new Error('GG Gateway không trả về tiếng');
   return b;
 }
 // Lấy tiếng của một phần: bộ nhớ tạm → kho trên máy → tạo mới (rồi lưu vào kho). bao: có báo "Đang tạo giọng đọc…" khi phải tạo mới không.
 function ggLay(c, text, bao, nguon){
   const n=nguon||docNguon(), key=ggKhoa(text, n);
   let p=gg.kho.get(key);
   if (p) { gg.kho.delete(key); gg.kho.set(key,p); return p; }
   if (n==='vn') return (async()=>{ if (!(await vnSanSang(key))) { if (bao && vn.m) tell('info','Đang tạo giọng đọc…',{timeOut:2500}); vnViec(key, text); } const q=gg.kho.get(key); if (!q) throw new Error('tiếng vừa tạo đã bị dọn khỏi bộ nhớ tạm'); return q; })();
   p=(async()=>{ let b; if (n==='vv') b=await ggTao(c, text, n); else { b=await ggDiaLay(key); if (!b) { if (bao) tell('info','Đang tạo giọng đọc…',{timeOut:2500}); b=await ggTao(c, text, n); ggDiaGhi(key, b); } } if (gg.kho.get(key)===p) { gg.co.set(key, Number(b.size)||0); ggDonRam(); } return HOST.URL.createObjectURL(b); })();
   gg.kho.set(key,p);
   p.catch(()=>{ if (gg.kho.get(key)===p) { gg.kho.delete(key); gg.co.delete(key); } });
   ggDonRam();
   return p;
 }
 // Bộ nhớ tạm giữ tối đa GG_RAM byte tiếng (và GG_GIU mục); quá thì bỏ mục dùng lâu nhất, không bao giờ bỏ mục mới nhất.
 function ggDonRam(){
   let sum=0; for (const v of gg.co.values()) sum+=v;
   while ((sum>GG_RAM || gg.kho.size>GG_GIU) && gg.kho.size>1) { const [k0,p0]=gg.kho.entries().next().value; gg.kho.delete(k0); sum-=gg.co.get(k0)||0; gg.co.delete(k0); vn.tep.delete(k0); Promise.resolve(p0).then(u=>{ try { HOST.URL.revokeObjectURL(u); } catch {} }).catch(()=>{}); }
 }
 async function ggXoa(text, nguon){
   const key=ggKhoa(text, nguon), p=gg.kho.get(key); gg.kho.delete(key); gg.co.delete(key); vn.tep.delete(key);
   if (p) Promise.resolve(p).then(u=>{ try { HOST.URL.revokeObjectURL(u); } catch {} }).catch(()=>{});
   await ggDiaXoa(key);
 }
 function ggDung(){ try { if (gg.luong) gg.luong.dung(); } catch {} try { if (gg.au) { gg.au.onended=null; gg.au.onerror=null; gg.au.onloadedmetadata=null; gg.au.pause(); } } catch {} gg.phat=false; const f=gg.xong; gg.xong=null; if (f) { try { f(); } catch {} } }
 // Phát một tệp tiếng. vt = {time: giây} khi chạy tiếp sau tạm dừng, {frac: phần của độ dài} khi nhảy tới một đoạn.
 function ggPhat(url, my, vt){
   return new Promise((res,rej)=>{
     if (my!==doc.token) { res(); return; }
     if (!gg.au) gg.au=new HOST.Audio();
     const au=gg.au; let done=false, chay=false;
     const xong=()=>{ if (done) return; done=true; gg.phat=false; if (gg.xong===xong) gg.xong=null; res(); };
     const hong=e=>{ if (done) return; done=true; gg.phat=false; if (gg.xong===xong) gg.xong=null; if (my!==doc.token) res(); else rej(e); };
     gg.xong=xong;
     au.onended=xong; au.onerror=()=>hong(new Error('máy không phát được tệp tiếng'));
     const nhay=!!(vt && (vt.time>0 || vt.frac>0));
     const phat=()=>{
       if (chay || done) return; chay=true; au.onloadedmetadata=null;
       try { const d=Number(au.duration); if (vt && vt.time>0) au.currentTime=Number.isFinite(d)&&d>0 ? Math.min(vt.time, Math.max(0,d-0.2)) : vt.time; else if (vt && vt.frac>0 && Number.isFinite(d) && d>0) au.currentTime=Math.min(d*vt.frac, Math.max(0,d-0.2)); } catch {}
       try { au.volume=docAm()/100; } catch {}
       try { const r=docToc()||1; au.defaultPlaybackRate=r; au.playbackRate=r; } catch {}
       gg.phat=true;
       try { const p=au.play(); if (p && typeof p.catch==='function') p.catch(e=>hong(new Error(/NotAllowed/i.test(String(e&&e.name))?'app chặn phát tiếng khi chưa có thao tác chạm; bấm Đọc lần nữa':String((e&&e.message)||e)))); } catch (e) { hong(e); }
     };
     au.src=url;
     if (nhay && !(Number(au.readyState)>=1)) { au.onloadedmetadata=phat; setTimeout(phat, 3000); } else phat();
   });
 }
 // Đọc lượt i bằng giọng Gemini từ đoạn k; tiep = {n, time} thì chạy tiếp ở phần n, giây time. Xong lượt thì sang lượt GM kế tiếp. Mỗi lúc chỉ một yêu cầu tạo tiếng.
 async function ggDocTu(i, k, my, tiep){
   let c=getCtx(); const nguon=docNguon();
   while (my===doc.token) {
     if (i<0) { doc.on=false; gg.cur=null; return; }
     doc.msg=i;
     const items=speechItems(c.chat[i]?.mes), ks=ggChia(items, nguon);
     let n0=0, vt=null, duoi=null;
     if (tiep && tiep.n>=0 && tiep.n<ks.length) { n0=tiep.n; if (tiep.time>0) vt={time:tiep.time}; if (nguon==='vn' && tiep.k0>ks[n0].from && tiep.k0<=ks[n0].to) duoi=vnDuoi(items, ks[n0], tiep.k0); }
     else if (k>0) { n0=ks.findIndex(x=>x.to>=k); if (n0<0) n0=ks.length; else { const x=ks[n0], o=x.off[k-x.from]||0; if (o>0) { vt={frac:o/Math.max(1,x.t.length)}; if (nguon==='vn' && !(await vnSanSang(ggKhoa(x.t,'vn')))) { duoi=vnDuoi(items, x, k); vt=null; } } } }
     tiep=null;
     for (let n=n0; n<ks.length; n++) {
       if (my!==doc.token) return;
       if (nguon==='vn') {
         const u=(n===n0 && duoi) ? duoi : ks[n];
         const r=u===duoi ? null : await vnNoi(ks, n);
         if (my!==doc.token) return;
         if (r) {   // các phần n..r.den đã có tiếng: phát một tệp liền
           const sau=new Set(); for (let j=r.den+1; j<ks.length; j++) sau.add(ggKhoa(ks[j].t,'vn'));
           vnHuyTru(sau);
           if (r.den<ks.length-1) { const den=r.den; vnNap().then(()=>{ if (my===doc.token) vnSan(ks, den, my); }).catch(()=>{}); }
           gg.cur={msg:i, n, noi:{tu:n, moc:r.moc}};
           const t0=vt && vt.time>0 ? vt.time : (vt && vt.frac>0 ? vt.frac*r.dai[0] : 0);
           let duoc=true;
           try { await ggPhat(r.url, my, t0>0 ? {time:t0} : null); } catch (e) { if (my!==doc.token) return; duoc=false; vn.khongNoi=true; vnBoNoi(); console.warn('[Đại Phụng nối tiếng] máy không phát được tệp nối, quay về phát từng phần', e); }
           if (duoc) { vt=null; n=r.den; continue; }
         }
         gg.cur={msg:i, n, k0:u===duoi ? u.from : undefined}; await vnDocPhan(c, u, ks, n, my, vt); vt=null; continue;
       }
       gg.cur={msg:i, n};
       const url=await ggLay(c, ks[n].t, true, nguon);
       if (my!==doc.token) return;
       if (n+1<ks.length) ggLay(c, ks[n+1].t, false, nguon).catch(()=>{});
       await ggPhat(url, my, vt); vt=null;
     }
     c=getCtx(); i=nextGm(c,i); k=0;
   }
 }
 // 1.85: đọc câu mẫu bằng giọng đang chọn; đang đọc gì thì bấm là dừng.
 async function ggThu(nguon){
   const n=(nguon==='vv'||nguon==='vn') ? nguon : 'gg';
   if (doc.on) { stopDoc(); return; }
   if (typeof HOST.Audio!=='function' || typeof HOST.fetch!=='function') { tell('warning','Bản app này không phát được tiếng tạo sẵn.'); return; }
   stopDoc(); const my=++doc.token; doc.on=true; doc.msg=-1;
   try {
     const url=await ggLay(getCtx(), GG_CAU_THU, true, n);
     if (my!==doc.token) return;
     await ggPhat(url, my);
     if (my===doc.token) doc.on=false;
   } catch (e) { if (my!==doc.token) return; doc.on=false; doc.token++; ggDung(); console.warn('[Đại Phụng đọc '+NGUON_TEN[n]+']', e); if (e && e.dpHuy) tell('info','Chưa tải model VieNeu nên chưa đọc được.'); else tell('error','Giọng '+NGUON_TEN[n]+' không đọc được: '+String((e&&e.message)||e),{timeOut:12000}); }
 }
 // 1.86: bỏ tiếng đã lưu của lượt đang xem, tạo mới rồi đọc từ đầu lượt.
 async function genLai(){
   try {
     if (!tiengOn()) { tell('info','Gen lại chỉ dùng khi nguồn giọng đọc là Gemini, ViVút hoặc VieNeu (chọn trong bảng Model).'); return; }
     const c=getCtx(); try { dongKhungTen(); } catch {}
     const at=firstVisible(c);
     let i=at ? at.msg : (gg.cur ? gg.cur.msg : (doc.tam ? doc.tam.msg : lastGmAny(c)));
     if (!(i>=0) || !isGmMsg(c.chat[i])) { tell('info','Chưa có lượt GM nào để đọc.'); return; }
     const ks=ggChia(speechItems(c.chat[i].mes), docNguon());
     if (!ks.length) { tell('info','Lượt này không có lời kể để đọc.'); return; }
     stopDoc(); vnHuyTru(new Set()); vnBoNoi();
     for (const x of ks) await ggXoa(x.t);
     await startDoc(i, 0);
   } catch (e) { doc.on=false; console.warn('[Đại Phụng gen lại]', e); tell('error','Không gen lại được: '+String((e&&e.message)||e)); }
 }
 try { if (HOST.__dpGgThu) HOST.document.removeEventListener('click',HOST.__dpGgThu,true); HOST.__dpGgThu=ev=>{ const b=ev.target&&ev.target.closest&&ev.target.closest('#dp-gg-thu,#dp-vv-thu,#dp-vn-thu,#dp-gg-genlai'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); if (b.id==='dp-gg-genlai') genLai(); else ggThu(b.id==='dp-vv-thu'?'vv':b.id==='dp-vn-thu'?'vn':'gg'); }; HOST.document.addEventListener('click',HOST.__dpGgThu,true); } catch {}
 function stopDoc(){ doc.on=false; doc.token++; doc.tam=null; try { synthApi()?.sy.cancel(); } catch {} ggDung(); gg.cur=null; try { vnHuyTru(new Set(vn.viec.size ? [vn.viec.keys().next().value] : [])); } catch {} }   // việc VieNeu đang tạo dở thì cho làm nốt (một phần), các việc còn chờ thì huỷ
 // 1.86: tạm dừng giọng Gemini, nhớ chỗ để chạy tiếp. Đang không đọc bằng giọng Gemini thì chỉ dừng.
 function tamDung(){
   let t=null;
   try { if (tiengOn() && doc.on && gg.cur) t={msg:gg.cur.msg, n:gg.cur.n, k0:gg.cur.k0, time: gg.luong ? (Number(gg.luong.viTri())||0) : (gg.phat && gg.au ? (Number(gg.au.currentTime)||0) : 0)}; if (t && gg.cur.noi && !gg.luong) { const moc=gg.cur.noi.moc; let j=0; while (j+1<moc.length && moc[j+1]<=t.time) j++; t.n=gg.cur.noi.tu+j; t.time=t.time-moc[j]; t.k0=undefined; } } catch {}
   stopDoc(); doc.tam=t; return !!t;
 }
 // Đọc lượt i từ đoạn k; xong lượt thì tự sang lượt GM kế tiếp.
 function speakFrom(api, c, i, k, my){
   if (my!==doc.token) return;
   if (i<0) { doc.on=false; return; }
   const items=speechItems(c.chat[i]?.mes).slice(Math.max(0,k));
   doc.msg=i;
   if (!items.length) { speakFrom(api, c, nextGm(c,i), 0, my); return; }
   items.forEach((it,n)=>{
     const u=new api.U(it.t); u.lang='vi-VN'; if (doc.v.voice) u.voice=doc.v.voice; u.rate=docToc()||doc.v.rate; u.pitch=doc.v.pitch; u.volume=docAm()/100;
     if (n===items.length-1) u.addEventListener('end',()=>{ if (my===doc.token) speakFrom(api, getCtx(), nextGm(getCtx(), i), 0, my); });
     u.addEventListener('error',ev=>{ if (my!==doc.token) return; const er=String(ev?.error||''); if (/interrupted|canceled/.test(er)) return; doc.on=false; doc.token++; try { api.sy.cancel(); } catch {} tell('error','Không đọc được: '+(er||'lỗi')+(ev?.message?' ('+ev.message+')':''),{timeOut:8000}); });
     api.sy.speak(u);
   });
 }
 async function startDoc(i, k, tiep){
   if (tiengOn()) {
     if (typeof HOST.Audio!=='function' || typeof HOST.fetch!=='function') { tell('warning','Bản app này không phát được tiếng tạo sẵn. Chọn nguồn giọng đọc là "Giọng máy" trong bảng Model.'); return; }
     const nguon=docNguon();
     stopDoc(); const my=++doc.token; doc.on=true;
     if (nguon==='vn' && vnDanOn() && Math.abs((docToc()||1)-1)<0.01) { vnMoTieng(); vnNghi(8000); }
     ggDocTu(i, k, my, tiep).catch(e=>{ if (my!==doc.token) return; doc.on=false; doc.token++; ggDung(); console.warn('[Đại Phụng đọc '+NGUON_TEN[nguon]+']', e); if (e && e.dpHuy) tell('info','Chưa tải model VieNeu nên chưa đọc được.'); else tell('error','Giọng '+NGUON_TEN[nguon]+' không đọc được: '+String((e&&e.message)||e),{timeOut:12000}); });
     return;
   }
   const api=synthApi();
   if (!api) { tell('warning','Bản app này không có chức năng đọc của hệ thống (speechSynthesis).'); return; }
   stopDoc(); const c=getCtx(); const my=++doc.token; doc.on=true;
   doc.v=await voiceForDoc(api, c); if (my!==doc.token) return;   // đọc lại cài đặt giọng mỗi lần, người chơi đổi giọng trong bảng TTS là có hiệu lực ngay
   try { if (c.extensionSettings?.tts?.enabled && c.extensionSettings?.tts?.auto_generation && !startDoc.warned) { startDoc.warned=true; tell('warning','Bảng TTS của app đang bật tự đọc (Auto Generation): nó sẽ đọc cả phần ẩn và đè lên nút Đọc. Nên tắt mục đó.',{timeOut:12000}); } } catch {}
   speakFrom(api, c, i, k, my);
 }
 async function docLuot(){
   try {
     if (doc.on) { tamDung(); return; }
     const c=getCtx(); dongKhungTen();
     const thay=firstVisible(c);
     if (tiengOn() && doc.tam && isGmMsg(c.chat[doc.tam.msg]) && (!thay || thay.msg===doc.tam.msg)) { const t=doc.tam; await startDoc(t.msg, 0, t); return; }   // chạy tiếp từ chỗ tạm dừng
     const at=thay || (()=>{ const i=lastGmAny(c); return i<0?null:{msg:i,item:0}; })();
     if (!at) { tell('info','Chưa có lượt GM nào để đọc.'); return; }
     if (!speechItems(c.chat[at.msg].mes).length && nextGm(c,at.msg)<0) { tell('info','Lượt này không có lời kể để đọc.'); return; }
     await startDoc(at.msg, at.item);
   } catch (e) { doc.on=false; console.warn('[Đại Phụng đọc]', e); tell('error','Không đọc được: '+String(e?.message||e)); }
 }

 // ==== 1.17: CHẠM VÀO LỜI KỂ ====
 function caretAt(x,y){
   const d=HOST.document;
   try { if (d.caretPositionFromPoint) { const p=d.caretPositionFromPoint(x,y); if (p) return {node:p.offsetNode, off:p.offset}; } } catch {}
   try { if (d.caretRangeFromPoint) { const r=d.caretRangeFromPoint(x,y); if (r) return {node:r.startContainer, off:r.startOffset}; } } catch {}
   return null;
 }
 // Chữ của khối được chạm và vị trí chạm trong khối (trong bảng code thì lấy đúng dòng).
 function tapInBlock(block, caret){
   let text=block.textContent||'', off=-1;
   if (caret && caret.node && block.contains(caret.node)) { try { const r=HOST.document.createRange(); r.setStart(block,0); r.setEnd(caret.node, caret.off); off=r.toString().length; } catch {} }
   if (block.tagName==='PRE' && off>=0) { const st=text.lastIndexOf('\n', off-1)+1, en=text.indexOf('\n', off); const ln=text.slice(st, en<0?text.length:en); return {text:ln, off:off-st}; }
   return {text, off};
 }
 let memCache={key:'', mem:null};
 function memNow(c){ const key=String(c.chatId||'')+'|'+c.chat.length+'|'+String(c.chat.at(-1)?.mes||'').length; if (memCache.key!==key) memCache={key, mem:buildMemory(c.chat)}; return memCache.mem; }
 function npcNames(r){ return [r.vi, r.zh, ...(r.alias||[]).filter(a=>/^\p{Lu}/u.test(a) && !ALIAS_STOP.test(a))].filter(x=>x && (CJK.test(x) ? x.length>=2 : x.length>=3)); }
 // Tên riêng ở chỗ chạm: ưu tiên tên NPC trong trí nhớ, không có thì cụm 2–4 từ viết hoa liền nhau.
 function nameAt(text, off, mem){
   if (off<0) return null;
   let best=null;
   for (const [k,r] of Object.entries(mem.npc)) for (const n of npcNames(r)) {
     let i=text.indexOf(n); while (i>=0) { if (off>=i && off<=i+n.length && (!best || n.length>best.name.length)) best={name:n, key:k}; i=text.indexOf(n,i+1); }
   }
   if (best) return best;
   const re=/\p{Lu}[\p{Ll}\p{M}]*(?:[  ]+\p{Lu}[\p{Ll}\p{M}]*){1,3}/gu; let m;
   while ((m=re.exec(text))) {
     if (off<m.index || off>m.index+m[0].length) continue;
     let name=m[0];
     const atStart=/(^|[.!?…:;"“”\n]\s*)$/u.test(text.slice(0,m.index)), words=name.split(/[  ]+/);
     if (atStart && words.length>=3) { const rest=words.slice(1).join(' '); if (off>=m.index+words[0].length) name=rest; }
     return {name, key:null};
   }
   return null;
 }
 function sentencesWith(c, name){
   const found=[]; let count=0; const low=lowerNFC(name);
   c.chat.forEach((m,i)=>{ if (!isGmMsg(m)) return;
     for (const raw of readableText(m.mes).split('\n')) { const l=cleanLine(raw); if (!l) continue;
       const n=lowerNFC(l).split(low).length-1; if (!n) continue; count+=n;
       for (const sen of l.split(/(?<=[.!?…]["”’)]?)\s+/u)) if (lowerNFC(sen).includes(low)) found.push(sen.replace(/^[-–•]\s*/u,'')); } });
   return {count, first:found[0]||'', last:found.slice(-3)};   // 1.63: không còn dòng Lần đầu nên Gần đây lấy cả câu đầu
 }
 let khungTen=null;
 function dongKhungTen(){ if (khungTen) { khungTen.remove(); khungTen=null; } }
 // 1.64: hồ sơ nền trong bảng tên NPC: chỉ giữ dòng NPC, Nhận dạng, Xưng hô, Việc đã xảy ra (kèm các dòng con của nó).
 function hoSoNhin(base){
   const GIU=/^(NPC|Nhận dạng|Xưng hô|Việc đã xảy ra)$/u; let cur='', out=[];
   for (const l of String(base||'').split('\n')) { const m=l.match(/^\s*[-•*]?\s*([^:：\n|]{2,30}?)\s*[:：]/u);
     if (m && !/^D\d+/u.test(m[1].trim())) cur=m[1].trim();
     if (cur && GIU.test(cur) && l.trim()) out.push(l); }
   return out.join('\n').trim();
 }
 function moKhungTen(hit){
   const c=getCtx(), d=HOST.document, mem=memNow(c), r=hit.key?mem.npc[hit.key]:null;
   dongKhungTen();
   const box=d.createElement('div'); box.className='dp-khung-ten';
   box.style.cssText='position:fixed;left:8px;right:8px;bottom:10px;max-height:52vh;overflow:auto;z-index:2147482990;padding:10px 40px 12px 14px;border-radius:12px;background:rgba(24,24,26,.98);color:#eee;font:14px/1.55 system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.6);';
   const x=d.createElement('button'); x.type='button'; x.textContent='✕'; x.setAttribute('aria-label','Đóng');
   x.style.cssText='position:sticky;float:right;top:0;margin:-4px -32px 0 0;width:32px;height:32px;border:0;border-radius:16px;background:rgba(255,255,255,.12);color:#fff;font-size:16px;line-height:32px;cursor:pointer;';
   x.addEventListener('click',ev=>{ ev.preventDefault(); ev.stopPropagation(); dongKhungTen(); });
   box.appendChild(x);
   const add=(t,css)=>{ const e=d.createElement('div'); e.textContent=t; if (css) e.style.cssText=css; box.appendChild(e); return e; };
   const head=(t)=>add(t,'margin-top:8px;font-weight:600;opacity:.8;');
   add(r ? label(r) : hit.name, 'font-weight:700;font-size:15px;');
   const sw=sentencesWith(c, r ? (r.vi||hit.name) : hit.name);
   const dc=htaOf().filter(e=>hit.key ? e.key===hit.key : (e.npc && lowerNFC(e.npc)===lowerNFC(hit.name)));
   if (dc.length) { head('Đính chính của người chơi'); dc.forEach(e=>add('#'+e.id+' '+e.t)); }
   if (r) {
     const ns=npcNames(r), su=mem.su.filter(v=>ns.some(n=>v.includes(n))).slice(-8);
     if (su.length) { head('Việc liên quan (事)'); su.forEach(v=>add('• '+v)); }
   }
   if (sw.last.length) { head('Gần đây'); sw.last.forEach(t=>add('• '+t)); }
   const nen=r && r.base ? hoSoNhin(r.base) : '';   // 1.62–1.64: chỉ phần Hứa Thất An nhìn thấy được
   if (nen) { head('Hồ sơ nền (gói ký ức)'); add(nen,'white-space:pre-wrap;opacity:.9;'); }
   if (!nen && !sw.count && !dc.length) add('Chưa có gì về người này.');
   d.body.appendChild(box); khungTen=box;
 }
 // 1.70: chạm ba lần (cùng chỗ, trong 0,6 giây) vào lời kể GM: đang đọc thì dừng, không thì đọc từ đoạn chạm. Lần chạm 2, 3 rơi vào bảng NPC vừa mở vẫn được tính.
 const tap3={ n:0, t0:0, x:0, y:0, at:null };
 function chamBa(ev){
   if (!cham3On()) return false;
   const now=Date.now(), x=Number(ev.clientX)||0, y=Number(ev.clientY)||0;
   const tg=ev.target, trongKhung=!!(tg && tg.closest && tg.closest('.dp-khung-ten')), vaoNut=!!(tg && tg.closest && ((tg.closest('button,a,input,textarea,select,summary') && !trongKhung) || (!trongKhung && !tg.closest('.mes_text'))));   // lần chạm 2, 3 phải rơi vào lời kể hay bảng NPC vừa mở
   if (tap3.n>0 && !vaoNut && now-tap3.t0<=600 && Math.hypot(x-tap3.x, y-tap3.y)<=40) {
     tap3.n++; if (tap3.n<3) return false;
     tap3.n=0; try { ev.preventDefault(); ev.stopPropagation(); } catch {}
     try { dongKhungTen(); } catch {}
     if (doc.on) { tamDung(); return true; }
     const a=tap3.at, c=getCtx(); if (!a || !isGmMsg(c.chat[a.i])) return true;
     if (tiengOn() && doc.tam && doc.tam.msg===a.i) { const t=doc.tam; startDoc(t.msg, 0, t); return true; }   // chạy tiếp từ chỗ tạm dừng
     const items=speechItems(c.chat[a.i].mes), tap=tapInBlock(a.block, a.caret);
     let k=itemIndexFor(items, tap.text); if (k<0) k=itemIndexFor(items, a.block.textContent); if (k<0) k=0;
     startDoc(a.i, k); return true;
   }
   tap3.n=0;
   const t=ev.target; if (!t || !t.closest) return false;
   if (t.closest('details,summary,button,a,input,textarea,select,.mes_buttons,.extraMesButtons,.swipe_left,.swipe_right')) return false;
   const text=t.closest('.mes_text'), mes=t.closest('.mes[mesid]'); if (!text || !mes) return false;
   const c=getCtx(), i=Number(mes.getAttribute('mesid')); if (!isGmMsg(c.chat[i])) return false;
   const block=t.closest(BLOCKS) && text.contains(t.closest(BLOCKS)) ? t.closest(BLOCKS) : text;
   tap3.n=1; tap3.t0=now; tap3.x=x; tap3.y=y; tap3.at={ i, block, caret:caretAt(x,y) };
   return false;
 }
 function onChatTap(ev){
   try {
     if (chamBa(ev)) return;
     const path=typeof ev.composedPath==='function'?ev.composedPath():[ev.target];
     if (path.some(n=>n && n.classList && (n.classList.contains('dp-khung-ten')))) return;
     const t=ev.target; if (!t || !t.closest) return;
     if (t.closest('details,summary,button,a,input,textarea,select,.mes_buttons,.extraMesButtons,.swipe_left,.swipe_right')) return;
     const text=t.closest('.mes_text'), mes=t.closest('.mes[mesid]'); if (!text || !mes) return;
     const c=getCtx(), i=Number(mes.getAttribute('mesid')); if (!isGmMsg(c.chat[i])) return;
     const block=t.closest(BLOCKS) && text.contains(t.closest(BLOCKS)) ? t.closest(BLOCKS) : text;
     const caret=caretAt(ev.clientX, ev.clientY);
     if (doc.on) {
       const tap=tapInBlock(block, caret), items=speechItems(c.chat[i].mes);
       let k=itemIndexFor(items, tap.text); if (k<0) k=itemIndexFor(items, block.textContent); if (k<0) return;
       ev.preventDefault(); ev.stopPropagation(); startDoc(i, k); return;
     }
     const tap=tapInBlock(block, caret), hit=nameAt(tap.text, tap.off, memNow(c));
     if (hit) { ev.preventDefault(); moKhungTen(hit); }
   } catch (e) { console.warn('[Đại Phụng chạm]', e); }
 }
 try { const d=HOST.document; if (HOST.__dpChatTap) d.removeEventListener('click',HOST.__dpChatTap,true); d.addEventListener('click',onChatTap,true); HOST.__dpChatTap=onChatTap; } catch (e) { console.warn('[Đại Phụng chạm]', e); }

 // ==== 1.89: HÀNG NÚT ĐỂ APP TỰ XẾP ====
 // Bản 1.17–1.88 ép hàng nút thành một dòng vuốt ngang bằng kiểu đặt thẳng lên khung nút. Bản này không ép nữa; khung nào còn mang dấu của bản cũ
 // (app chưa tắt hẳn khi script mới nạp) thì gỡ các kiểu đó ra để app xếp lại nhiều dòng.
 function goHangNut(){
   try {
     let n=0;
     for (const p of HOST.document.querySelectorAll('[data-dp-row]')) {
       for (const k of ['flex-wrap','overflow-x','overflow-y','white-space','scrollbar-width','-webkit-overflow-scrolling']) p.style.removeProperty(k);
       for (const c of p.children) { c.style.removeProperty('flex'); c.style.removeProperty('white-space'); }
       delete p.dataset.dpRow; n++;
     }
     const st=HOST.document.getElementById('dp-nut-style'); if (st) st.remove();
     return n;
   } catch (e) { console.warn('[Đại Phụng hàng nút]', e); return 0; }
 }
 goHangNut();
 stickyToasts(); setTimeout(stickyToasts,3000);
 try { if (HOST.__dpRowTimer) { HOST.clearInterval(HOST.__dpRowTimer); HOST.__dpRowTimer=null; } } catch {}

 try { if (typeof appendInexistentScriptButtons==='function') { appendInexistentScriptButtons([{name:'Gen lại', visible:true}]); ggCoNut=true; } } catch (e) { console.warn('[Đại Phụng nút Gen lại]', e); }
 try { eventOn(getButtonEvent('Gen lại'), genLai); } catch (e) { console.warn('[Đại Phụng nút Gen lại]', e); }
 try { eventOn(getButtonEvent('Đọc'), docLuot); if (tavern_events.CHAT_CHANGED) eventOn(tavern_events.CHAT_CHANGED, ()=>{ stopDoc(); dongKhungTen(); dongKhungNho(); raState=[]; memCache.key=''; }); } catch (e) { console.error('[Đại Phụng đọc]', e); }
 try { if (tavern_events.CHAT_COMPLETION_PROMPT_READY) eventOn(tavern_events.CHAT_COMPLETION_PROMPT_READY, memoryPrompt); } catch (e) { console.warn('[Đại Phụng trí nhớ]', e); }
 HOST.__DaiPhungTomTat={vnNoi,vnDau,vnBoNoi,vnViec,vnHuyTru,vnSanSang,vnDuoi,vnPhatDan,vnDanDuoc,vnGiong,vnNap,vnDemMa,getVn:()=>vn,ggDonRam,ensureCounter,goHangNut,docNguon,tiengOn,vvGiong,vvNap,getVv:()=>vv,genLai,tamDung,ggChia,ggKhoa,ggToiDa,ggDiaLay,docLuot,ggDan,ggGui,ggThu,ggNoi,ggGoc,ggGiong,ggModel,getGg:()=>gg,docAm,vietBaiTom,diemNoi,catDau,lenhNoi,baiDu,docBaiTom:parseResult,lenhTom:buildCommand,docToc,cleanLine,vuotLai,sauVuotLoi,wdArm,doiCongTac,congTacHtml,chamBa,getDoc:()=>doc,dongBangNV,gapKyUc,tienTrinh,moKhungTen,thongBao,tbQuyen,canonOf,loadCanonOnline,decodeDocObject,rulesPrompt,activeRules,loadRulesOnline,decodeDocPage,stopPoint,autoOn,editModels,onQuota,applyTail,oocTarget,dropOldSwipe,pickTop,stickyToasts,parseChinh,applyChinh,chinhOf,onOocReceived,oocFlow,rewriteLast,getOoc:()=>oocFor,migrateNotes,migrateSec5,sec5Lines,cutSec5,htaOf,saveHta,hsLines,addHtaFrom,doiHs,tachTen,cutNguoiChoi,gopHs,migrateHta,addSkipBtn,buzz,fetchGh,ghVia,errKind,genError,wdFire,getGen:()=>gen,cutQuanHe,addNotesFrom,ganGiong,gopTrung,thayDanhSach,takeLuuY,migrateLuuY,statusLine,speechItems,itemIndexFor,nameAt,moKhungTen,dongKhungTen,moKhungNho,dongKhungNho,raLai,parseRa,getRa:()=>raState,onChatTap,firstVisible,startDoc,speechChunks,docLuot,stopDoc,voiceForDoc,insertCanon,closeGoiY,onGoiYClick,ghiVao,tokVao,realTokens,mocThat,getDemTin:()=>demTin,errKind,onApiErrorMessage,restoreTam,splitModel,syncWorldbook,wbEntries,packetInPrompt,fnv,buildMemory,presentKeys,memoryText,memoryPrompt,trimPacket,onQuota,setModel,order,get lastMemory(){return lastMemory;},parseGoiY,renderGoiY,compact,updateCounter,realTokens,parseResult,buildCommand,buildPacket,readQuests,questsHtml,showQuests,ensureDice,rollLine,keepTurns:KEEP_TURNS,threshold:LIMIT,get lastRaw(){return lastRaw;}};
})();
