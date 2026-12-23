# Báo cáo kiểm thử Monitoring – SaveCue Android

**Ngày kiểm thử:** 23/12/2026  
**Phiên bản:** 1.0.0 (1)  
**Phạm vi:** Kiểm thử chức năng và xác minh tích hợp Monitoring trên APK Preview (baseline).

## 1. Mục tiêu và phạm vi

Xác minh Firebase Analytics tiếp nhận các sự kiện nghiệp vụ từ SaveCue, kiểm tra tham số sự kiện, theo dõi lỗi và xác minh khả năng báo cáo lỗi của Firebase Crashlytics. Kết quả được dùng làm cơ sở đánh giá và cải tiến sản phẩm theo mục 4.3–4.5 của Assignment 3.

SaveCue theo dõi các thao tác chia sẻ, lưu, tìm kiếm, mở nội dung, thay đổi trạng thái và nhắc nhở. Các chỉ số lỗi giúp đánh giá độ tin cậy. Đây là kiểm thử có kiểm soát, chưa phải đánh giá hành vi của người dùng ngoài nhóm.

## 2. Môi trường kiểm thử (MON-A)

| Thuộc tính | Giá trị |
|---|---|
| Ứng dụng | SaveCue Android |
| Package | `com.savecue.app` |
| Phiên bản | 1.0.0 (1) |
| Expo SDK | 58.0.0 |
| Build profile / environment | preview / preview |
| Phân phối | Android Internal Distribution – APK |
| Git commit hiển thị trên EAS | `459cd55` |
| Fingerprint | `6e3e95c` |
| Kết quả build | Succeeded |
| Thời gian build | 16 phút 37 giây |
| Firebase project | `savecue-ec421` |
| Thiết bị / phiên bản Android | Chưa ghi nhận cụ thể |
| Phương pháp | Kiểm thử thủ công trên điện thoại và Firebase DebugView |

Minh chứng: [E01a – EAS Build Details](evidence/E01a-build-environment.webp).

### Chuẩn bị và tái hiện

Kết nối điện thoại qua ADB, kiểm tra thiết bị và bật chế độ debug Analytics:

```powershell
adb devices
adb shell getprop ro.product.model
adb shell getprop ro.build.version.release
adb shell setprop debug.firebase.analytics.app com.savecue.app
adb shell getprop debug.firebase.analytics.app
```

Đóng và mở lại ứng dụng. Trong Google Analytics, vào Admin → Data display → DebugView. Thực hiện từng thao tác, đối chiếu thời điểm, tên event, tham số và số lần ghi nhận. Chụp ảnh ngay sau mỗi nhóm kiểm thử.

## 3. Quy trình và kết quả tổng hợp

| Giai đoạn | Nội dung | Thời gian dự kiến | Kết quả |
|---|---|---:|---|
| MON-A | Chuẩn bị môi trường | 5 phút | PASS |
| MON-B | Bookmark Analytics | 15 phút | PASS |
| MON-C | Search & Status Analytics | 10 phút | PASS |
| MON-D | Reminder Analytics | 15 phút | PASS |
| MON-E | Error Monitoring | 10 phút | FAIL |
| MON-F | Crashlytics | 15 phút | Pending |
| MON-G | Tổng hợp bằng chứng và báo cáo | 20 phút | Đang hoàn thiện |

Thời gian trên là kế hoạch, không phải thời gian thực đo. Kết quả được tổng hợp theo giai đoạn do người kiểm thử xác nhận: 4 PASS, 1 FAIL, 1 Pending và 1 đang hoàn thiện. Không suy diễn tỷ lệ PASS của 14 test case từ kết quả theo giai đoạn.

### 3.1. MON-B – Bookmark Analytics

| Thao tác | Kỳ vọng | Kết quả quan sát |
|---|---|---|
| Chia sẻ video YouTube vào SaveCue | `share_received`, nguồn YouTube | Event xuất hiện |
| Lưu bookmark | `save_success`, nguồn, entry, has_alias, tag_count | Event xuất hiện; ảnh xác nhận `source = youtube` |
| Mở nội dung gốc | `content_opened`, source, opened_in | Event xuất hiện |

