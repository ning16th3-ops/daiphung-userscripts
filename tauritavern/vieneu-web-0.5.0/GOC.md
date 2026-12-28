# Bản dựng vieneu-tts-web 0.5.0

Thư mục này là bản dựng (`dist/`) của **vieneu-tts-web** bản **0.5.0**: VieNeu-TTS v3 Turbo chạy trong trình duyệt bằng WebAssembly, kèm `LICENSE`, `NOTICE` của dự án và giấy phép của sea-g2p (`LICENSE-sea-g2p`).

- Dự án gốc: https://github.com/webdev-toanpham/vieneu-tts-web
- Mã nguồn đã dùng: thẻ `v0.5.0`, commit `23bf562c69f8de949a971896bb9e8100702f8039`. Không sửa dòng nào.
- Cách dựng: `node scripts/build.mjs` của chính dự án, với rolldown 1.4.0 (đúng bản ghi trong `package-lock.json`).
- Giấy phép: Apache License 2.0 (xem `LICENSE`, `NOTICE`).
- Ngày dựng: 29/12/2026.

Trong thư mục này KHÔNG có model. Khi chạy lần đầu, gói tự tải khoảng 272 MB từ các địa chỉ ghim sẵn trong mã của nó:

- `huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo` (model VieNeu-TTS v3 Turbo, bản int8)
- `huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX` (bộ giải mã tiếng)
- `raw.githubusercontent.com/pnnbao97/sea-g2p` (từ điển phiên âm)

và giữ lại trong bộ nhớ của ứng dụng (Cache API, ngăn `vieneu-tts-web-1`).

Script Đại Phụng (`tauritavern/DaiPhung_script.js`, từ bản 1.90) nạp gói từ đúng thư mục này qua jsDelivr, ghim theo mã commit. Gói tạo luồng phụ theo địa chỉ của chính nó; vì trình duyệt cấm tạo luồng phụ từ mã khác nguồn gốc, script cài một miếng đệm cho `Worker` trước khi nạp (xem `vnDemMa` trong script).

Muốn nâng bản: dựng bản mới vào một thư mục mới (ví dụ `vieneu-web-0.5.1/`), đọc lại mã, rồi đổi `VN_VER` và mã commit trong script.
