# SaveCue Android --- Monitoring MVP: Hướng dẫn triển khai và bàn giao

**Ngày cập nhật:** 22/12/2026\
**Nhánh làm việc:** `feature/monitoring` (theo kết quả Git đã cung cấp)\
**Phạm vi:** Firebase Analytics, Crashlytics, instrumentation và kiểm thử Monitoring.

> Trạng thái: code nền tảng và kiểm thử tự động đã hoàn thành; native build, xác minh Firebase thực tế và tích hợp các luồng UI/Reminder còn thiếu chưa được xác nhận. Đây không phải biên bản nghiệm thu toàn bộ Assignment 3.

## 1. Kết quả đã thực hiện

-   Khôi phục baseline Expo 58.1.3 và Jest 30.5.2 bằng lockfile của nhóm và `npm ci`.
-   Cài Firebase App, Analytics, Crashlytics phiên bản 27.2.0; cấu hình Android package `com.savecue.app`.
-   Xây dựng event contract có kiểu TypeScript, chuẩn hóa boolean thành 0/1, xử lý lỗi telemetry không làm gián đoạn nghiệp vụ.
-   Xây dựng helper cho 11 event; tích hợp trực tiếp luồng share, metadata HTTP và mở nội dung.
-   Crash reporter tạo lỗi đã giản lược theo context/code, không gửi nguyên văn lỗi chứa dữ liệu người dùng.
-   Viết 14 unit test Monitoring và mock Firebase dùng chung cho Jest.
-   Typecheck, lint và 119/119 test toàn dự án đã pass theo log cung cấp; Expo prebuild config đọc thành công; ADB nhận điện thoại thật.

## 2. Cấu trúc file

``` text
SaveCue-Android/
├── app.json
├── package.json
├── package-lock.json
├── google-services.json              # cấu hình Firebase local
├── src/
│   ├── analytics/
│   │   ├── events.ts
│   │   ├── analyticsService.ts
│   │   ├── crashReporter.ts
│   │   ├── shareAnalytics.ts
│   │   ├── metadataAnalytics.ts
│   │   ├── contentAnalytics.ts
│   │   ├── saveAnalytics.ts
│   │   ├── searchAnalytics.ts
│   │   ├── statusAnalytics.ts
│   │   ├── reminderAnalytics.ts
│   │   └── index.ts
│   ├── app/_layout.tsx               # callback share
│   ├── api/metadataApi.ts             # wrapper HTTP fetcher
│   └── linking/openContent.ts        # wrapper opener
└── __tests__/
    ├── analytics/
    │   ├── analyticsService.test.ts
    │   ├── crashReporter.test.ts
    │   └── shareAnalytics.test.ts
    └── helpers/firebaseMocks.ts
```

Luồng: UI hoặc adapter nghiệp vụ → helper → `trackEvent` / `reportError` → Firebase SDK → Firebase Console. SQLite và nghiệp vụ không phụ thuộc kết quả gửi telemetry. Wrapper metadata chỉ áp dụng HTTP fetcher mặc định, không áp dụng mock fetcher. Wrapper mở nội dung áp dụng export mặc định, không thay đổi factory.

## 3. Event contract và trạng thái tích hợp

  ----------------------------------------------------------------------------------------------------------
  Event                     Parameters                            Trạng thái
  ------------------------- ------------------------------------- ------------------------------------------
  share_received            source                                Hook share đã gắn ở root layout

  save_success              source, entry, has_alias, tag_count   Helper; UI cần gọi sau lưu thành công

  save_failed               entry, reason                         Đã gắn lỗi parse share; UI lưu còn thiếu

  metadata_failed           source, code                          Wrapper HTTP đã gắn

  bookmark_search           has_query, has_filter, result_count   Helper; UI cần gắn

  search_result_opened      time_to_open_ms                       Helper; UI cần gắn

  status_changed            from, to, entry                       Helper; UI cần gắn

  content_opened            source, opened_in                     Wrapper opener đã gắn

  reminder_set              Không                                 Helper; Reminder cần gắn

  reminder_opened           Không                                 Helper; Reminder cần gắn

  notification_permission   granted                               Helper; Reminder cần gắn
  ----------------------------------------------------------------------------------------------------------