**Kết luận:** PASS ở cấp giai đoạn. Ảnh không chứng minh đầy đủ giá trị của mọi tham số hoặc số lần ghi nhận theo từng thao tác.

Minh chứng: [E02 – Bookmark events và tham số](evidence/E02-bookmark-events.webp), [E01b – Tổng quan DebugView](evidence/E01b-realtime-overview.webp).

### 3.2. MON-C – Search & Status Analytics

| Thao tác | Kỳ vọng | Kết quả quan sát |
|---|---|---|
| Tìm bookmark theo từ khóa | `bookmark_search`, has_query, has_filter, result_count | Event xuất hiện; `result_count = 1` |
| Nhấn kết quả tìm kiếm | `search_result_opened`, time_to_open_ms không âm | Event xuất hiện; chưa có ảnh giá trị thời gian |
| Đổi trạng thái bookmark | `status_changed`, from, to, entry | Event xuất hiện |

**Kết luận:** PASS ở cấp giai đoạn; chưa đủ bằng chứng để xác nhận toàn bộ giá trị tham số.

Minh chứng: [E03 – Search & Status](evidence/E03-search-status-events.webp), [E04b – Timeline có search_result_opened](evidence/E04b-reminder-events.webp).

### 3.3. MON-D – Reminder Analytics

| Thao tác | Kỳ vọng | Kết quả quan sát |
|---|---|---|
| Đặt lịch nhắc | `reminder_set` sau khi lưu thành công | Event xuất hiện |
| Chỉnh lịch nhắc | Thêm `reminder_set` sau khi cập nhật thành công | Giai đoạn được báo cáo PASS; chưa có ảnh tách riêng thao tác chỉnh lịch |
| Thoát về Home Android, đợi thông báo | Thông báo xuất hiện ngoài ứng dụng | Ảnh điện thoại xác nhận thông báo SaveCue |
| Nhấn thông báo | Mở bookmark tương ứng và ghi `reminder_opened` | Event xuất hiện; ảnh không thể hiện màn hình đích |
| Yêu cầu quyền thông báo | `notification_permission` với granted phù hợp | Chưa có bằng chứng riêng |

**Kết luận:** PASS ở cấp giai đoạn theo kết quả người kiểm thử. Không suy rộng sang mọi trạng thái quyền, Lock Screen hoặc thiết bị Android khác. Hai ảnh thông báo và timeline là minh chứng bổ trợ, không khẳng định chúng thuộc cùng một lần nhắc.

Minh chứng: [E04a – Thông báo Android](evidence/E04a-android-notification.webp), [E04b – Reminder events](evidence/E04b-reminder-events.webp).

### 3.4. MON-E – Error Monitoring

| Tình huống | Kỳ vọng | Kết quả thực tế |
|---|---|---|
| Nhập URL sai định dạng và nhấn lưu | UI từ chối; ghi `save_failed` với reason = invalid_url | UI báo lỗi hợp lệ nhưng người kiểm thử không quan sát thấy event |
| Lưu URL đúng định dạng nhưng không truy cập được | Bookmark vẫn lưu theo local-first; ghi `metadata_failed` nếu fetcher thực sự thất bại | Bookmark được lưu; chưa xác nhận phản hồi backend hoặc event metadata_failed |
| Share văn bản không có URL | `save_failed`, entry = share, reason = no_url | Chưa có kết quả riêng |

**Kết luận:** FAIL ở cấp giai đoạn vì phát hiện khoảng trống tracking lỗi validation. Việc lưu URL đúng định dạng nhưng không truy cập được không tự thân là lỗi chức năng; cần phân biệt lưu bookmark và lấy metadata.

Minh chứng: [E07a – UI báo URL không hợp lệ](evidence/E07a-error-monitoring.webp), [E07b – DebugView trong phiên kiểm thử lỗi](evidence/E07b-fail-events.webp). Ảnh timeline có vùng danh sách cuộn nên không tự chứng minh event hoàn toàn vắng mặt; kết luận dựa thêm trên quan sát của người kiểm thử.

