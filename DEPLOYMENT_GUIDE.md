# Restaurant CRM - Deployment Guide

Complete guide to deploy the Restaurant CRM to production.

## 🚀 Quick Deploy to Vercel (Recommended)

### Step 1: Prepare Your Repository

```bash
# Initialize git repository (if not already done)
git init
git add .
git commit -m "Restaurant CRM - Ready for deployment"

# Push to GitHub
git remote add origin https://github.com/yourname/restaurant-crm.git
git push -u origin main
```

### Step 2: Connect to Vercel

1. Go to https://vercel.com
2. Click "New Project"
3. Import your GitHub repository
4. Select the repository and click "Import"

### Step 3: Set Environment Variables

In Vercel Dashboard → Settings → Environment Variables:

```
DATABASE_URL=postgresql://[user]:[password]@[host]:[port]/[database]
BETTER_AUTH_SECRET=<generate: openssl rand -base64 32>
STRIPE_SECRET_KEY=sk_test_... (optional, for testing)
STRIPE_PUBLISHABLE_KEY=pk_test_... (optional, for testing)
```

### Step 4: Deploy

1. Click "Deploy"
2. Wait for build to complete
3. Your app is now live!

**Visit**: https://your-project.vercel.app

---

## 🏠 Self-Hosted Deployment

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Server (AWS, Digital Ocean, Linode, etc.)
- PM2 or similar for process management

### Step 1: Build for Production

```bash
# Install dependencies
pnpm install

# Build the project
pnpm build

# Test production build locally
pnpm start
```

### Step 2: Deploy to Server

```bash
# Via GitHub Actions (automated)
# Create .github/workflows/deploy.yml

name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: pnpm install
      - run: pnpm build
      - run: |
          rsync -avz --delete dist/ user@server:/app/

# Or manually via SSH
# ssh user@server "cd /app && git pull && pnpm install && pnpm build"
```

### Step 3: Set Up Environment

On your server:

```bash
# Create .env.local
cat > /app/.env.local << EOF
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=$(openssl rand -base64 32)
NODE_ENV=production
EOF
```

### Step 4: Start with PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start the app
pm2 start "pnpm start" --name restaurant-crm

# Configure auto-restart
pm2 startup
pm2 save

# Monitor
pm2 monit
```

### Step 5: Set Up Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Step 6: Enable HTTPS (Let's Encrypt)

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 📊 Database Setup

### Neon PostgreSQL (Recommended)

1. Go to https://neon.tech
2. Create account and new project
3. Copy connection string
4. Set as `DATABASE_URL` in environment

### Self-Hosted PostgreSQL

```bash
# Create database
psql -U postgres
CREATE DATABASE restaurant_crm;

# Connection string
postgresql://user:password@localhost:5432/restaurant_crm
```

---

## 💳 Payment Processing (Stripe)

### Setup Stripe Account

1. Go to https://stripe.com
2. Create account
3. Go to API keys
4. Copy:
   - Secret key → `STRIPE_SECRET_KEY`
   - Publishable key → `STRIPE_PUBLISHABLE_KEY`

### Enable Payment Features

Update settings page:
- Navigate to `/admin/settings`
- Click "Configure" under Stripe
- Enter your Stripe keys
- Enable payment processing

---

## 🔒 Security Checklist

Before deploying to production:

- [ ] Set strong `BETTER_AUTH_SECRET`
- [ ] Use HTTPS only
- [ ] Enable rate limiting
- [ ] Set up CORS properly
- [ ] Configure CSRF protection
- [ ] Review database backups
- [ ] Set up monitoring/logging
- [ ] Enable 2FA for admin accounts
- [ ] Review all environment variables
- [ ] Test authentication flow
- [ ] Verify payment integration
- [ ] Check database permissions

---

## 📈 Monitoring & Maintenance

### Set Up Monitoring

```bash
# Using Vercel Analytics (built-in)
# Dashboard → Analytics

