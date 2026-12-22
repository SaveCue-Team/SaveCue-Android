# SaveCue Android — Reminder MVP: Hướng dẫn triển khai và bàn giao

**Ngày cập nhật:** 22/12/2026  
**Phạm vi:** Local notification, quyền thông báo, nghiệp vụ Reminder, SQLite, điều hướng và monitoring.  
**Git:** Thành viên phụ trách xác nhận đã commit Reminder; chưa có hash, tên branch thực tế hoặc xác nhận push/merge.

> Trạng thái: hoàn thành triển khai và kiểm thử tự động trong phạm vi MVP. 22/22 test suites, 193/193 test toàn dự án PASS; 52 test dành riêng cho Reminder. Chưa nghiệm thu Android native hoặc Firebase runtime.

## 1. Kết quả đã thực hiện

- Tích hợp `expo-notifications@58.1.12` vào Expo Android.
- Tạo notification channel, xin quyền khi đặt nhắc, xử lý từ chối quyền.
- Tạo, sửa, hủy lịch nhắc một lần cho mỗi bookmark; lưu timestamp `remindAt` trong SQLite hiện có.
- Hủy lịch khi xóa bookmark; khôi phục lịch trước đó theo cơ chế best-effort nếu thao tác thất bại.
- Xử lý notification response khi app đang chạy hoặc khởi động từ notification; chuyển yêu cầu mở bookmark đến HomeScreen.
- Tích hợp `reminder_set`, `reminder_opened`, `notification_permission` và báo lỗi kỹ thuật đã giản lược qua Crashlytics.
- Bổ sung 48 unit test và 4 integration test; typecheck và ESLint phạm vi Reminder PASS.

Không triển khai FCM, server scheduler, lịch lặp, snooze, đồng bộ đa thiết bị hoặc thay đổi schema SQLite. Reminder hoạt động theo thiết kế local-first; metadata backend không phải điều kiện để lên lịch.

## 2. Cấu trúc file

```text
SaveCue-Android/
├── app.json
├── package.json
├── package-lock.json
├── src/
│   ├── reminder/
│   │   ├── permissions.ts
│   │   ├── notificationService.ts
│   │   ├── reminderService.ts
│   │   ├── useReminder.ts
│   │   ├── notificationHandler.ts
│   │   ├── navigationStore.ts
│   │   └── index.ts
│   ├── analytics/reminderAnalytics.ts
│   ├── app/_layout.tsx
│   ├── data/apiBindings.ts
│   ├── data/coreBindings.ts
│   ├── screens/HomeScreen.tsx
│   └── store/
│       ├── bookmarksStore.ts
│       └── useBookmarks.ts
└── __tests__/
    ├── helpers/notificationMocks.ts
    └── reminder/
        ├── permissions.test.ts
        ├── notificationService.test.ts
        ├── reminderService.test.ts
        ├── notificationHandler.test.ts
        ├── navigationStore.test.ts
        └── reminderIntegration.test.ts
```

| Module | Trách nhiệm |
|---|---|
| permissions | Channel, kiểm tra và yêu cầu quyền |
| notificationService | Schedule, cancel, liệt kê lịch, foreground handler |
| reminderService | Validation, điều phối persistence/OS, rollback, khóa theo bookmark |
| useReminder | Kết nối service với repository và Zustand core store |
| notificationHandler | Kiểm tra payload, chống xử lý trùng, đăng ký/hủy listener |
| navigationStore | Giữ yêu cầu điều hướng mới nhất |
| coreBindings / apiBindings | Đưa Reminder Service vào luồng create/update của UI |
| useBookmarks / bookmarksStore | Hook beforeRemove để hủy lịch trước khi xóa |
| HomeScreen / _layout | Nhận yêu cầu điều hướng và quản lý lifecycle listener |

## 3. Kiến trúc và contract

```mermaid
flowchart TD
    UI[Add / Edit Bookmark UI] --> LS[LibraryStore]
    LS --> CB[Core Bindings]
    CB --> RS[Reminder Service]
    RS --> NS[Notification Service]
    NS --> OS[Android Notification API]
    RS --> ST[Bookmark Store]
    ST --> DB[(SQLite)]
    RS --> AN[Analytics / Crashlytics]
    OS --> NH[Notification Handler]
    NH --> NAV[Navigation Store]
    NAV --> HOME[HomeScreen / Bookmark Detail]
    HOME --> AN
```

### 3.1. Dữ liệu và định danh