### 3.5. MON-F – Crashlytics

**Kết quả: Pending.** SDK và lớp báo cáo lỗi đã được triển khai theo thông tin dự án, nhưng chưa có bằng chứng Firebase nhận lỗi runtime trên bản kiểm thử này.

Kế hoạch bổ sung: kiểm tra Issues trong Crashlytics; nếu chưa có lỗi phù hợp, dùng development build tương thích hoặc bản kiểm thử riêng để gọi `reportError('reminder', 'operation_failed')` và xác minh non-fatal. Có thể kiểm thử fatal crash có kiểm soát trên bản riêng, mở lại ứng dụng và chờ báo cáo. Không đưa nút gây lỗi vào APK phát hành; không tính lỗi nhân tạo là lỗi người dùng thực tế. Chưa có ảnh Crashlytics, không đánh dấu PASS.

### 3.6. MON-G – Tổng hợp bằng chứng

Đã thu thập tám ảnh. Báo cáo này tổng hợp baseline; còn cần bổ sung Realtime Overview thông thường, kết quả Crashlytics và đánh giá người dùng. Sau khi kiểm thử DebugView, tắt debug bằng:

```powershell
adb shell setprop debug.firebase.analytics.app .none.
```

Khởi động lại ứng dụng, thực hiện các thao tác nghiệp vụ và kiểm tra Reports → Realtime overview. Event debug không được dùng thay cho dữ liệu Analytics tổng hợp thông thường.

## 4. Kết quả Monitoring và ý nghĩa chỉ số

Ảnh [E07b](evidence/E07b-fail-events.webp) hiển thị 32 event trong cửa sổ 30 phút. Các giá trị đọc được trực tiếp:

| Event | Số lần | Ý nghĩa |
|---|---:|---|
| user_engagement | 13 | Event tự động về tương tác |
| share_received | 4 | Số lần nhận nội dung chia sẻ |
| status_changed | 4 | Số lần thay đổi trạng thái |
| reminder_set | 2 | Số lần đặt/cập nhật nhắc nhở |
| save_success | 2 | Số lần lưu thành công |
| bookmark_search | 1 | Số lần tìm kiếm được ghi nhận |
| reminder_opened | 1 | Số lần mở reminder được ghi nhận |
| search_result_opened | 1 | Số lần mở kết quả tìm kiếm |
| Chưa xác định | 4 | Ngoài vùng hiển thị |
| **Tổng** | **32** | |

Có 15 lượt thuộc 7 loại custom event nhìn thấy trong ảnh này. Event `content_opened` được xác nhận ở ảnh E01b và E02. Không cộng số liệu giữa các ảnh vì cửa sổ 30 phút có thể trùng nhau.

Kết quả cho thấy đường truyền Analytics hoạt động với các luồng nghiệp vụ chính. `result_count` giúp nhận diện tìm kiếm không có kết quả; `time_to_open_ms` có thể hỗ trợ đánh giá hiệu quả tìm kiếm khi đã xác minh tham số. `metadata_failed` và Crashlytics hướng đến độ tin cậy kỹ thuật nhưng chưa được xác minh đầy đủ trong phiên này. Số event không tương đương số người dùng, và không thể suy ra tỷ lệ lưu thành công hoặc tỷ lệ giao thông báo chỉ từ các số đếm trên.

## 5. Vấn đề phát hiện và đề xuất cải tiến

| ID | Phát hiện | Ảnh hưởng | Hướng xử lý | Trạng thái |
|---|---|---|---|---|
| MON-BUG-01 | Invalid URL không xuất hiện trong tracking | Có thể đánh giá thiếu số lần lưu thất bại | Kiểm tra nhánh UI validation, gọi tracking một lần khi submit thất bại; tránh trùng event | Open |
| MON-VERIFY-01 | Chưa xác nhận metadata_failed | Thiếu bằng chứng về độ tin cậy lấy metadata | Tái hiện lỗi fetcher có kiểm soát, kiểm tra phản hồi và DebugView | Pending |
| MON-VERIFY-02 | Chưa xác minh Crashlytics runtime | Chưa chứng minh thu nhận báo cáo lỗi | Kiểm thử trên bản riêng trong đợt build tiếp theo | Pending |

