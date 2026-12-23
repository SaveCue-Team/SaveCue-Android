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
| P-22 | `EXTRA_SUBJECT` | `expo-share-intent` chỉ đọc `EXTRA_TITLE`; plugin `plugins/withShareSubject.js` chép `EXTRA_SUBJECT` sang khi không có title (cần build lại dev build) | Không mất tiêu đề do app nguồn gửi (P-15) | Chờ duyệt: cả nhóm |

---

## 2. Khác với `decisions.md`, tạm giữ nguyên

Những điểm này không ảnh hưởng tới phần việc hiện tại nên giữ như đang có; `decisions.md` vẫn là quyết định chính.

| Điểm | `decisions.md` | Code hiện tại | Ghi chú |
|---|---|---|---|
| Thư mục màn hình | `app/` ở gốc (T-03, cấu trúc thư mục) | `src/app/` (mẫu của `create-expo-app`) | Expo Router hỗ trợ cả hai. Phần của B |
| Thư mục theme | `src/theme/` | `src/constants/theme.ts` (mẫu) | Phần của B |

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
