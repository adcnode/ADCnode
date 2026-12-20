# ADCnode — Deployment & Supabase Auth Setup Guide

This website uses pure static HTML/CSS/JS with zero build step, so it deploys cleanly on **GitHub**, **Vercel**, and **Netlify**, backed by **Supabase Authentication**.

---

## 1. Set Up Supabase Authentication (5 minutes)

1. Go to [supabase.com](https://supabase.com) and create a new project (free tier works great).
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - Creates `public.profiles` (linked to `auth.users` with strict Row Level Security)
   - Auto-inserts a profile row on every Sign Up via trigger
   - Creates an optional `public.orders` table (ready for future UPI/Razorpay order tracking)
3. Go to **Project Settings → API** and copy:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **Anon / Publishable Key** (safe for frontend — **NEVER** paste the `service_role` key!)
4. Paste both values into `data/config.js`:
   ```js
   supabase: {
     url: "https://xxxxxxxxxxxx.supabase.co",
     anonKey: "eyJhbGciOi..."
   }
   ```
5. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to `https://adcnode.com` (or your Vercel/Netlify URL while testing)
   - Add **Redirect URLs**:
     - `https://adcnode.com/**`
     - `https://*.vercel.app/**`
     - `https://*.netlify.app/**`
     - `http://localhost:*/**`
6. *(Optional)* Go to **Authentication → Providers → Email**:
   - Turn **Confirm email** OFF if you want instant login right after Sign Up, or leave it ON for email verification (the site handles both cleanly!).

> All registered users appear in **Supabase Dashboard → Authentication → Users** and **Table Editor → profiles**.

---

## 2. Push to GitHub

From the `ADCnode.com` folder:

```bash
git init
git add .
git commit -m "Initial ADCnode storefront with Supabase auth"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/adcnode.git
git push -u origin main
```

---

## 3. Deploy on Vercel

1. Sign in to [vercel.com](https://vercel.com) with GitHub.
2. Click **Add New → Project** and select your `adcnode` repository.
3. Leave Framework Preset as **Other** (no build command needed; `vercel.json` is already included).
4. Click **Deploy**.
5. Under **Settings → Domains**, add `adcnode.com` (and follow the DNS instructions). Every future `git push` auto-deploys live!

---

## 4. Deploy on Netlify

1. Sign in to [netlify.com](https://netlify.com) with GitHub.
2. Click **Add new site → Import an existing project** and select your `adcnode` repository.
3. Build command: *(leave blank)*, Publish directory: `.` (`netlify.toml` is already included).
4. Click **Deploy site**.
5. Under **Domain management**, connect `adcnode.com` (automatic free SSL).

---

## 5. Activate Email Notifications (one-time)

- Open your live website, do one test **Sign Up** or **Login**.
- Check `adcnode@gmail.com` for the one-time **FormSubmit** activation email and click **Activate Form**.
- Every future Login & Sign Up notification will arrive at `adcnode@gmail.com` automatically.

> Note: Remember to also replace the placeholder social links in `data/config.js` (`socialLinks`) with your real Instagram, Facebook, YouTube, Reddit, and GitHub URLs.
