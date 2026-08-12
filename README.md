# MeTube — Minimal Video Streaming Platform

A fast, lightweight, and modern video streaming platform built with Next.js 14, TypeScript, Tailwind CSS, MongoDB Atlas, Auth.js, and Cloudflare R2.

---

## 🚀 Features

- **Owner-Only Uploads**: Only the designated `ADMIN_EMAIL` has permissions to upload, edit, toggle visibility, and delete videos.
- **Client-Side Auto-Thumbnails**: Zero-server thumbnail extraction directly from video frames using HTML5 Canvas with dark-frame retry heuristics and manual upload fallback.
- **Direct-to-R2 Pre-Signed Uploads**: Video and thumbnail uploads go straight to Cloudflare R2 without passing through the Vercel serverless layer, keeping operations fast and within free tier limits.
- **Optimized Video Playback**: Native HTML5 video player with `preload="metadata"` and dynamic poster thumbnail image to optimize initial page load times and eliminate unnecessary bandwidth usage.
- **Engaging Interactions**: View tracking with debounce protection and timestamped comment threads with deterministic colored avatar initials.
- **Credentials Auth**: Email + Password authentication powered by Auth.js and `bcryptjs` with in-memory login rate limiting.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS, Lucide React icons
- **Database**: MongoDB Atlas via Mongoose
- **Authentication**: Auth.js (NextAuth.js v4) Credentials Provider + bcryptjs
- **Media Storage**: Cloudflare R2 (S3-compatible SDK: `@aws-sdk/client-s3`)

---

## 💻 Local Setup & Development

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd MeTube
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to create `.env.local`:
```bash
cp .env.example .env.local
```

Fill in the required values in `.env.local`:

```env
# MongoDB Atlas Connection String
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority

# Auth.js / NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_32_byte_base64_secret

# Cloudflare R2 Configuration
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET_NAME=my-videos
R2_PUBLIC_URL=https://pub-xxxxxxxx.r2.dev

# Platform Owner Email
ADMIN_EMAIL=your_email@example.com
```

> **Generating `NEXTAUTH_SECRET`:**
> ```bash
> openssl rand -base64 32
> # Or on Windows PowerShell:
> node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
> ```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📦 Production Build

Test your production bundle locally before deploying:
```bash
npm run build
npm run start
```