`source`: youtube, tiktok, facebook, web. `entry` lưu: share/manual; trạng thái: card/detail. Status: UNREAD, IN_PROGRESS, DONE. `opened_in`: app/browser/failed. `reason`: invalid_url/no_url/error. Metadata code: HTTP status, timeout, network, unknown.

**Quyết định cần nhóm duyệt:** đổi `search` thành `bookmark_search` vì SDK 27.2.0 yêu cầu `search_term` cho predefined event `search`. Không gửi từ khóa thật hoặc giả. Ghi vào `docs/proposals.md`, cập nhật `docs/decisions.md` sau khi thống nhất.

## 4. Dependencies và môi trường

  Thành phần                           Phiên bản đã dùng
  ------------------------------------ -------------------
  Node.js                              22.23.5
  npm                                  10.9.9
  JDK Temurin                          17.0.21.1
  Expo                                 58.1.3
  Jest                                 30.5.2
  jest-expo                            58.0.16
  @react-native-firebase/app           27.2.0
  @react-native-firebase/analytics     27.2.0
  @react-native-firebase/crashlytics   27.2.0
  ADB                                  37.0.3

Cài Android Studio, Android SDK Platform/Build Tools theo yêu cầu Gradle, Platform Tools, Command-line Tools; NDK/CMake nếu build yêu cầu. Thiết lập `JAVA_HOME`, `ANDROID_HOME`, PATH chứa `%JAVA_HOME%\bin` và `%ANDROID_HOME%\platform-tools`. Không cần cài Gradle toàn cục. Không dùng Expo Go.

## 5. Triển khai trên máy thành viên (Windows CMD)

### 5.1. Lấy code

Sau khi nhánh được push và có quyền truy cập:

``` cmd
git clone https://github.com/SaveCue-Team/SaveCue-Android.git
cd SaveCue-Android
git fetch origin
git switch --track origin/feature/monitoring
npm ci
```

Nếu đã clone, dùng `git fetch origin` và chuyển sang nhánh tương ứng; nếu đã merge, dùng nhánh tích hợp của nhóm. Không chạy lại lệnh clone trên thư mục hiện có. `npm ci` là cách ưu tiên khi package.json và lockfile đã được bàn giao đồng bộ.

Chỉ khi tích hợp vào baseline chưa có Firebase, cài:

``` cmd
npm install --save-exact @react-native-firebase/app@27.2.0 @react-native-firebase/analytics@27.2.0 @react-native-firebase/crashlytics@27.2.0
```

Không dùng `--force`, `npm audit fix --force` hoặc tự ý hạ Expo. Kiểm tra diff package.json và lockfile.

### 5.2. Firebase Console

1.  Dùng Firebase project chung của nhóm, bật Google Analytics, đăng ký Android app `com.savecue.app`.
2.  Tải `google-services.json` đúng project, đặt tại root repository; provision file qua cơ chế cấu hình/CI của nhóm, không đưa service-account key vào repo.
3.  Trong `app.json`, bổ sung vào object `expo.android` hiện có: `"googleServicesFile": "./google-services.json"`; giữ `"package": "com.savecue.app"`.
4.  Trong `expo.plugins` hiện có, bảo đảm có `@react-native-firebase/app`, `@react-native-firebase/analytics`, `@react-native-firebase/crashlytics`. Không xóa plugin cũ.

``` cmd
node -p "require('./app.json').expo.android.googleServicesFile"
node -p "require('./google-services.json').client.map(c => c.client_info.android_client_info.package_name)"
npx expo config --type prebuild
npx expo-doctor
```

Kỳ vọng đường dẫn `./google-services.json`, package `com.savecue.app`. Expo Doctor gần nhất 19/20: 5 package lệch minor/patch; giữ baseline cho đến khi nhóm duyệt nâng cấp.

### 5.3. Build và chạy Android