- `Bookmark.remindAt: number | null`: Unix timestamp theo mili giây; null nghĩa là không có lịch nhắc. Timestamp quá hạn có thể được giữ để hiển thị notification trong app.
- Identifier: `savecue-reminder-${bookmarkId}`.
- Channel: `savecue-reminders`, tên `Bookmark Reminders`, importance HIGH.
- Notification payload: `{ type: 'bookmark_reminder', bookmarkId }`.
- Nội dung notification chung: `SaveCue Reminder` / `It is time to revisit your saved content.`; không đưa URL, alias hoặc tiêu đề bookmark vào payload hiển thị.

### 3.2. API nội bộ

```ts
setBookmarkReminder(id: string, remindAt: number): Promise<void>
cancelBookmarkReminder(id: string): Promise<void>
getBookmarkReminder(id: string): Promise<number | null>
```

Service hỗ trợ dependency injection cho persistence, permission, schedule, cancel, clock và callback analytics. Production dùng repository để đọc bookmark, core store để cập nhật SQLite và reload dữ liệu. Không gọi trực tiếp `store.setReminder` từ UI để thay thế service vì sẽ bỏ qua notification OS.

### 3.3. Tạo và sửa lịch

1. Khóa thao tác theo bookmark ID trong instance service.
2. Kiểm tra timestamp hữu hạn, nằm trong tương lai và bookmark tồn tại.
3. Xin quyền nếu cần; kiểm tra lại thời gian sau khi xin quyền.
4. Ghi nhớ timestamp trước đó, hủy notification cũ, schedule notification mới.
5. Cập nhật `remindAt` trong SQLite; phát `reminder_set` sau khi thành công.
6. Nếu cancel/schedule/persistence lỗi: thử hủy lịch mới và khôi phục lịch cũ nếu còn trong tương lai, báo lỗi Crashlytics, trả lỗi cho caller.

Hủy lịch: cancel OS notification rồi lưu null; nếu thất bại, thử khôi phục lịch trước. Xóa bookmark: `beforeRemove` hủy notification trước khi xóa row.

### 3.4. Điều hướng từ notification

```mermaid
sequenceDiagram
    participant OS as Android OS
    participant H as Notification Handler
    participant N as Navigation Store
    participant U as HomeScreen
    OS->>H: Notification response
    H->>H: Validate action, type, bookmarkId; deduplicate
    H->>N: requestOpen(bookmarkId, responseKey)
    N-->>U: pending request
    U->>U: Wait for home route and loaded real data
    U->>N: consume(responseKey)
    U->>U: Open existing bookmark detail or show missing alert
```

Root layout đăng ký listener và đọc last response khi mount; cleanup khi unmount. Response key gồm identifier và notification date. HomeScreen chờ dữ liệu thật, không có thao tác pending hoặc form add/edit đang mở; chỉ phát `reminder_opened` khi bookmark tồn tại và yêu cầu mở được chấp nhận.

## 4. Dependencies và môi trường

| Thành phần | Phiên bản / yêu cầu |
|---|---|
| Expo | 58.1.3 theo baseline đã khôi phục |
| expo-notifications | 58.1.12 đã xác nhận cài đặt |
| React Native Firebase | 27.2.0 theo cấu hình Monitoring |
| Node.js / npm | 22.23.5 / 10.9.9 (môi trường phát triển đã ghi nhận) |
| Java | Temurin JDK 17 |
| Android package | `com.savecue.app` |
| Release target | APK cài được trên Android 13/API 33 theo Assignment 3 |

`app.json` phải giữ plugin hiện có và thêm `expo-notifications` đúng một lần. Giữ cấu hình Firebase và `android.googleServicesFile` theo quy trình nhóm. Không dùng Expo Go cho kiểm thử native module.

## 5. Triển khai trên máy thành viên (Windows CMD)

### 5.1. Lấy code

```cmd
cd /d D:\SaveCue-Android
git status
git fetch origin
git branch -a
```

Checkout branch/commit Reminder thực tế do người phụ trách cung cấp hoặc lấy main sau khi PR được merge. Không giả định branch đã push. Sau khi lấy code:

```cmd
npm ci
npm ls expo-notifications
npx expo config --type prebuild
npm run typecheck
npm test
```

Nếu chưa có `google-services.json`, lấy cấu hình Firebase đúng Android package theo quy trình nhóm. Không commit keystore, signing credentials, service-account key, `.env` chứa bí mật, `node_modules` hoặc thư mục native sinh tự động. Không tự ý chạy `npm audit fix --force` hoặc nâng cấp hàng loạt dependency.

### 5.2. Build native và chạy

```cmd
adb devices -l
npx expo run:android --device
```

