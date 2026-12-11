# BKTraffic frontend

React, Vite và Material UI cho landing page và console quản lý BKTraffic. Giao diện gọi API thật của `bktraffic-service`.

## Chạy local

Khởi động MongoDB và Redis từ checkout backend bằng `docker compose up -d --wait mongodb redis`, rồi chạy bản backend đã cập nhật trên cổng 3000 bằng `npm run start:dev`. Sau đó chạy trong checkout frontend:

```bash
npm ci
npm run dev
```

Mở http://localhost:5173. Vite chuyển tiếp request API đến `http://127.0.0.1:3000`. Đặt `BKTRAFFIC_API_TARGET` trong `.env.local` của frontend nếu backend chạy ở địa chỉ khác.

Để thử Google OAuth, tạo callback `http://localhost:5173/auth/google/callback` trong cấu hình Google và dùng đúng giá trị cho `GOOGLE_REDIRECT_URI` của backend. Dùng `NODE_ENV=development` và `AUTH_SECURE_COOKIES=false` khi thử qua HTTP localhost. Đăng nhập bằng email dùng tài khoản admin hoặc tài khoản người dùng đã được cấp trong backend. Khôi phục mật khẩu cần SMTP.

## Chạy bản build

```bash
npm run build
npm run preview
```

Trong production, phục vụ `dist/` qua HTTPS và giữ cùng origin cho frontend và API. Reverse proxy chuyển `/users`, `/agents`, `/topology`, `/nodes`, `/billing/quota`, `/billing/orders`, `/billing/webhook` đến backend. Với `/auth`, chuyển `POST /auth/login` và các API Google, providers, refresh, logout, password đến backend. Phục vụ SPA cho `GET /auth/login`, `/auth/forgot-password`, `/auth/reset-password` và các trang `/console`. Cấu hình callback Google trên origin này. Nếu bật payOS, dùng `/console/billing` cho trang trở về.

## Cài đặt Agent và FL Server

Hướng dẫn trong Console tạo lệnh Docker CLI và Docker Compose trỏ đến `https://api.bktraffic.online`. Agent dùng `NESTJS_BASE_URL`, còn FL Server dùng `CONTROL_PLANE_URL`. Khi build Console cho môi trường riêng, đặt `VITE_BACKEND_URL` để dùng địa chỉ backend của môi trường đó trong lệnh cài đặt.

## Trang console

- `/console` — tổng quan hạn mức, Agent và node.
- `/console/agents` và `/console/agents/:id` — thiết bị, quyền truy cập, sơ đồ và bảng node.
- `/console/billing` — hạn mức Agent, mua thêm suất qua payOS và lịch sử đơn hàng.
- `/console/settings` — hồ sơ, mật khẩu và xóa tài khoản.
- `/admin` — vào Console và mở Máy chủ FL cho quản trị viên.
- `/console/admin/users` — danh sách tài khoản, hạn mức Agent và thống kê.
- `/console/admin/agents` — danh sách Edge Agent toàn hệ thống, biểu đồ trạng thái và chi tiết node theo agent.
- `/console/admin/fl-servers` và `/console/admin/fl-servers/:id` — danh sách, cấu hình và lịch sử FL Server. Giao diện gọi `/admin/fl-servers` qua proxy cùng origin. Danh sách và Overview làm mới mỗi 12 giây, dùng ngưỡng heartbeat 3 phút để hiển thị trạng thái kết nối.

## Quyền trong console

- Người dùng quản lý hạn mức, tài khoản, các agent của mình, đăng ký tuyến bằng khóa thiết bị, và gỡ node.
- Console admin quản lý tài khoản và duyệt hoặc từ chối yêu cầu đăng ký. Trang agent và node dành cho chủ sở hữu.
- Khóa API chỉ xuất hiện lúc cấp hoặc đổi. JWT nằm trong bộ nhớ của trang và được làm mới bằng cookie HttpOnly của backend.


## Cấu trúc source

`features/` chứa thành phần và dịch vụ theo nghiệp vụ. `pages/` và `layouts/` chứa màn hình và khung điều hướng. `components/`, `hooks/` và `utils/` chứa mã dùng chung. Axios nằm trong `services/http.ts`. Access token nằm trong bộ nhớ của `store/session.ts`.

Thêm hoặc cập nhật bản dịch ở `src/locales/vi.json` và `src/locales/en.json`. Khi thêm ngôn ngữ, đăng ký bộ từ điển và lựa chọn ngôn ngữ trong `src/locales/i18n.ts` và `src/components/PreferencesControls.tsx`. Màu giao diện dùng cấu hình Material UI và biến CSS trong `src/index.css`.