Bật Developer Options và USB Debugging, dùng cáp dữ liệu, chấp nhận RSA prompt.

``` cmd
java -version
adb devices -l
npx expo run:android
```

Thiết bị phải có trạng thái `device`. Expo tạo native project nếu chưa có, Gradle build và cài development APK. Nếu đã có native project cũ, cần bảo đảm config mới được áp dụng; chỉ chạy `npx expo prebuild --clean --platform android` khi đã xác nhận thư mục native là generated và không chứa thay đổi cần giữ. Sau khi build thành công, sửa JS/TS thường chỉ cần:

``` cmd
npx expo start --dev-client
```

Native dependency/config thay đổi cần rebuild. Không commit thư mục `android/` generated theo quy ước nhóm. Development build không phải release APK. Release dùng pipeline Gradle/GitHub Actions của nhóm, cấu hình signing và Firebase file qua CI, backend metadata hoạt động, kiểm thử trên Android 13/API 33 theo yêu cầu bài tập.

## 6. Hướng dẫn tích hợp cho Android UI và Reminder

Import helper từ `src/analytics/index.ts` (điều chỉnh relative path hoặc alias theo file gọi). Các ví dụ dưới đây là mẫu tích hợp, không phải code UI đã được triển khai.

``` ts
// Sau khi add trả về Bookmark đã lưu thành công:
trackSaveSuccess(bookmark, 'manual'); // hoặc 'share'
// Trong catch của thao tác lưu:
trackSaveFailure(error, 'manual');
// Sau khi kết quả tìm kiếm mới nhất đã được trả về:
trackSearch(query, hasFilter, results.length);
// Khi người dùng mở kết quả tìm kiếm:
trackSearchResultOpened(searchStartedAt);
// Sau khi updateStatus thành công:
trackStatusChanged(oldStatus, newStatus, 'card'); // hoặc 'detail'
// Sau khi schedule và persist reminder thành công:
trackReminderSet();
// Khi người dùng thực sự tap notification:
trackReminderOpened();
// Sau khi nhận kết quả xin quyền:
trackNotificationPermission(granted);
```

Không log trùng share parse failure ở UI; không log lại `content_opened` nếu dùng export opener đã wrap. Không log search khi reload store tự động; tránh kết quả stale, xác định rõ mốc bắt đầu search. Deduplicate notification tap cold/warm. Route `/add` cần tồn tại để share flow hoàn chỉnh. Reminder scheduling và quyền notification chưa được xác nhận hiện thực.

## 7. Kiểm thử tự động

``` cmd
npm run typecheck
npm test -- --runInBand __tests__/analytics
npm test -- --runInBand
npm run lint
```

Jest dùng preset `jest-expo`, `setupFilesAfterEnv` trỏ `<rootDir>/__tests__/helpers/firebaseMocks.ts`; giữ ignore `/node_modules/` và `/__tests__/helpers/`. Mock Analytics (`getAnalytics`, `logEvent`) và Crashlytics (`getCrashlytics`, `recordError`) chỉ trong test. Không cần cấu hình Jest tạm riêng.

  --------------------------------------------------------------------------------------------------------------------------------------------
  Suite                   Test case                                                                                    Kết quả
  ----------------------- -------------------------------------------------------------------------------------------- -----------------------
  analyticsService        Gửi event hợp lệ; true→1; false→0; giữ string/number; params rỗng; không propagate lỗi SDK   6/6 PASS

  crashReporter           Lỗi giản lược; default unknown; không propagate lỗi SDK                                      3/3 PASS

  shareAnalytics          YouTube; TikTok; no_url; error; không gửi URL/subject                                        5/5 PASS

  Toàn dự án              13 suites, bao gồm Monitoring và regression Android Core                                     119/119 PASS
  --------------------------------------------------------------------------------------------------------------------------------------------

