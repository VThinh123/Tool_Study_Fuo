# Thay đổi

## 3.3.1

- Sau khi chấm đúng, đổi nút Kiểm tra đáp án thành Câu tiếp theo; sau khi chấm sai, hiển thị Làm lại và Câu tiếp theo cạnh nhau. Câu trung lập vẫn có thể làm lại hoặc tiếp tục.
- Chuyển tiếp giữ nguyên kết quả đã chấm; làm lại chỉ đặt lại lựa chọn của câu hiện tại và ẩn nguồn đáp án, giữ đánh dấu/hiệu chỉnh và tiến độ các câu khác.
- Ẩn nút chuyển tiếp trùng bên dưới sau khi chấm, báo rõ câu cuối và giữ luồng nộp quiz. Hỗ trợ màn hình nhỏ và phím Enter; kiểm thử trên Chrome/Edge gồm câu chọn một/nhiều đáp án, làm lại câu sai, tải lại trang và câu cuối.

## 3.3.0

- Phân tích cụm chữ thay vì chỉ đếm điểm đen khi căn ảnh câu hỏi; loại viền, thanh cuộn và nút chuyển ảnh. Giữ dòng phương án ngắn, hình minh họa và cho chỉnh vùng thủ công với ảnh gốc còn nguyên.
- Tìm lại chữ theo chiều dọc trong cùng cột câu hỏi khi khung cũ bị trắng. Cảnh báo rõ nếu chỉ có khung/mũi tên, giữ cột đáp án đã biết ở ngoài vùng câu hỏi. Làm mới ảnh cùng đường dẫn sau khi khôi phục để tránh giữ trạng thái trắng cũ.
- Thêm quiz lấy ngẫu nhiên không lặp mã câu trong một đề/cả môn, chọn số câu, nguồn tất cả/chưa làm/câu sai và tùy chọn chỉ câu có đáp án tham khảo.
- Lựa chọn quiz được lưu riêng; chỉ nộp toàn bộ bài mới mở đáp án và điểm. Hỗ trợ nhiều đáp án, câu bỏ qua, câu trung lập, rà kết quả và lưu kết quả vào tiến độ theo lựa chọn của người dùng.
- Giữ lượt quiz qua tải lại trang, chuyển môn và sao lưu/khôi phục; thoát quay về chế độ học trước đó. Lượt quiz lưu không tương thích không làm mất tiến độ học thường.
- Nâng phiên bản bộ chạy để phục vụ các mô-đun mới và thay phiên bản cũ khi mở file CMD. Không thêm thư viện phụ thuộc hay đưa dữ liệu môn lên Git.
- Kiểm thử thuật toán vùng ảnh, đề có đáp án số ngắn, chấm quiz, lưu trạng thái và thao tác thật trên Chrome/Edge; kiểm thử khởi động từ đường dẫn tiếng Việt, PATH rỗng và thay tiến trình cũ. Firefox/WebKit chưa được kiểm thử trực tiếp.

## 3.2.0

- Thêm nút Làm lại câu sai với số câu trong bộ đề đang chọn hoặc toàn môn.
- Chỉ đặt lại lựa chọn/kết quả của câu đã chấm sai, giữ đánh dấu, hiệu chỉnh, vùng ảnh và tiến độ các câu khác. Câu chưa làm/chưa rõ đáp án không bị đưa vào lượt.
- Giữ danh sách cố định khi chấm, hiển thị tiến độ lượt, cho làm tiếp các câu còn sai sau khi hoàn thành và thoát về đề đang học.
- Lưu/khôi phục lượt qua tải lại trang, chuyển môn và sao lưu tiến độ; tiếp tục hỗ trợ bản sao lưu cũ.
- Kiểm thử câu chọn một/nhiều đáp án, phạm vi đề, hiệu chỉnh cá nhân, câu trung lập, nhiều lượt làm lại và giao diện trên Chrome/Edge.

## 3.1.0

- Dùng ảnh HTML thay cho ảnh nhúng trong SVG. Tự thử PNG nếu tải/giải mã thất bại; hiện thông báo và nút khôi phục khi mất tệp hoặc mất kết nối.
- Kiểm tra vùng ảnh trắng, mở rộng trong khung câu hỏi khi tìm được nội dung; cho kéo chọn lại vùng ảnh và lưu cùng tiến độ/sao lưu.
- Giữ toàn bộ ảnh mới, cắt ở bước hiển thị. Tiếp tục gộp ảnh trùng và nén lossless/gzip.
- Chuẩn hóa WebP, JPEG xoay EXIF và PNG trong suốt trước OCR; hạn chế phụ thuộc codec ảnh cài trên Windows. Ảnh đọc OCR lỗi vẫn có thể xem và hiệu chỉnh khi giải mã được.
- Đường dẫn ảnh được dựng từ thư viện hiện tại, không lấy đường dẫn tuyệt đối của máy cũ. Khôi phục riêng ảnh thiếu/hỏng và giữ mã môn, kể cả khi thứ tự tệp khác giữa máy/trình duyệt.
- Sửa việc dịch tọa độ lần nữa khi OCR đọc lại một ảnh đã được cắt bởi bản cũ. Dùng lại kết quả các câu tốt khi khôi phục một ảnh, kể cả khi thiếu cache OCR.
- Kiểm tra Node, bộ giải mã và quyền ghi; thông báo lỗi cài đặt, đầy ổ, sai tiến trình/cổng rõ hơn. Ghi nhật ký khi máy chủ không khởi động và tránh ngắt một lần nhập ảnh đang chạy.
- Kiểm thử bằng dữ liệu mẫu trên Chrome/Edge, PNG/WebP/JPEG, đường dẫn tiếng Việt, khởi động lại thư viện đã di chuyển, PATH rỗng, ảnh lỗi và vùng cắt trắng. Firefox/WebKit chưa được chạy kiểm thử trực tiếp cho bản phát hành này.

## 3.0.1

- Tìm Windows PowerShell qua đường dẫn hệ thống, không phụ thuộc vào PATH.
- Phát hiện và thay tiến trình tool cũ sau cập nhật.

## 3.0.0

- Phát hành chương trình riêng trên GitHub, hướng dẫn cài đặt tiếng Việt và thư viện nhiều môn. Không kèm dữ liệu môn.
