# hr-realtime

Real-time server for the HR app. It receives events from the .NET backend (hr-system) via HTTP POST and broadcasts them to the frontend (hr-front) over Socket.io.

**بدون دومين/سب دومين إضافي**: الـ realtime يعمل على **نفس دومين الفرونت** عبر المسار `/socket.io` فقط (Staging: `staging.eventra.site/socket.io`، Production: `eventra.site/socket.io`).

## بيئات التشغيل (Dev / Production)

| البيئة      | Compose ملف              | بورت (على السيرفر) | الدومين + المسار                    |
|------------|---------------------------|---------------------|-------------------------------------|
| Dev/Staging | `docker-compose.dev.yml` | 4001                | `https://staging.eventra.site/socket.io` |
| Production | `docker-compose.yml`     | 4000                | `https://eventra.site/socket.io`   |

## Stack

- **Node.js** + **Express** – HTTP server and `/api/events` endpoint
- **Socket.io** – WebSocket server (path: `/socket.io`)
- **CORS** – Allowed for frontend origin
- **dotenv** – Environment configuration
- **jsonwebtoken** – JWT validation for socket auth (same secret as hr-system)
- **Redis** – Optional (for multi-instance scaling); not required for single node

## Rooms

| Room         | Purpose                                      |
|-------------|-----------------------------------------------|
| `feed`      | Posts, comments, likes, mentions              |
| `calendar`  | Leave requests, leave updates, holidays       |
| `chat`      | Reserved for future chat                      |
| `user_<id>` | Per-user notifications (auto-joined)         |

## Events (from .NET → clients)

- **ReceiveNotification** – targetUserIds
- **NewPost**, **NewComment**, **PostLiked** – room `feed`
- **LeaveRequested**, **LeaveUpdated**, **HolidayCreated** – room `calendar`
- **UserOnline**, **UserOffline** – emitted by this server on connect/disconnect

## Setup محلي

```bash
cp .env.example .env
# عدّل JWT_SECRET و SHARED_API_SECRET لتطابق hr-system
npm install
npm start
```

Defaults: `PORT=4000`, `SOCKET_PATH=/socket.io`.

## .NET configuration (hr-system)

In `appsettings.json` (and environment-specific):

```json
"RealTimeServer": {
  "Url": "http://localhost:4000/api/events",
  "Secret": "NodeNetSharedSecret2026"
}
```

For Docker/staging/production, set `Url` to the hr-realtime base URL (e.g. `http://hr-realtime:4000` or `http://127.0.0.1:4001`). The client appends `/api/events` if missing.

## Frontend (hr-front)

ضع `VITE_REALTIME_URL` = **نفس رابط الفرونت** (بدون مسار)، والاتصال يتم تلقائياً على `/socket.io`:

- محلي: `http://localhost:4000`
- Staging: `https://staging.eventra.site`
- Production: `https://eventra.site`

الاتصال يستخدم JWT في `auth.token`؛ السيرفر يتحقق منه ويربط `userId` للغرف.

## Docker (Dev و Production)

```bash
# Production (بورت 4000، شبكة hr_network)
docker compose up -d

# Dev/Staging (بورت 4001، شبكة hr_dev_network)
docker compose -f docker-compose.dev.yml up -d
```

## Nginx على السيرفر (بدون دومين إضافي)

يُستخدم **نفس دومين الفرونت** مع مسار `/socket.io` فقط:

- **Staging**: داخل `server { server_name staging.eventra.site; }` أضف `location /socket.io/` → `proxy_pass http://127.0.0.1:4001;` (موجود مسبقاً في `staging.eventra.site.conf`).
- **Production**: داخل `server { server_name eventra.site; }` أضف الـ block من الملف `eventra.site.realtime-snippet.conf` (يرسل إلى `127.0.0.1:4000`).

مهم: وجود هيدرات WebSocket (`Upgrade`, `Connection "upgrade"`) و `proxy_read_timeout 86400` حتى يعمل wss على نفس الدومين.

## إعداد السيرفر (بدون دومين جديد)

1. **Staging**: تشغيل `docker compose -f docker-compose.dev.yml up -d` من مجلد hr-realtime (بورت 4001). Nginx لـ `staging.eventra.site` مضبوط مسبقاً على `/socket.io` → 4001.
2. **Production**: تشغيل `docker compose up -d` (بورت 4000). إضافة الـ block من `eventra.site.realtime-snippet.conf` داخل سيرفر بلوك `eventra.site` في Nginx.
3. في hr-system: ضبط `RealTimeServer:Url` (Staging: `http://127.0.0.1:4001` أو اسم الـ container، Production: `http://127.0.0.1:4000`).
4. في hr-front: `VITE_REALTIME_URL` = نفس أصل الفرونت (`https://staging.eventra.site` أو `https://eventra.site`).
5. التحقق: نشر منشور، طلب إجازة، والتأكد من الإشعارات وتحديث التقويم فوري.
# hr-realtime
# realtime
