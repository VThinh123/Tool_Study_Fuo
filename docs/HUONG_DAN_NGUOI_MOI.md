# Hướng dẫn cho người mới

[← Về README](../README.md)

## 1. Tải và cài lần đầu

1. Cài Node.js 22 trở lên từ [nodejs.org](https://nodejs.org/en/download), giữ thành phần npm trong trình cài đặt. Đóng rồi mở lại Terminal nếu trước đó bạn đã mở Terminal.
2. Tải repo bằng **Code → Download ZIP** và giải nén toàn bộ. Không chạy các file ngay bên trong ZIP.
3. Đặt tool trong thư mục có quyền ghi, ví dụ `D:\Tool_Study_Fuo`. Bạn không cần chép thư mục đề vào thư mục chương trình.
4. Chạy **Cai_Dat_Lan_Dau.cmd**, chờ dòng `Cai dat thanh cong`.
5. Chạy **Mo_Tool_On_Tap.cmd**. Nếu trình duyệt không tự mở, truy cập **http://127.0.0.1:4173**.

Lần cài đặt cần Internet để tải thư viện; sau đó có thể học và đọc ảnh offline khi máy đã có ngôn ngữ Windows OCR cần thiết.

## 2. Nhập môn học đầu tiên

Chuẩn bị một thư mục môn, bên trong là các thư mục đề. Mỗi ảnh chứa một câu hỏi và các phương án trả lời. Có thể dùng PNG, JPG/JPEG, BMP hoặc WebP; không cần đổi tên các ảnh trùng nhau nếu chúng thuộc các thư mục đề khác nhau.

Trong tool:

1. Bấm **Chọn thư mục môn học**.
2. Chọn thư mục môn hoặc một thư mục đề riêng, rồi đồng ý cho trình duyệt đọc các tệp trong thư mục đó.
3. Kiểm tra tên môn, số ảnh và danh sách bộ đề trên màn hình.
4. Bấm **Nạp câu hỏi và bắt đầu học**.
5. Đợi các bước nhận ảnh, đọc OCR và tối ưu/lưu dữ liệu hoàn tất. Thư mục lớn có thể mất vài phút hoặc lâu hơn tùy máy và số ảnh.

Không cần bấm Next từng ảnh để nạp. Tool tự duyệt các thư mục con. Nếu ngắt giữa chừng, mở lại tool và chọn lại đúng thư mục để tiếp tục từ phần kết quả đã lưu.

Môn nhập xong sẽ hiện trong **Môn đã lưu**. Những lần sau chọn **Mở môn**, không cần chọn thư mục nguồn hay chạy lại OCR.

## 3. Trả lời câu hỏi

- Đọc đề và các phương án ngay trên ảnh. Dùng **+**, **−**, **Vừa khung** hoặc **Ảnh lớn** để nhìn rõ.
- Bấm nút A, B, C… bên dưới ảnh. Câu chọn nhiều yêu cầu chọn đủ số đáp án trước khi kiểm tra.
- Bấm **Kiểm tra đáp án** để xem kết quả và cột nguồn bên cạnh.
- Chỉ khi toàn bộ tổ hợp đáp án khớp đáp án tham khảo thì câu nhiều lựa chọn mới được tính đúng.
- Dùng **Câu trước/Câu tiếp theo**, đánh dấu hoặc bộ lọc để ôn lại.

Nếu tool nhận sai số lựa chọn hoặc kiểu chọn, mở **Điều chỉnh số lựa chọn theo ảnh**, chỉnh số phương án và số đáp án cần chọn. Thiết lập được nhớ riêng cho câu đó.

Nếu nguồn tham khảo sai, dùng **Hiệu chỉnh đáp án tham khảo** sau khi đối chiếu. Câu thiếu căn cứ có thể hiện kết quả trung lập; không phải mọi câu đều có đáp án xác định được tự động.

### Làm lại câu sai trong một bộ đề

1. Trong mục **Bộ đề**, chọn đề muốn làm lại. Nếu chọn **Tất cả bộ đề**, tool lấy câu sai của cả môn đang mở.
2. Bấm **Làm lại câu sai (N)**. Chỉ những câu đã kiểm tra và được chấm sai mới được lấy; các câu đúng, chưa làm hoặc chưa rõ đáp án được giữ.
3. Đọc ảnh và chọn đáp án lại. Lựa chọn/kết quả cũ của các câu trong lượt được đặt lại và cột đáp án được ẩn. Đánh dấu, đáp án tự hiệu chỉnh và vùng ảnh đã chỉnh vẫn còn.
4. Danh sách câu trong lượt không thay đổi khi chấm. Sau khi làm đủ, có thể bấm **Làm lại câu sai** lần nữa để ôn riêng những câu vẫn sai.
5. Bấm **Thoát làm lại** để về đề đang chọn. Đổi bộ đề cũng thoát chế độ; câu nào chưa trả lời lại sẽ nằm trong nhóm chưa làm. Tải lại trang hoặc chuyển môn rồi quay lại thì tool tiếp tục lượt đã lưu.

Khung phía trên câu hỏi hiển thị tiến độ của lượt làm lại; các thống kê đầu trang vẫn tính cho cả bộ đề đang chọn. Trong lượt này, bộ lọc và tìm kiếm tạm khóa. Nút làm lại sẽ bị khóa nếu không có câu sai hoặc lượt hiện tại chưa hoàn thành. Kết quả lần làm mới được dùng để cập nhật tiến độ.

## 4. Thêm môn và chuyển môn

Trong lúc học, menu **Chuyển môn học** ở đầu trang mở các môn đã lưu. Bấm **Thư viện môn** để về danh sách hoặc nhập môn mới. Kết quả, đánh dấu và hiệu chỉnh được lưu riêng theo môn.

Nếu thêm, xóa, đổi tên hoặc sửa ảnh trong thư mục nguồn rồi nhập lại, tool có thể xem đó là một phiên bản bộ đề mới. Nên giữ bản sao lưu tiến độ của phiên bản cũ trước khi thay đổi tài liệu.

## 5. Sao lưu và chuyển máy

Có hai phần cần sao lưu:

| Phần | Nơi lưu | Cách chuyển |
| --- | --- | --- |
| Nội dung môn, ảnh đã tối ưu, OCR và đáp án đọc được | `Du_lieu_on_tap` cạnh `pmg201-study` | Sao chép toàn bộ thư mục, gồm cả `_assets` |
| Tiến độ, đánh dấu, kiểu chọn đã sửa và đáp án tự hiệu chỉnh | Dữ liệu trang trong trình duyệt | Mở từng môn → **Sao lưu** → giữ tệp JSON |

Trên máy mới, tải/cài tool rồi đặt `Du_lieu_on_tap` ở đúng cùng cấp với `pmg201-study`. Mở đúng môn và dùng **Khôi phục** để nhập JSON tiến độ của môn đó. Dùng cùng địa chỉ `http://127.0.0.1:4173` khi truy cập.

Không chỉ chép riêng thư mục `Ten_mon`, vì ảnh dùng chung nằm trong `_assets`. Xóa dữ liệu trình duyệt, đổi trình duyệt hoặc dùng chế độ riêng tư có thể làm mất tiến độ chưa sao lưu. Thư viện môn trên ổ đĩa vẫn là phần lưu riêng.

## 6. Lỗi thường gặp

### Ảnh câu hỏi trắng hoặc không tải được

1. Cập nhật bản **3.1.0 trở lên**, giữ nguyên `Du_lieu_on_tap`, rồi mở lại **Mo_Tool_On_Tap.cmd**. Chỉ tải lại tab không thay chương trình cũ đang chạy nền. Nếu tool đang nhập ảnh, đợi nhập xong trước khi cập nhật.
2. Khi ảnh lỗi tải/giải mã, tool thử bản PNG tương thích. Nếu vẫn lỗi, thông báo sẽ có **Thử tải lại ảnh** và **Khôi phục ảnh**.
3. Nếu ảnh đã tải nhưng phần câu hỏi bị cắt nhầm, bấm **Chỉnh vùng ảnh** và kéo chuột khoanh đủ đề cùng các phương án. Bấm **Lưu vùng đã chọn**. Vùng chỉnh được lưu cùng tiến độ và bản sao lưu. Ảnh trong cửa sổ chỉnh là ảnh gốc, có thể chứa đáp án.
4. Nếu ảnh gốc trong cửa sổ chỉnh cũng trắng/thiếu chữ, bấm **Khôi phục ảnh**, chọn lại **đúng thư mục môn ban đầu**, rồi bấm nạp. Tool chỉ nhận lại ảnh cần sửa, giữ nguyên mã môn và kết quả học của các câu khác.
5. Khi chuyển máy, chép **toàn bộ** `Du_lieu_on_tap`, gồm `_assets`. Chép riêng thư mục tên môn sẽ thiếu ảnh.

Bản dữ liệu cũ có thể đã cắt bỏ nội dung do nhận sai bố cục; cần ảnh nguồn để khôi phục phần bị mất. Không cần xóa cả thư viện hay xóa tiến độ để sửa một ảnh.

Tool dùng ảnh HTML và PNG dự phòng để phù hợp với các trình duyệt hiện đại, không bắt buộc Chrome. Nếu trình duyệt/tiện ích đã tắt toàn bộ hình ảnh hoặc chặn địa chỉ cục bộ, cần cho phép hình ảnh và địa chỉ `127.0.0.1`. Chế độ chặn lưu trữ của trình duyệt có thể làm mất khả năng nhớ tiến độ, nhưng ảnh vẫn được hiển thị; hãy dùng Sao lưu trước khi đóng trang.

### Không tìm thấy Node.js hoặc npm

Cài Node.js 22 trở lên kèm npm rồi mở lại file CMD. Kiểm tra trong Terminal:

```powershell
node --version
npm.cmd --version
```

### PowerShell ENOENT

Lỗi `spawn powershell.exe ENOENT` nghĩa là chương trình chưa khởi chạy được Windows PowerShell để đọc ảnh. Bản 3.0.0 gọi PowerShell thông qua `PATH`; máy thiếu đường dẫn PowerShell trong `PATH` có thể gặp lỗi này dù PowerShell vẫn có trên ổ đĩa.

**Cách sửa:** tải bản tool mới nhất từ GitHub, giải nén và chép đè mã chương trình vào thư mục đang dùng, giữ nguyên `Du_lieu_on_tap`. Sau đó mở lại **Mo_Tool_On_Tap.cmd** để thay tiến trình bản cũ, tải lại trang và chọn lại thư mục đề đã nhập dở. Bản 3.0.1 tự tìm PowerShell qua đường dẫn hệ thống, không yêu cầu tự chỉnh `PATH`.

Có thể kiểm tra PowerShell tích hợp bằng **Win + R**, nhập:

```text
%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe
```

Nếu cửa sổ PowerShell mở được, tải bản sửa là bước xử lý phù hợp. Nếu Windows không tìm thấy cả tệp này, cần kiểm tra/khôi phục thành phần **Windows PowerShell** trên máy hoặc nhờ người quản trị hỗ trợ. Tool dùng Windows PowerShell tích hợp; cài riêng PowerShell 7 (`pwsh`) không đổi bộ chạy mà tool đang gọi. Tool cần chạy trên Windows, không hỗ trợ OCR bằng script này trên macOS/Linux.

Lỗi này xuất hiện trước bước đọc OCR. Lỗi thiếu ngôn ngữ OCR tiếng Anh là trường hợp khác, hướng dẫn bên dưới.

### Thiếu Windows OCR tiếng Anh

Nếu có lỗi `Windows OCR English (en-US) is not installed`, vào **Settings → Time & language → Language & region** (tên mục có thể khác theo bản Windows), thêm **English (United States)** và cài thành phần **Optical character recognition / OCR** trong tùy chọn ngôn ngữ. Việc tải thành phần ngôn ngữ cần Internet. Sau đó mở lại tool và nhập lại thư mục.

Tool tạo bộ đọc OCR với ngôn ngữ `en-US`; Windows cần có ngôn ngữ OCR tương ứng. Xem [tài liệu Microsoft về OcrEngine](https://learn.microsoft.com/en-us/uwp/api/windows.media.ocr.ocrengine.trycreatefromlanguage).

### Thiếu sharp hoặc npm cài đặt thất bại

Chạy lại **Cai_Dat_Lan_Dau.cmd** khi có mạng. Có thể chạy thủ công tại thư mục repo:

```powershell
cd pmg201-study
npm.cmd ci
```

Dùng `npm.cmd` trong PowerShell để tránh lỗi chính sách thực thi đối với file `npm.ps1`. Không cần tự tải DLL hoặc chép `node_modules` từ máy khác.

### Mở index.html nhưng không đọc được thư mục

Khởi động bằng **Mo_Tool_On_Tap.cmd**. Mở HTML trực tiếp không chạy được máy chủ cục bộ và Windows OCR.

### Không vào được trang hoặc cổng 4173 đã được sử dụng

Chạy lại file mở tool. Nếu vẫn lỗi, mở Terminal tại thư mục repo và chạy:

```powershell
node pmg201-study/server.cjs
```

Giữ cửa sổ này mở trong lúc dùng tool để xem thông báo lỗi. Nếu báo `EADDRINUSE`, kiểm tra ứng dụng đang dùng cổng 4173. Nếu chính tool đã chạy, mở `http://127.0.0.1:4173`. Không dừng tiến trình chưa xác định được.

Bản mới kiểm tra tiến trình đang chạy và thư mục chương trình, tránh mở nhầm bản cũ từ lần giải nén khác. Nếu không khởi động được, file mở tool sẽ báo vị trí nhật ký khởi động trong thư mục tạm Windows. Có thể chạy `npm.cmd run doctor` tại `pmg201-study` để kiểm tra môi trường. Không chép `node_modules` từ máy khác; chạy lại **Cai_Dat_Lan_Dau.cmd** trên máy đích để nhận đúng thư viện cho kiến trúc Node.js.

Nếu cần giữ ứng dụng đang dùng cổng 4173, có thể chọn một cổng khác trong PowerShell tại thư mục repo:

```powershell
$env:STUDY_PORT="4174"
node pmg201-study/start.cjs
```

Dùng lại cùng cổng cho những lần sau. Tiến độ trình duyệt gắn với địa chỉ và cổng, nên cần Sao lưu/Khôi phục khi đổi cổng; thư viện môn trên ổ đĩa vẫn giữ nguyên.

### Câu bị thiếu đáp án hoặc nút lựa chọn không khớp

Đối chiếu ảnh và sửa số phương án/số đáp án cần chọn trong giao diện. Có thể hiệu chỉnh đáp án tham khảo theo tài liệu của bạn. OCR phụ thuộc bố cục và độ rõ của ảnh; công cụ không tự giải câu hỏi.

### Chuyển sang trình duyệt khác không thấy tiến độ

Mở lại trình duyệt cũ, xuất **Sao lưu** của từng môn, rồi nhập **Khôi phục** trong trình duyệt mới. Sao chép `Du_lieu_on_tap` chỉ chuyển nội dung môn.

## 7. Cập nhật tool

Trước khi cập nhật, xuất tiến độ từng môn và sao lưu toàn bộ `Du_lieu_on_tap`. Sau khi thay mã chương trình bằng bản mới, chạy lại **Cai_Dat_Lan_Dau.cmd** nếu thư viện phụ thuộc đã thay đổi, rồi mở tool như bình thường. Giữ thư viện môn ở cùng cấp với `pmg201-study`.

Repo không chứa thư mục môn đã xử lý. Chỉ đóng góp mã nguồn và tài liệu; không commit đề thi, OCR, JSON tiến độ hoặc ảnh riêng tư.