Sau lần build native thành công, có thể dùng `npx expo start --dev-client` cho thay đổi JS/TS. Nếu thay đổi plugin/dependency native, cần rebuild. Kiểm tra JDK, SDK và dung lượng ổ đĩa nếu Gradle lỗi. Không coi lệnh build là bằng chứng đã tạo APK release; dùng quy trình Gradle/CI hoặc EAS đã thống nhất để tạo APK phân phối.

## 6. Hướng dẫn tích hợp cho Android UI và Monitoring

### 6.1. UI

Giữ ReminderEditor là form chọn ngày/giờ và cập nhật draft. Khi người dùng lưu bookmark, đi qua `LibraryStore.createBookmark` hoặc `LibraryStore.update(id, { remindAt })`. Hủy lịch qua `LibraryStore.update(id, { remindAt: null })`; xóa qua `removeBookmark(id)`. Không schedule lần thứ hai trong component UI.

`createCoreBindings(store, reminders)` gọi service khi `remindAt` thay đổi; production `apiBindings` inject `reminderService`. Fallback không inject chỉ giữ tương thích test/store cũ và không lên lịch OS.

UI cần hiển thị loading, lỗi quyền, lỗi thời gian và lỗi lưu phù hợp. Khi quyền bị từ chối vĩnh viễn, hướng dẫn mở Android Settings; việc hiển thị hướng dẫn này chưa được xác nhận. Luồng create hiện rollback cả bookmark nếu đặt reminder thất bại, người dùng có thể thử lưu lại không kèm lịch nhắc. Update có thể đã lưu alias/tags/status trước khi reminder lỗi.

### 6.2. Event contract

| Event | Params | Thời điểm / ý nghĩa |
|---|---|---|
| `reminder_set` | Không | Sau khi schedule và persistence thành công; gồm cả lần sửa lịch |
| `reminder_opened` | Không | HomeScreen chấp nhận mở bookmark hợp lệ từ notification response |
| `notification_permission` | `granted` (boolean chuẩn hóa 0/1) | Sau khi gọi yêu cầu quyền; không phải mọi lần kiểm tra quyền |
| Crashlytics nonfatal | context `reminder` hoặc `navigation`, code `operation_failed` | Lỗi kỹ thuật đã giản lược |

Không gửi bookmark ID, URL, title hoặc nội dung cá nhân lên Analytics từ các event này. Không gọi lại event ở UI nếu service đã ghi nhận. `reminder_opened` không chứng minh người dùng đã xem nội dung nguồn; tỷ số opened/set không phải delivery rate hay CTR chuẩn vì có sửa/hủy lịch và không có event delivered.

## 7. Kiểm thử tự động

| Suite | Số test | Kết quả |
|---|---:|---|
| permissions | 6 | PASS |
| notificationService | 10 | PASS |
| reminderService | 15 | PASS |
| notificationHandler | 13 | PASS |
| navigationStore | 4 | PASS |
| reminderIntegration | 4 | PASS |
| **Reminder** | **52** | **PASS** |
| **Toàn dự án** | **193 / 22 suites** | **PASS** |

Phạm vi: quyền cấp/từ chối; channel; validation timestamp; schedule/cancel; rollback khi schedule, persistence hoặc cancel lỗi; thao tác đồng thời; analytics không làm hỏng nghiệp vụ; payload hợp lệ/không hợp lệ; dedup; listener cleanup; cold/warm response mô phỏng; pending request mới nhất.

Integration test dùng SQLite thật trong Node, LibraryStore, Core Bindings và Reminder Service thật, mô phỏng Notification API và quyền. Bốn test xác minh tạo lịch, sửa lịch, hủy/xóa và rollback tạo bookmark khi schedule lỗi. Không import trực tiếp production singleton native; fixture tái tạo wiring production.

```cmd
npm run typecheck
npx eslint src/reminder __tests__/reminder __tests__/helpers/notificationMocks.ts --no-cache
npm test -- --runInBand __tests__/reminder
npm test
```

Bằng chứng log cuối đã cung cấp:

```text
Test Suites: 22 passed, 22 total
Tests:       193 passed, 193 total
Snapshots:   0 total
Time:        5.735 s
Ran all test suites.
```

Typecheck và ESLint phạm vi Reminder không có lỗi trong log. Cảnh báo SQLite experimental và cảnh báo mock lỗi telemetry ở các lần chạy trước không làm test thất bại. Chưa có bằng chứng full-project ESLint sạch hoặc tỷ lệ coverage.

