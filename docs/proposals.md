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

---

## 2. Khác với `decisions.md`, tạm giữ nguyên

Những điểm này không ảnh hưởng tới phần việc hiện tại nên giữ như đang có; `decisions.md` vẫn là quyết định chính.

| Điểm | `decisions.md` | Code hiện tại | Ghi chú |
|---|---|---|---|
| Thư mục màn hình | `app/` ở gốc (T-03, cấu trúc thư mục) | `src/app/` (mẫu của `create-expo-app`) | Expo Router hỗ trợ cả hai. Phần của B |
| Thư mục theme | `src/theme/` | `src/constants/theme.ts` (mẫu) | Phần của B |

---

## 3. Tạm thời (sẽ bỏ khi xong)

| Điểm | Hiện tại | Khi nào bỏ |
|---|---|---|
| Metadata | `src/repository/index.ts` truyền `fetchMetadata: null`, bookmark mới giữ `PENDING` | Khi `src/api/metadataApi.ts` có bản mock hoặc `/metadata` của D chạy |
