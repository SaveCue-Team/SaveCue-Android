# Quyết định sản phẩm và kỹ thuật — SaveCue (Assignment 3)

> Cập nhật: 2026-12-06 · Người soạn: Nefen22
>
> File này gom mọi quyết định để cả nhóm đọc một chỗ. Phần 1 chỉ dẫn link tới các quyết định đã có từ A1/A2. Từ phần 2 trở đi là quyết định mới cho A3.
>
> Trạng thái: **Đã chốt** = dùng luôn · **Chờ duyệt** = người được ghi tên xác nhận trên nhóm chat hoặc comment vào PR.

---

## 1. Quyết định sản phẩm đã có từ A1/A2 (không bàn lại)

| Nội dung | Quyết định | Nguồn |
|---|---|---|
| Nền tảng, phạm vi MVP | Android, local-first. **Không làm** trong MVP: tài khoản, đồng bộ nhiều máy, các tính năng AI, OCR (đã loại từ A1) | [MVP Scope](https://github.com/SaveCue-Team/SaveCue/wiki/MVP-Scope) |
| Luồng lưu | Share → hiện thông tin → alias/tag tùy chọn → xác nhận → lưu với trạng thái "Chưa xem"; có nhập URL tay | [Critical User Flows](https://github.com/SaveCue-Team/SaveCue/wiki/Critical-User-Flows) (Flow 1) |
| Nhắc nhở, tìm lại | Flow 2 và Flow 3 | [Critical User Flows](https://github.com/SaveCue-Team/SaveCue/wiki/Critical-User-Flows) |
| Ba trạng thái, acceptance criteria | Chưa xem / Đang xem / Đã xem; US01–US08 | [User Stories](https://github.com/SaveCue-Team/SaveCue/wiki/User-Stories) |
| Alias/tag tùy chọn, nhắc nhở opt-in | Quyết định Revise cho A4, A5 | [Evidence Evaluation](https://github.com/SaveCue-Team/SaveCue/wiki/Evidence-Evaluation) |
| Khả năng và ràng buộc của Android | `ACTION_SEND`, notification, mở bằng Intent | [Mobile Product Rationale](https://github.com/SaveCue-Team/SaveCue/wiki/Mobile-Product-Rationale) |
| Metric cần đo | Lưu thành công, thời gian tìm, retention tuần 2, mở từ nhắc, chuyển trạng thái | [Business Canvas](https://github.com/SaveCue-Team/SaveCue/wiki/Business-Canvas) |
| Đổi trạng thái nhanh trên thẻ | Cải tiến C1 sau usability test (0/3 tự làm được T3) | [Usability Testing](https://github.com/SaveCue-Team/SaveCue/wiki/Usability-Testing-and-Design-Iteration) |
| Giao diện, design system | Theo file Figma | [Figma prototype](https://www.figma.com/proto/1a8jXkhGYoBfuAB9cUsvlf/SaveCue?node-id=58-488&starting-point-node-id=58%3A477) |
| Liên kết bằng chứng → task | TASK-01 đến TASK-08 ứng với issue #1–#10 | [Traceability](https://github.com/SaveCue-Team/SaveCue/wiki/Traceability) |

---

## 2. Thay đổi so với A1/A2 (phải giải thích trong báo cáo mục 2.1)

| # | Thay đổi | Lý do | Trạng thái |
|---|---|---|---|
| C-01 | Thêm web service `POST /metadata` | A3 bắt buộc có ít nhất 1 web service. Lấy tiêu đề và thumbnail phục vụ F02, Android khó tự làm vì nhiều trang chặn hoặc cần phân tích HTML. Không cần tài khoản nên **không mâu thuẫn** với việc A1 loại "backend tài khoản" | Đã chốt |
| C-02 | Hoãn F08 (ảnh/file qua Share) | A1 đã ghi "nếu kỹ thuật khả thi"; ưu tiên hoàn thiện luồng URL trong thời gian còn lại | Đã chốt |
| C-03 | Nhắc nhở chỉ đặt cho từng nội dung, chưa có lịch nhắc chung | Đúng với task T4 của A2; giảm phạm vi để kịp hạn | Đã chốt |
| C-04 | Xóa bookmark có hộp thoại xác nhận | Chưa có trong user story nhưng cần để người dùng dọn dữ liệu | Đã chốt |

---

## 3. Quyết định kỹ thuật cho app Android

| # | Vấn đề | Quyết định | Lý do | Trạng thái |
|---|---|---|---|---|
| T-01 | Framework | **React Native + Expo**, viết bằng **TypeScript** | Nhóm quen JavaScript/Node hơn Kotlin; cùng ngôn ngữ với backend `SaveCueAPI`. Đề không bắt buộc framework | Đã chốt |
| T-02 | Cách chạy app khi phát triển | **Development build** (`expo-dev-client`), **không dùng Expo Go** | Share Intent và Firebase là native module, Expo Go không chạy được. Mỗi người cài một APK dev build, sau đó sửa JS là tự tải lại; chỉ build lại khi thêm thư viện native | Đã chốt |
| T-03 | Điều hướng | Expo Router (định tuyến theo thư mục `app/`) | Có sẵn deep link, dùng cho mở từ thông báo | Đã chốt |
| T-04 | Kiến trúc | Màn hình (`app/`) → hook/store (Zustand) → repository → SQLite / API | Tách UI và dữ liệu; màn hình không gọi SQL hay `fetch` trực tiếp | Đã chốt |
| T-05 | Lưu trữ | `expo-sqlite`, là nguồn dữ liệu chính | Local-first theo A1: lưu được, xem được khi mất mạng | Đã chốt |
| T-06 | Gọi mạng | `fetch` + `AbortController`, timeout 10 giây | Không cần thêm thư viện | Đã chốt |
| T-07 | Nhận Share | Thư viện `expo-share-intent` (config plugin), chỉ nhận text/URL. Lấy URL `http(s)` đầu tiên trong đoạn text được chia sẻ | Nhiều app gửi kèm cả đoạn chữ, không chỉ URL (giả định A6). **Rủi ro lớn nhất**: phải chạy được trên máy thật trong ngày 7–8/12 | Đã chốt |
| T-08 | Nhận diện nguồn | App tự đoán theo domain (youtube.com, youtu.be, tiktok.com, facebook.com, fb.watch…, còn lại là web). Server có thể trả `source` chính xác hơn | Hiển thị được ngay cả khi offline | Đã chốt |
| T-09 | Metadata | Lưu vào SQLite trước với `metadataStatus = PENDING`, rồi gọi `/metadata`. Lỗi hoặc mất mạng thì để `FAILED`; lần mở app sau tự thử lại | Không bao giờ mất dữ liệu vì lỗi mạng | Đã chốt |
| T-10 | Tìm kiếm | Cột `searchText` = tiêu đề + alias + tag, viết thường và **bỏ dấu tiếng Việt** (`normalize('NFD')`, đổi `đ` → `d`); tìm bằng `LIKE` | `LIKE` của SQLite không bỏ qua dấu tiếng Việt; gõ "nau an" phải ra "Nấu ăn" | Đã chốt |
| T-11 | Nhắc nhở | `expo-notifications`, lên lịch thông báo cục bộ theo `remindAt`; dữ liệu thông báo chứa `id`, bấm vào mở `/bookmark/[id]` | Không cần server; thông báo vẫn đến khi app đã tắt | Chờ duyệt: C |
| T-12 | Quyền thông báo | Chỉ xin quyền khi người dùng đặt nhắc lần đầu; tạo notification channel cho Android; bị từ chối thì giải thích và dẫn vào Cài đặt | Android 13 bắt buộc xin `POST_NOTIFICATIONS` lúc chạy; app vẫn dùng được khi không có quyền | Chờ duyệt: C |
| T-13 | Monitoring | `@react-native-firebase` (analytics + crashlytics) | Miễn phí; đủ cho metric hành vi và độ tin cậy | Đã chốt |
| T-14 | Package name | `com.savecue.app` (`android.package` trong `app.json`) | Không đổi sau khi phát hành v0.9 | Đã chốt |
| T-15 | Build APK | `npx expo prebuild` rồi build Gradle trong GitHub Actions; EAS Build là phương án dự phòng | Không phụ thuộc hàng chờ của gói EAS miễn phí | Đã chốt |
| T-16 | Ký APK | Keystore và mật khẩu lưu trong GitHub Secrets, không commit. Thư mục `android/` sinh ra từ prebuild không commit | Đề cấm commit thông tin ký | Đã chốt |
| T-17 | Màn hình | `react-native-safe-area-context` cho mọi màn hình | Expo mới đặt targetSdk cao, Android 15 bắt buộc giao diện tràn viền; xử lý sẵn để không bị lỗi khi test trên máy đời mới | Đã chốt |

### Cấu trúc thư mục

```
SaveCue/
├── app.json                # cấu hình Expo, package, plugin
├── app/                    # màn hình (Expo Router)
│   ├── _layout.tsx         # khởi tạo DB, xử lý share intent, thông báo
│   ├── index.tsx           # danh sách
│   ├── add.tsx             # nhập URL tay / xác nhận khi share
│   └── bookmark/[id].tsx   # chi tiết
├── src/
│   ├── db/                 # mở SQLite, tạo bảng, migration
│   ├── repository/         # bookmarkRepository.ts
│   ├── api/                # metadataApi.ts
│   ├── domain/             # types, urlParser, sourceDetector, normalize
│   ├── store/              # Zustand store cho UI
│   ├── reminder/           # lên lịch, xin quyền thông báo
│   ├── analytics/          # wrapper gọi Firebase
│   ├── components/
│   └── theme/              # màu, font theo Figma
└── __tests__/              # Jest: urlParser, normalize, repository
```

---

## 4. Dữ liệu (Chờ duyệt: D)

### Bảng `bookmark`

| Cột | Kiểu (SQLite) | Ghi chú |
|---|---|---|
| `id` | TEXT | UUID do app sinh |
| `url` | TEXT | URL đã chuẩn hóa |
| `title` | TEXT, null | Từ `/metadata` hoặc `EXTRA_SUBJECT` |
| `alias` | TEXT, null | Tên gợi nhớ, tùy chọn (F03) |
| `thumbnailUrl` | TEXT, null | |
| `source` | TEXT | `youtube` \| `tiktok` \| `facebook` \| `web` |
| `status` | TEXT | `UNREAD` \| `IN_PROGRESS` \| `DONE` |
| `metadataStatus` | TEXT | `PENDING` \| `DONE` \| `FAILED` |
| `remindAt` | INTEGER, null | Epoch millis, null = không nhắc |
| `searchText` | TEXT | Tạo tự động, xem T-10 |
| `createdAt`, `updatedAt` | INTEGER | Epoch millis |

### Bảng `bookmark_tag`

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `bookmarkId` | TEXT | Khóa ngoại tới `bookmark.id`, xóa bookmark thì xóa theo |
| `tag` | TEXT | Viết thường, bỏ khoảng trắng thừa |

Khóa chính: (`bookmarkId`, `tag`).

```mermaid
erDiagram
    bookmark ||--o{ bookmark_tag : has
    bookmark {
        string id PK
        string url
        string title
        string alias
        string thumbnailUrl
        string source
        string status
        string metadataStatus
        long remindAt
        string searchText
        long createdAt
        long updatedAt
    }
    bookmark_tag {
        string bookmarkId PK
        string tag PK
    }
```

---

## 5. Interface repository (bàn giao cho B và C)

```ts
export type Status = 'UNREAD' | 'IN_PROGRESS' | 'DONE';

export interface Bookmark {
  id: string; url: string; title: string | null; alias: string | null;
  thumbnailUrl: string | null; source: 'youtube' | 'tiktok' | 'facebook' | 'web';
  status: Status; metadataStatus: 'PENDING' | 'DONE' | 'FAILED';
  remindAt: number | null; tags: string[]; createdAt: number; updatedAt: number;
}

export interface BookmarkRepository {
  list(query?: string, status?: Status): Promise<Bookmark[]>;
  get(id: string): Promise<Bookmark | null>;
  allTags(): Promise<string[]>;

  add(input: { url: string; title?: string; alias?: string; tags?: string[] }): Promise<Bookmark>;
  update(id: string, input: { alias?: string | null; tags?: string[] }): Promise<void>;
  updateStatus(id: string, status: Status): Promise<void>;
  setReminder(id: string, remindAt: number | null): Promise<void>;   // C
  remove(id: string): Promise<void>;

  refreshPendingMetadata(): Promise<void>;                            // gọi khi mở app
}
```

- `add` ném `InvalidUrlError` khi URL không hợp lệ, để màn hình hiển thị lỗi.
- Màn hình **không gọi repository trực tiếp** mà dùng store Zustand (`useBookmarks()`); store gọi repository rồi tải lại danh sách sau mỗi lần ghi.
- Có `fakeBookmarkRepository` với dữ liệu mẫu để B dựng màn hình trước khi SQLite xong.
- Route: `/` (danh sách), `/add`, `/bookmark/[id]`. Thông báo nhắc mở `/bookmark/[id]`.

---

## 6. API contract (Chờ duyệt: D)

`POST /metadata`

Request:
```json
{ "url": "https://www.youtube.com/watch?v=abc" }
```

| Mã | Body | Khi nào |
|---|---|---|
| 200 | `{ "url", "title", "thumbnailUrl", "source" }` (title/thumbnailUrl có thể null) | Lấy được trang |
| 400 | `{ "message" }` | URL không hợp lệ |
| 422 | `{ "message" }` | Tải được nhưng không đọc được metadata, hoặc trang chặn |
| 429 | `{ "message" }` | Vượt rate limit |
| 504 | `{ "message" }` | Trang nguồn quá thời gian chờ |

App coi mọi mã khác 200 là `metadataStatus = FAILED` và vẫn giữ bookmark.

---

## 7. Analytics event (Chờ duyệt: C)

Mỗi event phục vụ một metric trong Business Canvas. **Không gửi URL đầy đủ**, chỉ gửi `source`.

| Event | Tham số | Metric |
|---|---|---|
| `share_received` | `source` | Lưu thành công |
| `save_success` | `source`, `entry` (`share` \| `manual`), `has_alias`, `tag_count` | Lưu thành công |
| `save_failed` | `entry`, `reason` (`invalid_url` \| `no_url` \| `error`) | Lưu thành công, độ tin cậy |
| `metadata_failed` | `source`, `code` | Độ tin cậy API |
| `search` | `has_query`, `has_filter`, `result_count` | Thời gian tìm |
| `search_result_opened` | `time_to_open_ms` | Thời gian tìm |
| `status_changed` | `from`, `to`, `entry` (`card` \| `detail`) | Chuyển trạng thái (kiểm chứng C1) |
| `content_opened` | `source`, `opened_in` (`app` \| `browser` \| `failed`) | Mở lại nội dung |
| `reminder_set` | — | Mở từ nhắc |
| `reminder_opened` | — | Mở từ nhắc |
| `notification_permission` | `granted` | Đặc thù mobile |

Retention tuần 2 lấy từ báo cáo Retention có sẵn của Firebase, không cần event riêng. Crash và lỗi lấy từ Crashlytics.

---

## 8. Quy ước làm việc

- Branch: `feature/<số-issue>-<mô-tả-ngắn>`, `fix/...`.
- Mọi thay đổi đi qua PR, cần 1 người review. Mô tả PR có `Closes #<số>`, cách kiểm thử, mức AI (L0–L3).
- Không commit thư mục `android/` (sinh từ prebuild), keystore, `.env`.
- Quyết định mới: thêm một dòng vào file này trong cùng PR.