## 8. Kiểm thử Android/Firebase trên thiết bị thật — chưa xác nhận

| ID | Thao tác | Kỳ vọng | Kết quả thực tế |
|---|---|---|---|
| RT-01 | Cài dev build / APK trên Android 13+ | App mở bình thường | Chưa test |
| RT-02 | Đặt lịch sau 1–2 phút, cấp quyền | Lưu thành công, notification xuất hiện | Chưa test |
| RT-03 | Từ chối quyền | Báo lỗi phù hợp, không tạo lịch ngoài ý muốn | Chưa test |
| RT-04 | Sửa lịch trước hạn | Không phát lịch cũ, phát lịch mới | Chưa test |
| RT-05 | Hủy lịch / xóa bookmark | Không phát lịch đã hủy | Chưa test |
| RT-06 | App foreground/background/đóng bình thường | Notification xuất hiện theo khả năng OS | Chưa test |
| RT-07 | Tap notification khi app đang chạy | Mở đúng bookmark | Chưa test |
| RT-08 | Tap notification khi app chưa chạy | Khởi động và mở đúng bookmark | Chưa test |
| RT-09 | Bookmark đã xóa hoặc đang edit/add | Không crash, xử lý thiếu hoặc trì hoãn phù hợp | Chưa test |
| RT-10 | Tắt mạng, đặt lịch local | Không phụ thuộc backend | Chưa test |
| RT-11 | Kiểm tra Firebase DebugView | Event đúng, không trùng và không có dữ liệu riêng tư | Chưa test |
| RT-12 | Lỗi kỹ thuật có kiểm soát | Nonfatal xuất hiện trong Crashlytics | Chưa test |

Bật DebugView trên thiết bị test:

```cmd
adb shell setprop debug.firebase.analytics.app com.savecue.app
```

Mở Firebase Console > Analytics > DebugView, thao tác đặt/sửa lịch và tap notification. Tắt debug sau khi kiểm tra:

```cmd
adb shell setprop debug.firebase.analytics.app .none.
```

Lưu log, ảnh hoặc video có consent phù hợp; ghi phiên bản app, thiết bị, Android version, expected/actual, issue và kết quả retest. Không cố tình crash bản release của người dùng để tạo bằng chứng.

## 9. Quá trình xử lý lỗi và quyết định kỹ thuật

| Vấn đề | Xử lý |
|---|---|
| Expo Notifications chưa có trong baseline | Cài dependency và thêm plugin |
| ESLint không nhận `Notifications.AndroidImportance` | Dùng named import `AndroidImportance` |
| Jest thiếu notificationMocks | Tạo mock dùng chung và đăng ký setupFilesAfterEnv |
| UI mới dùng LibraryStore/Core Bindings | Inject Reminder Service vào bindings, giữ fallback cho test cũ |
| Không có route `/bookmark/[id]` trong UI hiện tại | Dùng Zustand navigation request và HomeScreen selection thay vì tạo route mới |
| Không có module navigation hook dự kiến | Dùng Expo Router `usePathname()` |
| SQLite và OS không cùng transaction | Best-effort compensation, khóa thao tác theo bookmark |

Đối chiếu `decisions.md`: T-11 dự kiến local notification và route `/bookmark/[id]`; implementation giữ local notification nhưng thay cơ chế route như trên. T-12 dự kiến xin quyền lần đầu, channel và hướng dẫn Settings khi từ chối; hai nội dung đầu đã triển khai ở service, hướng dẫn Settings cần kiểm chứng. Hai quyết định trong bản nguồn còn trạng thái chờ duyệt C; cần cập nhật tài liệu nhóm sau review.

## 10. Đánh giá sau release và giới hạn

### 10.1. Giới hạn kỹ thuật

- Không bảo đảm notification đến đúng từng giây; Doze, battery optimization, quyền, force-stop hoặc chính sách OEM có thể ảnh hưởng. Chưa xác minh reboot và exact alarm trên thiết bị.
- SQLite và OS không atomic. Nếu process chết giữa các bước hoặc compensation thất bại, trạng thái có thể lệch; chưa có reconciliation khi khởi động.
- Khóa theo bookmark chỉ trong instance Reminder Service, chưa phối hợp đầy đủ với xóa bookmark đồng thời. Nếu xóa DB thất bại sau khi cancel, lịch có thể bị mất; cancel native lỗi có thể chặn xóa kể cả bookmark không có lịch.
- Navigation pending chỉ giữ yêu cầu mới nhất; dedup trong bộ nhớ, không bền qua restart; last response có thể được clear trước khi UI consume. Nếu app chết giữa hai bước, yêu cầu có thể mất. Khi đang ở `/add` hoặc edit, yêu cầu có thể phải chờ về HomeScreen.
- In-app notification read flags chỉ tồn tại trong phiên chạy; `remindAt` quá hạn được giữ để hiển thị danh sách đến hạn.
- Crashlytics dùng lỗi đã giản lược, giảm nguy cơ lộ dữ liệu nhưng mất stack gốc. Permission API lỗi ngoài khối compensation chưa được bao phủ đầy đủ.
- Unit/integration tests không chứng minh Android OS đã phát notification hoặc Firebase đã nhận event.

