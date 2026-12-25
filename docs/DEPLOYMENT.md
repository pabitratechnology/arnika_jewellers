# Production Deployment Guide

## 1. Build Artifacts
- **Backend**: `cd backend && npm run build` (outputs to `backend/dist/`)
- **Frontend**: `cd frontend && npm run build` (outputs static bundle to `frontend/dist/`)
- **Mobile**: Configure EAS Build (`eas build --platform all`) inside `mobile/`.

## 2. Database Initialization & Backups
- Run `npm run migrate` before starting the production server.
- Schedule `npm run backup` via cron/Task Scheduler to create hot SQLite WAL backups in `backend/backups/`.

## 3. Nginx Reverse Proxy & HTTPS (Let's Encrypt)
```nginx
server {
    listen 443 ssl http2;
    server_name arnika-jewels.example;

    ssl_certificate /etc/letsencrypt/live/arnika-jewels.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/arnika-jewels.example/privkey.pem;

    root /var/www/arnika/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:5000/uploads/;
    }
}
```

## 4. Production Security Checklist
- Set `NODE_ENV=production` and use 64+ character random `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`.
- Configure real `RAZORPAY_WEBHOOK_SECRET` / `CASHFREE_WEBHOOK_SECRET` and SMTP credentials.
- Disable or delete seeded demo accounts in production.
