# Mã chương trình Góc ôn tập

Xem [README chính](../README.md) và [hướng dẫn người mới](../docs/HUONG_DAN_NGUOI_MOI.md).

Từ thư mục này:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

- `server.cjs`: máy chủ cục bộ tại 127.0.0.1:4173.
- `folder-loader.js`: chọn thư mục, nhập ảnh và thư viện nhiều môn.
- `app.js`, `core.js`: giao diện học, chấm đáp án và tiến độ trong trình duyệt.
- `lib/banks.cjs`: tổng hợp câu hỏi và điều phối Windows OCR.
- `lib/storage.cjs`: thư mục môn, gzip, ảnh dùng chung và nén lossless.
- `scripts/recognize-bank.ps1`: đọc ảnh bằng Windows OCR en-US.

Các bài kiểm tra trong repo dùng dữ liệu mẫu tạo khi chạy, không cần hay cung cấp đề thi thật. Thư mục dữ liệu môn được tạo ngoài thư mục mã chương trình, tại `../Du_lieu_on_tap`, và được bỏ qua bởi Git.