### 10.2. Đánh giá người dùng

Sau khi có APK và backend hoạt động, phối hợp QA cho ít nhất 5 người ngoài nhóm dùng app thực tế theo Assignment 3. Giao tác vụ lưu bookmark, đặt lịch, sửa/hủy và mở lại từ notification. Ghi nhận tỷ lệ hoàn thành tác vụ, lỗi, phản hồi về quyền và khả năng tìm lại nội dung. Đối chiếu event counts và nonfatal/crash với quan sát thực tế; không suy diễn tỷ lệ giao notification từ `reminder_opened/reminder_set`. Chưa có dữ liệu người dùng hoặc kết quả Firebase thực tế để kết luận hiệu quả.

### 10.3. Đối chiếu Assignment 3

| Tiêu chí | Bằng chứng hiện có | Việc còn lại |
|---|---|---|
| Documentation (20%) | Kiến trúc, luồng, quyết định, giới hạn, test log | Gộp báo cáo nhóm và ảnh thực tế |
| Implementation (40%) | MVP Reminder, lifecycle wiring, SQLite, 52 test riêng | Native runtime, UI error states, release APK; backend là trách nhiệm chung |
| Release, Evaluation, Improvement (40%) | Event instrumentation và kế hoạch nghiệm thu | APK Android 13, ít nhất 5 người dùng, monitoring thực tế, phân tích và cải tiến có kiểm chứng |

Không quy đổi số test thành điểm số. Benchmark ưu tiên chất lượng, tính hoàn chỉnh và bằng chứng thực tế; Reminder chỉ là một phần của sản phẩm nhóm.

## 11. Git và bàn giao

Thành viên phụ trách xác nhận đã commit. Để bổ sung bằng chứng và chia sẻ cho nhóm:

```cmd
git branch --show-current
git log -1 --oneline
git status --short
git show --stat HEAD
```

Nếu chưa push, dùng `git push -u origin <ten-branch-thuc-te>` sau khi xác nhận branch và quyền. Tạo PR theo quy ước nhóm, kèm issue, reviewer, test log và giới hạn runtime. Nếu Reminder phụ thuộc branch Monitoring chưa merge, thống nhất thứ tự merge hoặc base PR với nhóm. Không giả định commit đồng nghĩa đã push hoặc merge.

Đề xuất lưu tài liệu này tại `docs/reminder-handoff.md`; cập nhật `docs/decisions.md` hoặc `docs/proposals.md` cho sai khác route và trạng thái duyệt. Ghi nhận AI assistance trong `AI_ASSISTANCE.md` và báo cáo theo Section 5: AI hỗ trợ roadmap, sinh code/test, debug và tài liệu; người thực hiện cần kiểm tra, hiểu, xác nhận phạm vi và mức L0–L3 thực tế, không tự gán mức khi chưa đối chiếu. Giữ bằng chứng test và review code.

## 12. Checklist nghiệm thu

- [x] REM-01 Infrastructure: dependency và cấu hình code.
- [x] REM-02 Notification Service.
- [x] REM-03 Business Logic và core wiring.
- [x] REM-04 Notification navigation code.
- [x] REM-05 Reminder monitoring instrumentation.
- [x] REM-06 Automated testing: 52 Reminder, 193 toàn dự án PASS.
- [x] Commit Reminder (theo xác nhận thành viên).
- [ ] Xác nhận hash, branch, push, PR và review.
- [ ] Native build và kiểm thử Android thật, gồm quyền, lifecycle, offline.
- [ ] Firebase DebugView và Crashlytics runtime evidence.
- [ ] Xác minh UI lỗi quyền, hướng dẫn Settings và hành vi lưu khi reminder thất bại.
- [ ] Cập nhật quyết định kỹ thuật và AI_ASSISTANCE.md.
- [ ] APK release Android 13, hướng dẫn cài đặt, backend khả dụng.
- [ ] User testing, phân tích monitoring, cải tiến và retest.
