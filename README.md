# Tool Study Fuo · Góc ôn tập từ ảnh

Biến thư mục ảnh đề trắc nghiệm thành một thư viện ôn tập trên máy: xem ảnh câu hỏi, chọn đáp án, kiểm tra kết quả và đối chiếu bình chọn/lời giải trong ảnh nguồn.

Tool hỗ trợ nhiều môn, nhiều bộ đề và câu chọn một hoặc nhiều đáp án. Câu hỏi được hiển thị bằng ảnh để tránh mất chữ do OCR; dữ liệu đã đọc được lưu lại để những lần sau mở môn ngay từ giao diện.

**Repo chỉ chứa chương trình. Bạn tự chuẩn bị và nhập thư mục đề của mình.**

**Bản 3.3.1** cải thiện thao tác sau khi chấm: đúng thì nút chính thành **Câu tiếp theo**; sai thì có **Làm lại** và **Câu tiếp theo** ngay cạnh nhau. Câu chưa rõ đáp án vẫn cho làm lại hoặc tiếp tục; ở câu cuối có thông báo rõ. Giữ các tính năng căn ảnh và quiz ngẫu nhiên của 3.3.0. Sau khi cập nhật, chạy lại **Mo_Tool_On_Tap.cmd** và nhấn **Ctrl + F5** trên trang để dùng giao diện mới; giữ nguyên `Du_lieu_on_tap`.

## Bắt đầu nhanh trên Windows