Log cuối được cung cấp: `Test Suites: 13 passed, 13 total`, `Tests: 119 passed, 119 total`, `Snapshots: 0 total`, `Time: 20.95 s`. Hai warning giả lập SDK lỗi trong Monitoring tests là hành vi dự kiến. Typecheck và lint không báo lỗi ở các lần chạy được cung cấp; nên chạy lại cả ba trên commit cuối. Chưa có coverage report; 119/119 không đồng nghĩa 100% coverage.

## 8. Kiểm thử Firebase trên thiết bị thật --- chưa xác nhận

Sau khi build thành công:

``` cmd
adb shell setprop debug.firebase.analytics.app com.savecue.app
```

Mở lại app, Firebase Console → Analytics → DebugView. Thực hiện luồng thật đã tích hợp. Nếu UI chưa sẵn sàng, có thể thêm nút debug tạm gọi `trackEvent('share_received', { source: 'web' })` và `reportError('metadata', 'operation_failed')`; chỉ dùng development build, xóa nút trước merge. Event giả chỉ chứng minh đường truyền, không chứng minh nghiệp vụ. Crashlytics non-fatal có thể cần đóng/mở lại app và chờ upload; kiểm tra cấu hình collection trong debug build nếu không thấy. Không tạo crash trên bản người dùng.

  --------------------------------------------------------------------------------------------------------------------------------------------------
  ID                Kịch bản                                    Kỳ vọng                                                            Trạng thái
  ----------------- ------------------------------------------- ------------------------------------------------------------------ -----------------
  RT-01             Share URL YouTube hợp lệ                    share_received, source=youtube                                     Chưa chạy

  RT-02             Share text không URL                        save_failed, reason=no_url                                         Chưa chạy

  RT-03             Lưu bookmark thành công                     save_success, không URL/alias thật                                 Chờ UI

  RT-04             HTTP metadata thất bại có kiểm soát         metadata_failed với source/code; 5xx hoặc unknown thêm non-fatal   Chưa chạy

  RT-05             Mở nội dung                                 content_opened với opened_in phù hợp                               Chưa chạy

  RT-06             Tìm kiếm và mở kết quả                      bookmark_search và search_result_opened                            Chờ UI

  RT-07             Đổi trạng thái                              status_changed đúng from/to                                        Chờ UI

  RT-08             Đặt reminder, tap notification, xin quyền   Event tương ứng, không trùng                                       Chờ Reminder

  RT-09             Gửi non-fatal thử nghiệm                    Crashlytics nhận lỗi giản lược                                     Chưa chạy
  --------------------------------------------------------------------------------------------------------------------------------------------------

Lưu bằng chứng gồm phiên bản build, thiết bị/OS, ngày giờ, thao tác, expected/actual, ảnh DebugView/Crashlytics đã che dữ liệu nhạy cảm. Tắt debug sau test:

``` cmd
adb shell setprop debug.firebase.analytics.app .none.
```

## 9. Quá trình xử lý lỗi

  ------------------------------------------------------------------------------------------------------------------------------------------------------
  Vấn đề                                                  Cách xử lý
  ------------------------------------------------------- ----------------------------------------------------------------------------------------------
  Expo 52 và Jest/Metro không nhất quán với baseline 58   Restore package.json/lockfile baseline, xóa node_modules, npm ci; cài Firebase exact version

  Jest config tạm vẫn lỗi runtime                         Quay lại preset gốc sau khôi phục dependencies; bỏ config tạm nếu còn

  TS1005, thiếu import/normalizeParams                    Khôi phục khai báo generic và toàn bộ service

  Jest mock overload, matcher không tồn tại               mockImplementation async; kiểm tra payload trực tiếp

  Firebase CustomEventName loại search                    Đề xuất bookmark_search, giữ nguyên parameters

  NativeRNFBTurboApp không đăng ký trong Jest             Mock Firebase dùng chung qua setupFilesAfterEnv

  googleServicesFile undefined                            Bổ sung app.json

  ADB không thấy điện thoại                               Bật USB Debugging, kiểm tra kết nối dữ liệu, cấp quyền; đã nhận device
  ------------------------------------------------------------------------------------------------------------------------------------------------------

## 10. Đánh giá sau release và giới hạn

