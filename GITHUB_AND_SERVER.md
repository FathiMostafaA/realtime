# رفع hr-realtime على GitHub والنشر على السيرفر

## 1. إنشاء المستودع على GitHub (لو مش موجود)

- ادخل: https://github.com/new
- اسم المستودع: **hr-realtime**
- اختيار: Private أو Public
- **لا** تضف README أو .gitignore (المشروع عنده بالفعل)
- اضغط Create repository

## 2. الرفع من جهازك (باستخدام حساب FathiMostafaA)

الخطأ 403 يظهر لأن Git على جهازك يستخدم حساب **fathymalbakatoshy** وليس له صلاحية على مستودع FathiMostafaA/hr-realtime.

**اختر واحدة:**

### أ) الرفع بحساب FathiMostafaA (HTTPS + Token)

1. من GitHub: Settings → Developer settings → Personal access tokens → Generate new token (classic)، صلاحية **repo**.
2. انسخ الـ Token.
3. من الطرفية على جهازك:
   ```bash
   cd /Users/fathymostafa/RiderProjects/hr-realtime
   git remote set-url origin https://FathiMostafaA@github.com/FathiMostafaA/hr-realtime.git
   git push -u origin main
   ```
4. عندما يطلب Password استخدم الـ **Token** (مش كلمة مرور الحساب).

### ب) الرفع بـ SSH (لو مظبوط لمفتاح FathiMostafaA)

```bash
cd /Users/fathymostafa/RiderProjects/hr-realtime
git remote set-url origin git@github.com:FathiMostafaA/hr-realtime.git
git push -u origin main
```

---

## 3. على السيرفر: استنساخ وتشغيل

اتصل بالسيرفر ثم نفّذ (عدّل المسار أو اسم المستخدم لو مختلف):

```bash
# اتصال
ssh -p 2222 root@91.99.87.153
# كلمة المرور: (اللي عندك)

# مكان المشاريع (عدّل لو عندك مسار ثاني)
cd /root   # أو أينما تضرب مشاريعك

# استنساخ (بعد ما الـ push ينجح من جهازك)
git clone https://github.com/FathiMostafaA/hr-realtime.git
cd hr-realtime
```

### Staging (بورت 4001)

```bash
# من داخل مجلد hr-realtime على السيرفر
docker compose -f docker-compose.dev.yml up -d --build
```

تأكد أن Nginx لـ `staging.eventra.site` فيه `location /socket.io/` → `proxy_pass http://127.0.0.1:4001;` (موجود في ملف staging.eventra.site.conf).

### Production (بورت 4000)

```bash
docker compose up -d --build
```

وتأكد أن في سيرفر بلوك `eventra.site` مضاف الـ block من `eventra.site.realtime-snippet.conf` (يرسل إلى `127.0.0.1:4000`).

### تحديث المشروع لاحقاً على السيرفر

```bash
cd /root/hr-realtime   # أو مسارك
git pull
docker compose -f docker-compose.dev.yml up -d --build   # staging
# أو
docker compose up -d --build   # production
```

---

## ملاحظة

- **لا** تخزّن كلمة مرور السيرفر أو الـ Token في ملفات المشروع أو ترفعها على Git.
- الريموت الحالي في المشروع: `https://github.com/FathiMostafaA/hr-realtime.git`