# Using DataDog (recommended for self-hosted)
npm install --save @datadog/browser-rum
```

### Database Backups

### Neon: Automatic backups included

### PostgreSQL: Manual backups

```bash
# Daily backup script
#!/bin/bash
pg_dump restaurant_crm > backup-$(date +%Y%m%d).sql
# Store securely (AWS S3, Google Cloud, etc.)
```

### Performance Monitoring

```bash
# Check database query performance
npm install --save drizzle-kit

# Run database statistics
pnpm drizzle-kit push
```

---

## 🆘 Troubleshooting

### Issue: Database Connection Failed

```bash
# Check connection string
echo $DATABASE_URL

# Test connection
psql "$DATABASE_URL"

# Verify environment variables
env | grep DATABASE
```

### Issue: BETTER_AUTH_SECRET Not Set

```bash
# Generate new secret
openssl rand -base64 32

# Set in environment
export BETTER_AUTH_SECRET="generated_secret_here"
```

### Issue: Build Fails

```bash
# Clear cache and rebuild
rm -rf .next
pnpm clean
pnpm install
pnpm build
```

### Issue: Slow Page Load

```bash
# Check build output
npm run analyze

# Review database indexes
SELECT * FROM pg_indexes;

# Optimize queries
# Check server actions for N+1 problems
```

---

## 🚀 Performance Optimization

### Enable Caching

```typescript
// lib/db/index.ts
export const db = drizzle(pool, {
  schema,
  // Enable query caching
  casing: 'snake_case',
})
```

### Image Optimization

Already configured in Next.js:
- Automatic WebP conversion
- Responsive images
- Lazy loading

### Database Optimization

```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_reservations_restaurant_id ON reservations(restaurant_id);
CREATE INDEX idx_orders_created_at ON orders(created_at);
```

---

## 📋 Post-Deployment Steps

### 1. Verify Deployment

```bash
# Check application health
curl https://your-domain.com/

# Verify database connection
# Go to /admin - should work without auth (demo mode)

# Test authentication
# Go to /sign-up - create test account
```

### 2. Configure Domain

```bash
# Vercel: Add custom domain in Project Settings
# Self-hosted: Update DNS records
# A record: points.to.your.server.ip
```

### 3. Set Up Email (Optional)

```bash
# For reservation confirmations, etc.
# Configure SendGrid or similar
export SENDGRID_API_KEY=...
```

### 4. Enable Analytics

```bash
# Vercel: Automatic
# Self-hosted: Add Plausible, Mixpanel, etc.
```

### 5. Set Up Monitoring

```bash
# Vercel: Built-in monitoring
# Self-hosted: Configure error tracking
npm install @sentry/nextjs
```

---

## 🔄 Continuous Deployment

### GitHub Actions Example

```yaml
name: Deploy to Production
on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: pnpm install
      - run: pnpm build
      - name: Deploy
        run: |
          pnpm run deploy
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

---

## 📞 Support

### Getting Help

- **Vercel Issues**: https://vercel.com/support
- **PostgreSQL Issues**: https://www.postgresql.org/support/
- **Stripe Issues**: https://support.stripe.com
- **Application Issues**: Check README.md

### Useful Links

- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- PostgreSQL Docs: https://www.postgresql.org/docs/
- Stripe Docs: https://stripe.com/docs

---

## ✅ Deployment Checklist

- [ ] Environment variables configured
- [ ] Database setup complete
- [ ] Build tested locally
- [ ] Stripe configured (if using payments)
- [ ] BETTER_AUTH_SECRET set
- [ ] Domain configured
- [ ] HTTPS enabled
- [ ] Monitoring set up
- [ ] Backups configured
- [ ] Team notified
- [ ] Documentation updated
- [ ] Admin accounts created

---

**Congratulations! Your Restaurant CRM is now deployed and ready for use!** 🎉

For additional support, refer to README.md or contact support@restaurantcrm.com