1. Cài **Node.js 22 trở lên**, kèm npm, từ [trang tải chính thức](https://nodejs.org/en/download). Bản tool này đã được kiểm tra bằng Node.js 24 trên Windows.
2. Ở đầu trang GitHub, chọn **Code → Download ZIP**, rồi **giải nén toàn bộ** vào một thư mục có quyền ghi, ví dụ `D:\Tool_Study_Fuo`. Có thể dùng Git thay thế: `git clone https://github.com/VThinh123/Tool_Study_Fuo.git`.
3. Nhấp đúp **Cai_Dat_Lan_Dau.cmd**. Chờ thông báo cài đặt thành công; bước này cần Internet để tải thư viện nén ảnh.
4. Nhấp đúp **Mo_Tool_On_Tap.cmd**. Trình duyệt sẽ mở **http://127.0.0.1:4173**.
5. Bấm **Chọn thư mục môn học**, chọn thư mục đề của bạn và bấm **Nạp câu hỏi và bắt đầu học**.

Máy cần **Windows 10/11**, Windows PowerShell, **Windows OCR tiếng Anh `en-US`** và trình duyệt hiện đại có hỗ trợ chọn thư mục, chẳng hạn Chrome, Edge, Firefox, Cốc Cốc hoặc Opera. **Không bắt buộc Chrome.** Ảnh dùng phần tử [HTML img](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img), có PNG dự phòng khi trình duyệt không giải mã được định dạng đã lưu. Nếu nhập ảnh báo thiếu OCR, xem [hướng dẫn cài OCR và xử lý lỗi](docs/HUONG_DAN_NGUOI_MOI.md#thiếu-windows-ocr-tiếng-anh).

Sau khi cài thư viện và ngôn ngữ OCR, việc đọc ảnh và học diễn ra trên máy, không cần Internet hay API key. Không mở trực tiếp `index.html`; file CMD khởi động chương trình cần thiết để OCR hoạt động.

## Chức năng chính

- **Thư viện nhiều môn:** nhập một lần, mở lại từ thẻ môn hoặc menu **Chuyển môn học**. Nhận cả thư mục môn chứa nhiều thư mục đề lồng nhau.
- **Học bằng ảnh:** giữ phần câu hỏi và các phương án, có phóng to/thu nhỏ và xem ảnh lớn. Cột đáp án được ẩn trước khi kiểm tra.
- **Tự xử lý ảnh trắng/lỗi:** mở rộng vùng câu hỏi nếu vùng cắt nhận diện bị trắng; có **Chỉnh vùng ảnh**, thử tải lại và **Khôi phục ảnh**. Nếu mất tệp, chọn lại thư mục nguồn để nhập lại riêng ảnh đó, giữ mã môn và tiến độ.
- **Chọn một hoặc nhiều đáp án:** nút A–H; có thể sửa số phương án và số đáp án cần chọn riêng cho từng câu nếu nhận diện chưa đúng.
- **Chấm theo nguồn tham khảo:** ưu tiên tỷ lệ bình chọn, rồi xét bình luận/lời giải khi cần. Câu chưa đủ căn cứ được chấm trung lập. Bạn có thể tự hiệu chỉnh đáp án.
- **Theo dõi tiến độ:** lọc câu sai/chưa làm, đánh dấu, trộn câu, tìm kiếm nội dung OCR, xuất và khôi phục bản sao lưu tiến độ.
- **Làm lại câu sai:** chọn bộ đề rồi bấm nút có số câu sai. Chỉ các câu đã chấm sai được đưa vào lượt làm lại, ẩn đáp án và cho trả lời lại; giữ đánh dấu, hiệu chỉnh và kết quả các câu khác.
- **Quiz ngẫu nhiên:** lấy số câu tùy chọn từ một bộ đề hoặc cả môn, có nguồn câu chưa làm/câu sai. Mỗi câu xuất hiện một lần; nộp bài mới hiện đáp án và điểm. Lượt quiz được lưu riêng, chỉ cập nhật tiến độ ôn tập khi bạn bấm lưu kết quả.
- **Lưu trữ gọn:** nén JSON/OCR bằng gzip, dùng chung ảnh trùng và nén ảnh phù hợp bằng WebP lossless. Không giảm độ phân giải của vùng ảnh được giữ.

## Chuẩn bị thư mục đề

```text
Ten_mon_cua_ban/
  De_01/
    Trang_001.png
    Trang_002.png
  De_02/
    Trang_001.jpg
```

Mỗi ảnh tương ứng **một câu hỏi**. Ảnh nên chứa đề và các phương án; nếu có bình chọn/lời giải/bình luận bên phải theo bố cục được hỗ trợ, tool sẽ đọc nguồn đó để tổng hợp đáp án. Có thể nhập ảnh chỉ có đề, rồi tự đối chiếu và hiệu chỉnh đáp án.

Tool hỗ trợ **PNG, JPG/JPEG, BMP, WebP**. PDF được liệt kê như tài liệu đi kèm, chưa tự tách thành câu hỏi. Giới hạn hiện tại: **5.000 ảnh câu hỏi mỗi lần**, **64 MB mỗi tệp**. Bố cục ảnh lạ, ảnh mờ hoặc ảnh chứa nhiều câu có thể cần xử lý trước hoặc chỉnh lại trong giao diện.

## Dùng hằng ngày

1. Mở `Mo_Tool_On_Tap.cmd`.
2. Chọn **Mở môn** trong thư viện hoặc dùng menu **Chuyển môn học**; không cần trỏ lại thư mục nguồn.
3. Chọn bộ đề, đọc ảnh, chọn đáp án và bấm **Kiểm tra đáp án**.
4. Đọc kết quả rồi đối chiếu phần bình chọn/lời giải vừa được mở ở bên cạnh. Đúng thì bấm **Câu tiếp theo** ngay tại nút vừa kiểm tra; sai thì chọn **Làm lại** để trả lời lại câu đó hoặc **Câu tiếp theo** để tiếp tục và giữ kết quả sai cho lần ôn sau.
5. Dùng **Sao lưu** định kỳ để lưu tiến độ ra tệp JSON.

Phím tắt: **A–H** hoặc **1–8** để chọn; **Enter** để kiểm tra/chuyển câu khi con trỏ không nằm trong ô nhập hoặc nút.

Xem [hướng dẫn cho người mới](docs/HUONG_DAN_NGUOI_MOI.md) để biết chi tiết về câu nhiều đáp án, thêm môn, sao lưu, chuyển máy và xử lý lỗi.

## Làm lại các câu sai

Chọn **Bộ đề** muốn ôn rồi bấm **Làm lại câu sai (N)**. Chọn **Tất cả bộ đề** nếu muốn gom câu sai của cả môn. Tính năng lấy các câu sai trong phạm vi bộ đề, tự bỏ từ khóa/bộ lọc đang dùng; câu đúng, chưa làm và chưa rõ đáp án không được đưa vào lượt này.

Danh sách được giữ cố định trong suốt lượt làm lại, nên trả lời đúng không làm câu đó biến mất. Hoàn thành lượt rồi bấm nút lần nữa để làm tiếp các câu vẫn sai, hoặc bấm **Thoát làm lại** để quay về bộ đề. Đổi bộ đề cũng kết thúc chế độ làm lại. Các câu chưa trả lời trong lượt đã thoát vẫn là câu chưa làm.

Tải lại trang hoặc chuyển môn rồi quay lại sẽ giữ lượt đang học; bản **Sao lưu/Khôi phục** cũng chứa lượt này. Kết quả mới thay thế kết quả cũ của các câu được làm lại; đánh dấu, đáp án hiệu chỉnh và vùng ảnh đã chỉnh được giữ. Trong lượt đang học, bộ lọc/tìm kiếm tạm khóa để giữ danh sách ổn định. Khi không có câu sai, nút sẽ bị vô hiệu hóa.

## Làm quiz ngẫu nhiên

1. Mở môn, bấm **Quiz ngẫu nhiên**.
2. Chọn một bộ đề hoặc **Tất cả bộ đề**, nguồn **Tất cả câu hỏi / Câu chưa làm / Câu đã làm sai**, rồi nhập số câu. Mặc định chỉ lấy câu có đáp án tham khảo; bỏ chọn nếu muốn tự đối chiếu cả câu chưa rõ đáp án.
3. Bấm **Bắt đầu quiz**. Tool lấy ngẫu nhiên các câu không trùng mã câu trong lượt. Có thể quay lại sửa lựa chọn hoặc dùng bảng số câu để bỏ qua; cột đáp án được ẩn đến khi nộp toàn bộ bài.
4. Bấm **Nộp bài quiz** để xem điểm và rà từng câu. Câu nhiều đáp án phải khớp toàn bộ; câu có đáp án nhưng bị bỏ qua/chưa chọn đủ được tính 0 điểm. Câu chưa xác định đáp án được giữ trung lập và không nằm trong mẫu số tính điểm.
5. Bấm **Lưu kết quả vào tiến độ** nếu muốn cập nhật kết quả ôn tập của các câu đã trả lời đủ. Câu bỏ qua và đánh dấu cũ được giữ. **Quiz mới** thay lượt hiện tại; **Thoát quiz** quay về chế độ học thường và kết thúc lượt quiz.

Đóng/tải lại trang hoặc chuyển môn rồi quay lại sẽ tiếp tục lượt quiz; **Sao lưu/Khôi phục** cũng chứa lượt đó. Tính năng **Trộn câu** vẫn dùng để đảo thứ tự danh sách khi học thường. Trong quiz, muốn chỉnh số lựa chọn hoặc kiểu chọn bị OCR nhận sai, hãy thoát quiz để chỉnh câu trong chế độ học thường rồi tạo lượt mới. Chỉnh vùng từ ảnh nguồn chỉ mở sau khi nộp hoặc thoát quiz, vì ảnh nguồn có thể chứa đáp án.

## Dữ liệu và quyền riêng tư

Lần nhập đầu tiên, tool tự tạo thư mục **Du_lieu_on_tap** ở cùng cấp với thư mục chương trình **pmg201-study**:

```text
Tool_Study_Fuo/
  Cai_Dat_Lan_Dau.cmd
  Mo_Tool_On_Tap.cmd
  pmg201-study/               mã chương trình và thư viện cài bằng npm
  Du_lieu_on_tap/             tự tạo sau khi nhập môn, không có trên GitHub
    Ten_mon/
      manifest.json
      subject.json
      bank.json.gz
      ocr.json.gz
    _assets/                 ảnh/tài liệu dùng chung giữa các đề
```

Ảnh chỉ được chuyển từ trình duyệt đến chương trình tại `127.0.0.1`. Tool không gửi ảnh đến dịch vụ OCR bên ngoài và không ghi đè ảnh gốc. **Từ 3.1.0, ảnh nhập mới được giữ đầy đủ, chỉ cắt khi hiển thị**, tránh mất chữ do nhận sai bố cục. WebP được giải mã bằng thư viện đi kèm trước OCR, JPEG được xử lý hướng xoay EXIF và ảnh trong suốt được đặt trên nền trắng. Ảnh trùng vẫn chỉ lưu một lần; JSON và OCR vẫn nén gzip.

Một số bản dữ liệu tạo trước 3.1.0 đã bỏ các vùng ngoài khung nhận diện. Cập nhật mã không thể khôi phục những điểm ảnh đã bị bỏ: nếu môn cũ vẫn trắng/thiếu chữ, dùng **Chỉnh vùng ảnh → Khôi phục ảnh** và chọn lại đúng thư mục đề gốc. Các câu khác và tiến độ được giữ.

**Nội dung môn** nằm trong `Du_lieu_on_tap`; **tiến độ, đánh dấu và hiệu chỉnh** nằm trong dữ liệu trang của trình duyệt. Sao chép thư viện môn sang máy khác không tự chuyển tiến độ: cần xuất **Sao lưu** và nhập **Khôi phục** riêng. `.gitignore` loại thư viện môn, ảnh đề, OCR, bản sao lưu, cache và `node_modules` khỏi Git.

## Quy tắc đáp án và giới hạn OCR

Với câu chọn một đáp án, nếu A có 24% và B có 76% thì tool dùng **B**, kể cả bình luận/lời giải chọn A. Với câu chọn nhiều, lấy đủ số phương án có tỷ lệ cao nhất theo yêu cầu nhận diện được. Khi đồng hạng ở vị trí cần chọn, xét số lượt nếu đọc được đầy đủ, rồi xét bình luận và dòng đáp án trong lời giải. Nếu không có bình chọn đủ căn cứ thì dùng bình luận trước lời giải. Đáp án tự hiệu chỉnh được ưu tiên riêng.

Đây là **đáp án tham khảo theo nguồn**, không phải hệ thống tự giải câu hỏi. Bình chọn nhiều nhất có thể sai về kiến thức. OCR có thể đọc nhầm tỷ lệ, số lựa chọn hoặc kiểu chọn; luôn đối chiếu ảnh khi có nghi ngờ. OCR hiện dùng `en-US`; tìm kiếm tiếng Việt có thể bỏ sót từ khóa, nhưng phần đề vẫn được hiển thị bằng ảnh.

## Cài đặt và kiểm tra bằng dòng lệnh

Mở Terminal tại thư mục repo:

```powershell
cd pmg201-study
npm.cmd ci
npm.cmd test
npm.cmd start
```

`npm test` kiểm tra quy tắc chấm và lưu trữ bằng dữ liệu mẫu tạo trong thư mục tạm, không cần đề thật. Mã nguồn gồm HTML/CSS/JavaScript, máy chủ Node.js cục bộ, bộ nén ảnh `sharp` và Windows OCR qua PowerShell.

`npm.cmd run doctor` kiểm tra Node.js, thư viện ảnh, quyền ghi và vị trí PowerShell. `npm.cmd run test:browser` chạy trình duyệt Chrome/Edge **đã cài trên máy**, bằng hồ sơ tạm riêng; có thể đặt `STUDY_TEST_BROWSER` trỏ đến một trình duyệt Chromium khác để kiểm tra. Tool không cài hoặc tải trình duyệt khi người dùng mở chương trình.

`npm.cmd run test:startup` kiểm tra khởi động một bản sao tại đường dẫn tiếng Việt, thư viện native, PATH rỗng và tự thay tiến trình cũ trên một cổng kiểm thử riêng.

Các bài kiểm thử đã chạy trên **Chrome và Edge**: điểm ảnh hiển thị thật, ẩn cột đáp án, PNG dự phòng, vùng cắt lỗi/trắng, bỏ viền/mũi tên, tải lại ảnh đã khôi phục, chỉnh vùng và giữ tiến độ, làm lại câu sai, quiz ngẫu nhiên, màn hình nhỏ, nhập PNG/WebP/JPEG xoay EXIF, đường dẫn tiếng Việt, dữ liệu bị thiếu và thư viện chuyển vị trí. **Firefox và các engine khác chưa được chạy kiểm thử trực tiếp cho bản này**; giao diện dùng chuẩn web thay vì API ảnh riêng của Chrome. Phần OCR vẫn yêu cầu máy Windows, không hỗ trợ chạy native trên macOS/Linux.

Trên Windows đã có OCR en-US, chạy `npm.cmd run test:ocr` trong `pmg201-study` để kiểm tra nhập một ảnh mẫu tự tạo khi `PATH` rỗng, gồm khởi chạy PowerShell, OCR và lưu môn.

Muốn xử lý trước một thư mục đề bằng dòng lệnh, chạy từ thư mục repo:

```powershell
node pmg201-study/scripts/prepare-bank.cjs "D:\De_on_tap\Ten_mon"
```

Phần nhập/OCR yêu cầu Windows; đây là ứng dụng chạy trên máy, không phải website tĩnh để đưa lên GitHub Pages.