-   Save success rate: success/(success+failed), cần instrument đủ các lần lưu và thống nhất cách đếm lỗi share.
-   Content open success: (app+browser)/tổng content_opened; không chứng minh người dùng đã xem nội dung, browser có thể được Android chuyển sang app.
-   Search: result_count, thời gian mở kết quả; chỉ tính trên phiên tìm kiếm được instrument đầy đủ.
-   Metadata: đếm failed attempts theo source/code; retry có thể đếm nhiều lần, chưa có denominator để tính failure rate.
-   Reminder: số set/opened, không gọi tỷ lệ này là delivery open rate nếu chưa có delivery event.
-   Crashlytics: xem crash/non-fatal, crash-free metrics khi có đủ dữ liệu; lỗi giản lược hạn chế khả năng truy nguyên stack gốc.
-   Thu thập dữ liệu từ ít nhất 5 người dùng ngoài nhóm theo Assignment 3, có thông báo/đồng ý phù hợp; phân tích, tạo issue cải tiến, kiểm thử lại và ghi hạn chế. Không coi ảnh dashboard đơn thuần là đánh giá.
-   Không gửi URL, title, alias, tag text, query text, token hoặc raw error. TypeScript không phải runtime allowlist; cần rà soát payload và collection/consent trước release. Đăng ký custom dimensions/metrics cần thiết trong Analytics để lập báo cáo.

## 11. Git và bàn giao

Commit code ban đầu đã được ghi nhận: `e44969b feat(monitoring): implement analytics tracking and initial unit tests`. Các sửa đổi sau đó chưa có log commit xác nhận. Kiểm tra trước khi stage:

``` cmd
git status --short
git diff --stat
git diff -- package.json app.json
git diff --check
```

Stage có chọn lọc source, tests, package.json, package-lock.json, app.json và tài liệu; stage việc xóa Jest config tạm nếu có. Không stage google-services.json, android generated, .env hoặc signing secrets khi chưa thống nhất cơ chế quản lý. Bổ sung `AI_ASSISTANCE.md` theo mức L0--L3 của nhóm, mô tả AI hỗ trợ thiết kế/code/test/debug và phần người thực hiện kiểm chứng; không tự khẳng định mức đã được duyệt. Ghi proposal đổi tên event. Sau khi rà soát staged diff:

``` cmd
git diff --cached --stat
git commit -m "fix(monitoring): finalize Firebase configuration and regression tests"
git push -u origin feature/monitoring
```

Push cần quyền ghi; nếu không có, phối hợp maintainer hoặc fork theo quy định nhóm. PR cần reviewer, issue thực tế (`Closes #...` nếu có), bằng chứng test và các blocker. Nhánh hiện tại chưa theo mẫu feature/`<issue-number>`{=html}-`<short-name>`{=html} của nhóm; thống nhất trước PR.

## 12. Checklist nghiệm thu

-   [x] Monitoring helpers và các adapter đã nêu.
-   [x] Firebase dependencies/config prebuild.
-   [x] Typecheck, lint và 119 test pass theo log.
-   [x] ADB nhận thiết bị.
-   [ ] Native build và chạy app thành công.
-   [ ] DebugView và Crashlytics có bằng chứng thực tế.
-   [ ] UI/Reminder gọi đầy đủ helper và kiểm thử end-to-end.
-   [ ] Duyệt event contract, consent, rà soát audit và dependency warnings.
-   [ ] Commit cuối, PR, release APK và thu thập/phân tích dữ liệu thật.

**Blocker còn lại:** chưa có log native build; Expo Doctor 19/20, lần audit baseline báo 36 vulnerabilities (19 moderate, 17 high), chưa có audit sau tích hợp cuối; chưa xác nhận UI/Reminder, consent hoặc quyền push. Tài liệu tổng hợp từ code và log người thực hiện cung cấp trong cuộc trao đổi, không phải kết quả kiểm tra trực tiếp repository hiện tại. Không đánh dấu các bước chưa có bằng chứng là PASS.
