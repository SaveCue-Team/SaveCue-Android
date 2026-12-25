# Đề xuất ngoài `decisions.md` — SaveCue (Assignment 3)

> File này ghi những gì code đang làm mà `decisions.md` **chưa có**, hoặc làm **khác** với `decisions.md`.
> `decisions.md` vẫn là nguồn chính. Khi một đề xuất được chốt thì chuyển nó sang `decisions.md` và xóa ở đây.
>
> Trạng thái: **Đã chốt** = dùng luôn · **Chờ duyệt** = người được ghi tên xác nhận trên nhóm chat hoặc comment vào PR.

---

## 1. Đề xuất bổ sung (chưa có trong `decisions.md`)

| # | Nội dung | Quyết định đề xuất | Lý do | Trạng thái |
|---|---|---|---|---|
| P-01 | `subscribe()` trong repository | Thêm `subscribe(listener: () => void): () => void` vào interface ở mục 5. Repository gọi listener khi metadata về hoặc lỗi trong nền | Metadata cập nhật sau khi lưu (T-09); store cần biết để tải lại danh sách | Chờ duyệt: B, C |
| P-02 | Chuẩn hóa URL | Bỏ fragment, `/` cuối đường dẫn, `utm_*`, `fbclid`, `gclid`, `igshid`, `ttclid`, `mibextid`; trên YouTube bỏ thêm `si`, `feature`, `pp`; TikTok bỏ toàn bộ query. Host viết thường, bỏ port mặc định và userinfo. Chỉ nhận `http(s)`, tối đa 2048 ký tự, không nhận IPv6 | Cùng một nội dung chia sẻ nhiều lần ra cùng một URL; bỏ tham số theo dõi | Chờ duyệt: cả nhóm |
| P-03 | URL trùng | Cho phép lưu trùng URL trong MVP | Đơn giản; người dùng có thể lưu lại với alias/tag khác | Chờ duyệt: cả nhóm |
| P-04 | Thứ tự danh sách | Mới nhất trước (`createdAt DESC`, rồi `id DESC`) | Nội dung vừa lưu hiện ngay đầu | Chờ duyệt: B |
| P-05 | Tiêu đề | Tiêu đề có sẵn (từ `EXTRA_SUBJECT`) được giữ, metadata không ghi đè. Thumbnail và `source` từ server thì ghi đè giá trị app tự đoán | Tiêu đề do app nguồn gửi thường đúng hơn | Chờ duyệt: cả nhóm |
| P-06 | Tìm kiếm nhiều từ | Mọi từ trong ô tìm phải khớp (AND); `%` và `_` được hiểu là ký tự thường | Bổ sung cho T-10 | Chờ duyệt: B |
| P-07 | Lỗi của repository | `update`, `updateStatus`, `setReminder` ném `BookmarkNotFoundError` khi không có id; `remove` id không tồn tại thì bỏ qua; `setReminder` ném `RangeError` khi `remindAt` không hợp lệ | Màn hình và C xử lý lỗi thống nhất | Chờ duyệt: B, C |
| P-08 | Ý nghĩa của `update` | `alias`/`tags` là `undefined` thì giữ nguyên; `alias` là `null` hoặc chuỗi rỗng thì xóa alias; `tags` thay toàn bộ | Bổ sung cho mục 5 | Chờ duyệt: B |
| P-09 | Thử lại metadata | `refreshPendingMetadata` thử lại cả `PENDING` và `FAILED`, tối đa 3 request song song, mỗi bookmark chỉ một request một lúc | Không dồn request khi mở app; bổ sung cho T-09 | Chờ duyệt: D |
| P-10 | Tag | Lưu viết thường, gom khoảng trắng, **giữ dấu** để hiển thị; chỉ `searchText` mới bỏ dấu | Bổ sung cho mục 4 | Chờ duyệt: B |
| P-11 | Sinh `id` | `randomUUID()` của `expo-crypto` (thư viện native, cần build lại dev build) | Thư viện Expo chính thức; Hermes không có sẵn `crypto.randomUUID` | Chờ duyệt: cả nhóm |
| P-12 | Kiểm thử | Jest với preset `jest-expo`; test repository chạy trên `node:sqlite` của Node (helper ở `__tests__/helpers/`) | Test được tầng dữ liệu mà không cần máy Android | Đã chốt (người làm data layer) |
| P-13 | Địa chỉ API metadata | Lấy từ biến môi trường `EXPO_PUBLIC_METADATA_URL`. Chưa đặt thì dùng **bản mock**: trả tiêu đề có tiền tố `[mock]`, URL chứa `mock-fail` thì lỗi 422 để thử trạng thái `FAILED` | Làm được luồng lưu trước khi D xong `/metadata`. **Lưu ý:** tiêu đề `[mock]` được lưu với `metadataStatus = DONE` nên không được lấy lại; khi chuyển sang API thật, xóa dữ liệu app trên máy dev | Chờ duyệt: D |
| P-14 | Kiểm tra phản hồi `/metadata` | Mã khác 200, timeout, lỗi mạng, hoặc body không phải JSON đều là `FAILED`. `title`/`thumbnailUrl` rỗng hoặc sai kiểu thành `null`; `source` lạ thì dùng giá trị app tự đoán (T-08) | Bổ sung cho mục 6 | Chờ duyệt: D |
| P-15 | Nội dung Share | URL lấy từ `text`; nếu không có thì tìm trong `subject`. `subject` (`EXTRA_SUBJECT`) bỏ hết URL, gom khoảng trắng, tối đa 300 ký tự; còn chữ thì dùng làm gợi ý tiêu đề | Bổ sung cho T-07 | Chờ duyệt: cả nhóm |
| P-16 | Store `useBookmarks()` | Ngoài các hàm ở mục 5, store có thêm `tags` (mọi tag đang dùng), `error` (lỗi khi tải danh sách), `ready`, và `init()`. `init()` gọi một lần trong `_layout.tsx`: mở DB, tải danh sách, đăng ký `subscribe()`, gọi `refreshPendingMetadata()`; không bao giờ ném lỗi mà đặt `error`. Lỗi khi ghi (vd. `InvalidUrlError`) ném cho màn hình | Màn hình của B có một chỗ duy nhất để khởi tạo và hiển thị lỗi | Chờ duyệt: B |
| P-17 | Nhận Share → màn `/add` | `useShareHandler()` gọi một lần trong `app/_layout.tsx` (layout phải render navigator). Có URL thì mở `/add` với tham số `url` và `subject` (nếu có); **không tự lưu**, người dùng xác nhận ở `/add` (Flow 1). Không có URL thì không chuyển màn. Tham số `onShare(result)` để C gửi `share_received` / `save_failed`. Chỉ bật `text/*` trên Android, tắt share extension iOS (`disableIOS`) | Bổ sung cho T-07; B cần biết tham số của `/add`, C cần chỗ gắn analytics | Chờ duyệt: B, C |
| P-18 | Mở lại nội dung | `openContent(bookmark)` trong `src/linking/openContent.ts` (thư mục mới). Thứ tự: (1) YouTube/Facebook có cài app thì mở bằng deep link của app (`vnd.youtube:<id>`, `fb://facewebmodal/f?href=…`) → `opened_in = app`; (2) URL https qua Android (trình duyệt mặc định, hoặc app qua App Links) → `browser`; (3) tab trình duyệt trong app (`expo-web-browser`) → `browser`; (4) không được → `failed`. Không bao giờ ném lỗi; chỉ mở URL `http(s)`. Cần khai báo `<queries>` cho `vnd.youtube`, `fb` bằng config plugin `plugins/withOpenContentQueries.js` (Android 11+). Hạn chế: TikTok không có deep link ổn định nên luôn tính là `browser`, kể cả khi Android mở app TikTok | "Mở bằng Intent" (mục 1); trả về đúng giá trị `opened_in` của event `content_opened` (mục 7) | Chờ duyệt: B, C |
| P-19 | Ảnh / tệp từ thiết bị | Thêm `source = 'device'` và `file` (`uri`, `name`, `mimeType`, `kind`, `size`) vào `Bookmark`; `add({ file })`. File được **sao chép** vào bộ nhớ riêng của app (`src/files/`), xóa bookmark thì xóa bản sao. Bookmark dạng file có `url = ''`, `metadataStatus = DONE`. **Khác C-02** (hoãn F08): đây là chọn file trong app, chưa nhận file qua Share | URI của trình chọn file mất quyền truy cập sau khi khởi động lại app | Chờ duyệt: cả nhóm |
| P-20 | Thumbnail tùy chọn | `add` / `update` nhận `thumbnailUrl` (URL http(s), hoặc ảnh trong máy thì được sao chép). Thumbnail đã có thì metadata **không ghi đè** (thay cho phần thumbnail của P-05) | Giữ lựa chọn của người dùng | Chờ duyệt: cả nhóm |
| P-21 | Bảng `tag` | Bảng `tag(name)` lưu mọi thẻ, kể cả thẻ chưa gắn bookmark nào; thêm `createTag`, `renameTag` (trùng tên thì gộp), `removeTag`; `allTags()` trả về mọi thẻ. Schema v2 (migration 2) dựng lại bảng `bookmark`, giữ nguyên dữ liệu | Màn Quản lý thẻ cần thẻ tồn tại độc lập | Chờ duyệt: B |
| P-23 | Nội dung thông báo nhắc | Tiêu đề = alias, nếu không có thì tiêu đề, tên file, tên miền ("Nội dung đã lưu" nếu không có gì), tối đa 80 ký tự. Nội dung = `Đến giờ xem lại · <nguồn> · #tag · #tag` (tối đa 2 tag). Kênh Android tên "Nhắc xem lại". Nội dung lấy lúc đặt nhắc: đổi alias sau đó thì thông báo đã hẹn vẫn hiện tên cũ (`buildReminderContent`, PR #11) | Thông báo chung "SaveCue Reminder" không cho biết nhắc xem gì; bổ sung cho T-11 | Chờ duyệt: C |
| P-24 | Thông báo đúng giờ | Khai báo `USE_EXACT_ALARM` (Android 13+, cấp khi cài) và `SCHEDULE_EXACT_ALARM` (Android 12) trong `app.json`; không dùng `delivery: 'alarmClock'` (hiện icon báo thức trên thanh trạng thái). Google Play giới hạn `USE_EXACT_ALARM`; nhóm phát hành APK nên không bị ràng buộc (PR #11) | Không có quyền này thì `expo-notifications` dùng `setAndAllowWhileIdle`, test thực tế trễ khoảng 1 phút | Chờ duyệt: C |
| P-25 | Dung lượng APK | `expo-build-properties`: `buildArchs` = arm64-v8a, armeabi-v7a, x86_64 (bỏ x86) và `useLegacyPackaging: true` (nén thư viện native). Không bật R8 (PR #8) | APK giảm từ 116 MB xuống 41,8 MB; x86 chỉ dùng cho máy ảo 32-bit cũ. R8 chỉ bớt thêm khoảng 3 MB nhưng có thể gây crash khi chạy | Chờ duyệt: cả nhóm |
| P-26 | `google-services.json` | Không commit (đã có trong `.gitignore`). EAS lấy file từ biến môi trường kiểu file `GOOGLE_SERVICES_JSON` (secret, cả 3 môi trường) qua `app.config.js`; build trên máy thì đặt file ở thư mục gốc | File cấu hình Firebase không nên nằm trong repo công khai; thiếu file thì prebuild và EAS Build đều lỗi | Chờ duyệt: C |
| P-27 | Nguồn dữ liệu bản phát hành | Profile `preview` và `production` trong `eas.json` đặt `EXPO_PUBLIC_METADATA_URL=https://savecue-metadata.onrender.com` và `EXPO_PUBLIC_DATA_SOURCE=api-only` | `api-first` sẽ hiện dữ liệu demo khi có lỗi; bản cho người dùng thật không được lẫn dữ liệu demo | Chờ duyệt: B, D |
| P-28 | Lưu trạng thái đã đọc của thông báo và cờ màn giới thiệu | Dùng `expo-sqlite/kv-store` (`src/data/notificationReadStore.ts`, `NotificationOnboarding.tsx`), không thêm bảng vào schema. Là ngoại lệ của quy tắc "chỉ `database.ts` import `expo-sqlite`" | Đây là trạng thái giao diện, không phải dữ liệu bookmark; tránh migration sát hạn. Thông báo vẫn được tạo từ `remindAt` như cũ | Chờ duyệt: A, C |
| P-29 | Xin quyền thông báo ở lần mở đầu | Màn giới thiệu một lần với nút "Bật thông báo" / "Để sau"; hộp hỏi quyền hệ thống chỉ mở khi bấm "Bật thông báo". Khi đặt nhắc vẫn hỏi như cũ nếu chưa có quyền | Góp ý user test (backlog A8). Không bật hộp hỏi ngay vì Android ngừng hỏi sau 2 lần từ chối | Chờ duyệt: B, C |
| P-30 | Thao tác khi danh sách đang tải lại | `LibraryStore.write()` đợi lần tải nền đang chạy xong rồi mới ghi, thay vì báo "Đang xử lý dữ liệu" | Xóa bookmark ngay sau khi metadata về bị từ chối và không báo gì (backlog A3) | Chờ duyệt: B |
| P-31 | Tên tạm lấy từ đường dẫn | Không lưu tên tạm làm tiêu đề (`isPlaceholderTitle`): lưu `title = null`; giao diện hiển thị tên tạm đó. Tên tạm có dạng "Bookmark <nguồn> <n>", n là thứ tự của bookmark trong các bookmark cùng nguồn theo thời gian lưu, tính lúc hiển thị (`toUiBookmarks`), ví dụ "Bookmark Facebook 3". Xóa một bookmark cũ hơn cùng nguồn thì số có thể dồn lại. Màn Thêm để trống tiêu đề khi không lấy được (backlog N2). Metadata về sau sẽ điền tiêu đề thật (`COALESCE(title, …)` giữ nguyên) | Tên tạm bị lưu như tiêu đề thật nên tiêu đề lấy được từ server bị bỏ qua, ví dụ bài Facebook hiện "1Bwxg9HByr" (backlog A9) | Chờ duyệt: A, B |
| P-32 | Xóa thẻ đang dùng | `removeTag` gỡ thẻ khỏi mọi bookmark; bookmark không còn thẻ nào khác thì được gắn thẻ `unknown` (chữ ký hàm không đổi, bổ sung cho P-21). Xóa chính thẻ `unknown` thì chỉ gỡ ra. Thẻ chưa dùng thì không tạo `unknown`. Hộp xác nhận ghi số bookmark bị ảnh hưởng | Bookmark không mất dấu khi thẻ bị xóa | Chờ duyệt: B |
| P-33 | Tự lấy metadata khi mở `/add` từ Share | Form gọi `/metadata` ngay khi mở từ Share với URL hợp lệ; nút Lưu vẫn bật. Lưu khi đang tải thì hủy request của form, lưu `title = null` và để repository tự lấy trong nền (T-09). Metadata không ghi đè tiêu đề/nguồn/ảnh người dùng đã sửa, cũng không ghi đè tiêu đề từ `EXTRA_SUBJECT` (P-05). Liên kết được phép lưu khi chưa có tiêu đề | Bớt một lần bấm; lưu không phụ thuộc mạng | Chờ duyệt: B |
| P-34 | Sửa alias/thẻ khi đã đặt nhắc | `update` gọi lại `setBookmarkReminder` với giờ nhắc cũ khi alias hoặc thẻ thay đổi và lịch nhắc còn ở tương lai, để thông báo hiện tên mới. Lỗi khi lên lịch lại không làm hỏng thao tác sửa đã lưu | Thông báo hệ thống vẫn hiện tên cũ sau khi đặt alias (test máy 25/12, backlog N1) | Chờ duyệt: C |
| P-22 | `EXTRA_SUBJECT` | `expo-share-intent` chỉ đọc `EXTRA_TITLE`; plugin `plugins/withShareSubject.js` chép `EXTRA_SUBJECT` sang khi không có title (cần build lại dev build) | Không mất tiêu đề do app nguồn gửi (P-15) | Chờ duyệt: cả nhóm |

---

## 2. Khác với `decisions.md`, tạm giữ nguyên

Những điểm này không ảnh hưởng tới phần việc hiện tại nên giữ như đang có; `decisions.md` vẫn là quyết định chính.

| Điểm | `decisions.md` | Code hiện tại | Ghi chú |
|---|---|---|---|
| Thư mục màn hình | `app/` ở gốc (T-03, cấu trúc thư mục) | `src/app/` (mẫu của `create-expo-app`) | Expo Router hỗ trợ cả hai. Phần của B |
| Mở bookmark từ thông báo (T-11) | Bấm thông báo mở `/bookmark/[id]` | Không có route `/bookmark/[id]`. `registerNotificationResponseHandler` (gọi trong `_layout.tsx`) đưa `bookmarkId` vào `useReminderNavigation`; HomeScreen chờ dữ liệu tải xong rồi mở chi tiết bookmark đó, ghi `reminder_opened` | UI hiện là một màn hình chính với các lớp chi tiết/sửa, không có route riêng. Phần của B, C |
| Build APK (T-15) | `expo prebuild` + Gradle trong GitHub Actions, EAS dự phòng | **EAS Build** (`eas.json`, profile `preview` ra APK). GitHub Actions chỉ chạy lint, typecheck, test (`.github/workflows/ci.yml`) | EAS không cần cài Android SDK trong CI và tự quản lý keystore; gói miễn phí đủ cho số lần build của đồ án |
| Ký APK (T-16) | Keystore trong GitHub Secrets | Keystore do **EAS tạo và lưu** (credentials của project `@nefen22/SaveCue`), không có trong repo hay GitHub | Vẫn đúng yêu cầu "không commit thông tin ký". `android/` vẫn không commit |

---

## Reminder UI improvements after testing (2026-12-23)

These details supplement T-11/T-12 and are pending team review.

| ID | Classification | Priority | Implemented behavior |
|---|---|---|---|
| REM-UI-01 | Bug / Android compatibility | Medium | Request PUBLIC lock screen visibility for the reminder channel. |
| REM-UI-02 | UX improvement | High | Populate a new editor with the local date and time; preserve existing reminder values. |
| REM-UI-03 | UX improvement | High | Default to Date.now() + 60,000 ms, formatted to HH:mm, including date/month/year rollover. |
| REM-UI-04 | UX improvement | Medium | Request a text keyboard for manual time entry; retain HH:mm validation and the native picker. |

Defaults live only in the editor draft until Save. Closing an untouched default needs no discard confirmation; discarding edits preserves the previous reminder. Both calling screens mount the editor only while it is open, so reopening a new reminder recalculates the default.

Device verification remains pending: check Android and SaveCue lock screen notification settings, notification delivery while locked, actual keyboard layout, create/edit/cancel/reopen, and midnight rollover. Existing Android channels can retain their previous configuration; the app does not delete channels automatically. Uninstalling to test a fresh channel removes local SQLite data. PUBLIC visibility allows reminder content to appear on the lock screen, subject to Android and user settings.

Use REM-UI-01 through REM-UI-04 as Evaluation & Improvement evidence only after recording device retest results. Minute precision means the displayed default can be less than 60 seconds ahead; the existing future-time validation still applies when saving.