Nguyên nhân nghi ngờ của MON-BUG-01 là UI validation kết thúc trước khi gọi hàm lưu có tracking. Chưa xác nhận bằng source code đầy đủ. Sau khi sửa, kiểm thử lại cùng đầu vào, xác nhận UI vẫn từ chối, `save_failed` có `reason = invalid_url`, entry đúng nguồn và không trùng lặp. Lưu ảnh trước/sau và commit sửa lỗi. Chưa có bằng chứng cải tiến đã thực hiện.

## 6. Đối chiếu Assignment 3 và giới hạn

| Yêu cầu | Kết quả hiện tại |
|---|---|
| 4.3 – Tích hợp ít nhất một công cụ monitoring | Có bằng chứng Analytics hoạt động |
| 4.3 – Dữ liệu tương tác có ý nghĩa | Có dữ liệu kiểm thử các luồng chính |
| 4.3 – Dữ liệu độ tin cậy kỹ thuật | Chưa xác minh đầy đủ error monitoring và Crashlytics |
| 4.3 – Giải thích chỉ số và giới hạn | Đã trình bày kết quả ban đầu |
| 4.2 – Ít nhất năm người dùng ngoài nhóm trực tiếp sử dụng | Chưa có dữ liệu trong báo cáo này |
| 4.4 – Đánh giá, cải tiến và xác minh khi khả thi | Đã phát hiện vấn đề; chưa xác minh bản sửa |
| 4.5 – Bằng chứng và quyền riêng tư | Có ảnh kỹ thuật; cần rà soát thông tin cá nhân trước khi công khai |

Dữ liệu là functional testing, không đại diện cho người dùng mục tiêu. Cần thu thập feedback và monitoring thông thường từ ít nhất năm người dùng ngoài nhóm, phân tích kết hợp với quan sát, ghi issue và xác minh cải tiến. Chưa đủ cơ sở kết luận về độ ổn định dài hạn, tỷ lệ lỗi, retention hay hiệu quả nhắc nhở.

## 7. Danh mục minh chứng

| ID | Liên kết | Nội dung |
|---|---|---|
| E01a | [Xem ảnh](evidence/E01a-build-environment.webp) | Build thành công |
| E01b | [Xem ảnh](evidence/E01b-realtime-overview.webp) | Tổng quan DebugView, không phải Realtime Overview thông thường |
| E02 | [Xem ảnh](evidence/E02-bookmark-events.webp) | Bookmark events, source = youtube |
| E03 | [Xem ảnh](evidence/E03-search-status-events.webp) | Search, result_count = 1, status |
| E04a | [Xem ảnh](evidence/E04a-android-notification.webp) | Thông báo trên Home Android |
| E04b | [Xem ảnh](evidence/E04b-reminder-events.webp) | Reminder và mở kết quả tìm kiếm |
| E07a | [Xem ảnh](evidence/E07a-error-monitoring.webp) | UI validation |
| E07b | [Xem ảnh](evidence/E07b-fail-events.webp) | Timeline phiên kiểm thử lỗi |

Giữ nguyên tên ảnh gốc để không làm hỏng liên kết. Đặt file Markdown cùng cấp thư mục `evidence/`. Ảnh gốc có thể chứa tên tài khoản, tab trình duyệt hoặc thông tin trên điện thoại; cần che/cắt thông tin không cần thiết trước khi push lên repository công khai.

## 8. Kết luận

Baseline SaveCue 1.0.0 đã vượt qua các giai đoạn MON-A đến MON-D theo xác nhận của người kiểm thử. MON-E phát hiện thiếu sót tracking lỗi; MON-F chưa xác minh runtime. Bộ bằng chứng hiện tại đủ để lập báo cáo kiểm thử tích hợp ban đầu, nhưng chưa hoàn tất toàn bộ yêu cầu đánh giá Monitoring và Improvement của Assignment 3.
