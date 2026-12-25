# AI Assistance — SaveCue-Android

> File khai báo việc dùng AI cho repo ứng dụng Android (đề 5.3). Repo tài liệu và backend có file riêng: [SaveCue/AI_ASSISTANCE.md](https://github.com/SaveCue-Team/SaveCue/blob/main/AI_ASSISTANCE.md).
> Mỗi thành viên tự điền và chịu trách nhiệm phần việc của mình. Mức AI của từng PR cũng ghi trong mô tả PR.

## 1. Mức hỗ trợ AI

| Mức | Ý nghĩa |
|---|---|
| **L0** | Không dùng AI |
| **L1** | AI để tra cứu, giải thích, gợi ý nhỏ; người viết gần như toàn bộ |
| **L2** | AI viết nháp code/tài liệu; người đọc kỹ, chỉnh sửa, chạy test và chịu trách nhiệm |
| **L3** | AI viết phần lớn; người chủ yếu nêu yêu cầu, kiểm tra kết quả và chạy test |

## 2. Công cụ

| Công cụ | Ai dùng | Dùng cho |
|---|---|---|
| Claude Code (Claude Opus) | QA và đánh giá | CI/build, phát hành APK, sửa lỗi sau user test, test, tài liệu |
| Claude Code (Claude Opus) | Android core | Data layer, luồng lưu và nhận Chia sẻ, ghép UI vào core, lưu ảnh/PDF, B1–B5 (xem `AGENTS.md`: hướng dẫn cho AI agent trong phạm vi data layer và luồng lưu) |
| ChatGPT | Nhắc nhở và monitoring | Thiết kế MVP, sinh code TypeScript/Jest, hướng dẫn Firebase, Expo/EAS |
| ______ | Android UI | ______ |

`AGENTS.md` (và `CLAUDE.md` trỏ tới nó) là hướng dẫn cố định cho AI agent khi làm việc trong repo: kiến trúc, ràng buộc (`docs/decisions.md` là nguồn chuẩn, không commit `android/` hay secret), quy trình PR và lệnh kiểm tra bắt buộc.

## 3. Phần việc dùng AI

### QA và đánh giá (namtq9)

| Phần việc | PR | Mức | AI làm gì | Người làm gì |
|---|---|---|---|---|
| CI app, cấu hình EAS Build, phát hành APK | #1, #5, #6 | L3 | Viết `ci.yml`, `eas.json`, `app.config.js`; sửa lint; dọn file mẫu | Đăng nhập EAS, chạy build, tải secret lên, kiểm APK |
| Gộp nhánh monitoring vào `main` | #4 | L3 | Giải quyết conflict, chạy test | Review |
| Giảm dung lượng APK 116 → 41,8 MB | #8 | L3 | Phân tích APK, cấu hình `expo-build-properties` | Cài thử APK, đo lại |
| Bấm thẻ mở nội dung giống màn chi tiết | #9 (`fcae292`) | L3 | Viết bản sửa | Test trên máy |
| Icon ứng dụng từ logo | #10 | L2 | Script sinh các cỡ icon từ SVG | **Thiết kế logo (L0)**, duyệt icon |
| Nội dung thông báo theo bookmark, quyền exact alarm | #11 | L3 | Viết code và test | Nêu yêu cầu, test thông báo trên máy |
| Đồng bộ README và `docs/proposals.md` | #12 | L2 | Viết nháp | Duyệt |
| Sửa lỗi sau user test A1–A8: nút "+" che thẻ, trạng thái đã đọc thông báo, xóa khi đang tải lại, gỡ thông báo khi xóa, event `save_failed`, màn xin quyền thông báo | #14 | L3 | Tìm nguyên nhân trong code, viết bản sửa và test (có test tái hiện lỗi xóa, thất bại khi bỏ bản sửa), ghi P-28…P-30 | Phát hiện lỗi khi QA và từ user test, chọn mục cần sửa trong backlog, duyệt |
| Không lưu tên tạm từ URL làm tiêu đề (A9) | #15 | L3 | Tìm nguyên nhân (`COALESCE` giữ tên tạm), viết bản sửa và test, ghi P-31 | Phát hiện lỗi qua ảnh chụp bài Facebook, duyệt |
| Giải quyết conflict khi merge B1–B5 với A9 | #16 (commit `f69df8b`) | L3 | Gộp logic `buildBookmark`, đánh lại số P-32/P-33, sửa test | Duyệt, cho push |
| Build APK v1.0.1 và kiểm tra tĩnh | — | L2 | Chạy EAS build, kiểm chứng chỉ ký, chuỗi trong bundle, API production | Tạo GitHub Release, test trên máy |

### Android core (danghuyenvu)

| Phần việc | PR | Mức | AI làm gì | Người làm gì |
|---|---|---|---|---|
| Domain (phân tích URL, nhận diện nguồn, chuẩn hóa tiếng Việt), schema và migration SQLite, repository | — (`c52f1b0`, `2a46d55`) | L2 | Viết nháp code và test | Xác định phạm vi data layer, chỉnh sửa, chạy test |
| Nối repository, bản fake, client `/metadata` (kèm mock), store Zustand, nhận Chia sẻ, mở lại nội dung (`openContent`) | — (`aa6121d`, `4cc606e`) | L3 | Rà code so với `docs/decisions.md`, viết phần lớn code và test, ghi P-01…P-18 | Đưa `decisions.md` làm chuẩn, yêu cầu tách phần ngoài quyết định sang `docs/proposals.md`, chọn việc làm tiếp |
| Ghép UI từ repo SaveCue vào app, nối với SQLite (`src/data/coreBindings.ts`), README cách chạy | — (`227387b`) | L3 | Chép UI, viết lớp nối và test, build | Nêu yêu cầu và giới hạn (không ép ghép nếu không được), chạy thử luồng trên thiết bị |
| Lưu ảnh và PDF vào bộ nhớ app, thumbnail tùy chọn, bảng `tag`, sửa mất tiêu đề khi Chia sẻ | — (`e2d88e2`) | L3 | Viết migration v2, code, plugin `withShareSubject`; ghi P-19…P-22 | Chọn mục cần làm và thứ tự, kiểm thử luồng trên thiết bị |
| Xóa thẻ đang dùng có xác nhận, thẻ `unknown` (B2) | #16 (`233bcda`) | L3 | Viết code và đối chiếu SQLite, ghi P-32 | Đưa yêu cầu, sửa lại quy tắc: chỉ gắn `unknown` khi bookmark mất thẻ duy nhất, kiểm thử kết quả trên thiết bị |
| Bộ lọc dạng bảng chọn, thu gọn màn chính (B1, B3) | #16 (`40273d9`) | L3 | Viết code | Đưa yêu cầu, chạy kiểm thử |
| Tự lấy metadata khi mở từ Chia sẻ, ảnh dùng `expo-image` (B4, B5) | #16 (`46dc730`) | L3 | Viết code và ghi P-33, sửa lỗi | Đưa yêu cầu, chọn thử bằng dev build, thử trên máy (mạng chậm, mất mạng), tách commit và mở PR |

Ghi chú: #16 được thử trên máy Android 12 bằng dev build; chưa thử Chia sẻ khi app đã đóng hẳn với bản này. Các commit trước #16 không có dòng `Co-Authored-By` dù có dùng AI.

### Android UI (maianh183)

| Phần việc | PR | Mức | AI làm gì | Người làm gì |
|---|---|---|---|---|
| Màn hình, theme, component | ______ | ______ | ______ | ______ |
| Thẻ bấm được để mở nguồn, bỏ nút thừa ở Cài đặt | #9 (`34ce7e5`, `5ffc598`) | ______ | ______ | ______ |

### Nhắc nhở và monitoring (HacvaVang)

Theo khai báo của người phụ trách trong [SaveCue/AI_ASSISTANCE.md](https://github.com/SaveCue-Team/SaveCue/blob/main/AI_ASSISTANCE.md), phần thuộc repo này:

| Phần việc | PR | Mức | AI làm gì | Người làm gì |
|---|---|---|---|---|
| Xác định phạm vi MVP Reminder và Monitoring | — | L2 | Đề xuất roadmap, event schema, luồng xử lý và giới hạn | Chọn phạm vi theo benchmark, đối chiếu kiến trúc nhóm |
| Firebase Analytics và Crashlytics, `src/analytics/` | #4, #5 | L3 | Sinh phần lớn code service, event types, helper tracking, wrapper metadata và mở nội dung | Tích hợp SDK, cấu hình Firebase, chạy test, xác minh event trên thiết bị |
| Local Reminder, `src/reminder/` | #7, #13 | L3 | Sinh phần lớn code quyền, lập lịch/hủy, xử lý khi bấm thông báo, tích hợp store/UI | Áp dụng code, xử lý tích hợp, chạy test, kiểm tra thông báo trên Android thật |
| Test `__tests__/analytics/`, `__tests__/reminder/` | #4, #7, #13 | L3 | Sinh mock, test case | Chạy Jest, typecheck, lint; sửa theo kết quả |
| Môi trường và phát hành (`app.json`, `package.json`) | — | L1 | Hướng dẫn xử lý dependency, Android SDK, Gradle, EAS | Cấu hình máy, cài thư viện, chạy build, kiểm thử APK |

## 4. Cách nhóm kiểm soát phần AI viết

- Mọi thay đổi vào `main` đi qua PR có 1 người review. CI chạy kiểm tra file cấm, lint, typecheck và Jest trên mỗi PR.
- Code chỉ được coi là xong khi `npx expo lint`, `npx tsc --noEmit` và `npm test` đạt. Bản v1.0.1: 236/236 test.
- Thay đổi khác `docs/decisions.md` phải ghi vào `docs/proposals.md` trong cùng PR (P-01…P-33) để nhóm duyệt, không để AI tự đổi quyết định.
- Tính năng native (share intent, thông báo, quyền) được test trên máy Android thật; AI không tự kiểm được phần này.
- Không đưa keystore, `.env`, `google-services.json`, `android/` vào repo; CI chặn các file này.

## 5. Giới hạn đã gặp khi dùng AI

- AI có thể dùng API cũ của Expo/React Native; nhóm đối chiếu tài liệu Expo SDK 58 và chạy build thật.
- Khi merge song song nhiều nhánh do AI hỗ trợ, các bản sửa có thể đè lên nhau (B1–B5 suýt làm mất bản sửa A9); cần người đọc conflict và chạy lại test.
- Test do AI viết có thể chỉ khẳng định đúng hành vi AI vừa viết; với lỗi quan trọng, nhóm yêu cầu test phải **thất bại khi bỏ bản sửa** (ví dụ test xóa khi đang tải lại ở #14).
- Phần Monitoring: AI bỏ sót bước đăng ký Custom Definitions trên Firebase trước khi thu dữ liệu (xem `monitoring.md` của repo SaveCue).
