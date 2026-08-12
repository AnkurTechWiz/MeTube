# Simple Video Site — Implementation Plan (v5, FREE + simple email/password auth)

> A minimal video watching site. **You are the only uploader.** Visitors sign up with email + password, watch your videos, leave comments, and views count up.
>
> **Every service is free. No Google Cloud Console. No OAuth. Total cost: $0.**

---

## 1. What We're Building

**One sentence:** A video library where you (the owner) upload videos, and signed-in visitors watch and comment.

**User stories — the complete list**
- As a **visitor**, I can browse the video list without signing in.
- As a **visitor**, I can create an account with my email and a password.
- As a **signed-in user**, I can watch any video, and my view counts toward the total.
- As a **signed-in user**, I can leave a comment and read others' comments.
- As the **owner (only you)**, I can upload videos and delete any video or comment.

**Deliberately NOT building:**
- ❌ No Google/OAuth login — plain email + password only
- ❌ No creator studio, multi-uploader, or roles system
- ❌ No likes, watch-later, playlists, subscriptions, watch history
- ❌ No categories, recommendations, search
- ❌ No email verification or password reset emails (see section 4 for why, and how to add later)
- ❌ No adaptive-quality transcoding (costs money — see section 3)

---

## 2. Tech Stack — all free, no external dashboards for auth

| Concern | Choice | Setup needed | Cost |
|---|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | none | $0 |
| Styling | **Tailwind CSS** | none | $0 |
| Database | **MongoDB Atlas** ✅ *(you have this)* | ✅ done | $0 |
| ODM | **Mongoose** | none | $0 |
| **Login** | **Auth.js Credentials provider + bcrypt** | **none — all in code** ⭐ | $0 |
| Video storage | **Cloudflare R2** | bucket + API token | $0 |
| Player | **native HTML `<video>` tag** | none | $0 |
| Hosting | **Vercel** | connect GitHub | $0 |

### Why email + password here

Google OAuth requires creating a Google Cloud project, configuring a consent screen, adding test users, and managing redirect URIs — a lot of dashboard work before a single line of code runs.

**Email + password needs none of that.** Auth.js has a built-in **Credentials provider**. You write a signup form, hash the password with `bcryptjs`, store the user in MongoDB, and log them in. It works on `localhost` instantly with no accounts to create.

**Your only remaining external setup is Cloudflare R2** (for the video files). That's it.

---

## 3. The one video trade-off (and the free fix)

Paid services convert each video into multiple quality levels so playback auto-adjusts to the viewer's internet speed. **We skip that** because it costs money.

**Consequence:** everyone gets the exact file you uploaded. A 4 GB 4K file will buffer badly on mobile data.

**The free fix — compress before uploading**, once per video on your own computer:

Install **HandBrake** (free, handbrake.fr), use the **"Fast 720p30"** preset. A 2 GB file becomes ~150 MB with barely noticeable quality loss.

Command-line alternative (FFmpeg, also free):
```bash
ffmpeg -i input.mp4 -vf scale=-2:720 -c:v libx264 -crf 24 -preset medium -c:a aac -b:a 128k output.mp4
```

**Rule: keep uploads under ~200 MB and 720p.** Smooth playback for everyone, and your 10 GB free storage goes much further.

> Upgrade path: to add real adaptive streaming later, swap R2 for Cloudflare Stream and change only the player component.

---

## 4. Auth design decisions (read this — it matters)

**Password security — non-negotiable rules:**
- Hash with **`bcryptjs`**, minimum 10 salt rounds. **Never** store a plain password.
- Never return `passwordHash` from any API response.
- Minimum 8 characters on signup, validated on the **server** (not just the form).
- Generic error on failed login: *"Invalid email or password"* — never reveal which part was wrong (that would let attackers discover which emails are registered).
- Rate-limit the login route (e.g. 5 attempts per email per 15 minutes) to block brute-force guessing.

**What we're skipping and why:**
- **No email verification.** It needs an email-sending service (another account + config). For a small personal site it's acceptable. If you add it later, use **Resend** (free tier).
- **No password reset.** Same reason — requires sending email. For now, if someone forgets their password, you can reset it manually in MongoDB Atlas.

**Avatars without Google photos:** since there's no Google profile picture, generate an avatar from the user's initials in a colored circle. Derive the color deterministically from their email so it's always the same. Zero cost, no external service, looks clean.

---

## 5. How It Works

```
        ┌─────────────────────────────┐
        │   Next.js App (Vercel)      │
        │   pages + API routes        │
        │   ┌───────────────────────┐ │
        │   │ Auth.js Credentials   │ │  ← login lives INSIDE your app
        │   │ + bcrypt              │ │     (no external service)
        │   └───────────────────────┘ │
        └───┬─────────────┬───────────┘
            │             │
   ┌────────▼──────┐  ┌───▼───────────────┐
   │ MongoDB Atlas │  │ Cloudflare R2     │
   │  users        │  │  stores the .mp4  │
   │  videos       │  │  files (10GB free)│
   │  comments     │  └───────────────────┘
   └───────────────┘
```

**Signup/login flow:**
1. Visitor fills the signup form (name, email, password).
2. `POST /api/auth/signup` → validate → hash password with bcrypt → save user.
3. They log in → Auth.js Credentials provider compares the password against the hash → creates a session cookie.

**Upload flow (owner only):**
1. You compress the video with HandBrake.
2. Open `/admin/upload` (only your email can see it).
3. Pick the file → app requests a **pre-signed upload URL** for R2.
4. Browser uploads **directly to R2** (never through your server — keeps you inside Vercel's limits).
5. App saves `{ title, description, videoUrl, thumbnailUrl }` to MongoDB.

**Watch flow:**
1. Visitor clicks a video → `<video src={videoUrl} controls />`.
2. `viewsCount` increments (debounced).
3. Signed-in visitors can comment.

---

## 6. Data Model (MongoDB — 3 collections)

**`users`**
```js
{
  _id,
  name,            // shown on comments
  email,           // unique, lowercased
  passwordHash,    // ⚠️ bcrypt hash — NEVER return this in an API response
  createdAt
}
```

**`videos`**
```js
{
  _id,
  title,               // required
  description,         // optional
  videoUrl,            // ⭐ full public R2 URL to the .mp4
  videoKey,            // R2 filename, needed to delete the file later
  thumbnailUrl,        // public R2 URL to a .jpg
  thumbnailKey,
  durationSeconds,
  viewsCount,          // starts at 0
  isPublished,         // true/false — lets you hide a video
  createdAt
}
```

**`comments`**
```js
{
  _id,
  videoId,        // ref videos
  userId,         // ref users
  userName,       // stored directly so displaying comments needs no join
  text,           // max 1000 chars
  createdAt
}
```

**Indexes**
- `users`: **unique** index on `{ email: 1 }` ← prevents duplicate signups
- `videos`: `{ isPublished: 1, createdAt: -1 }` — homepage list
- `comments`: `{ videoId: 1, createdAt: -1 }` — comments for a video

> **Thumbnails are auto-generated in the browser — no manual upload.** When you pick a video file, the app loads it into a hidden `<video>` element, seeks to the midpoint, paints that frame onto a `<canvas>`, and exports a JPEG blob that gets uploaded to R2 alongside the video. Free, no FFmpeg, no server. See section 9 Phase 3 for the implementation details.

---

## 7. How "only I can upload" works

No roles system needed. One environment variable:

```
ADMIN_EMAIL=aayushsahu1901@gmail.com
```

One helper:
```ts
// lib/isAdmin.ts
export function isAdmin(session) {
  return session?.user?.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase();
}
```

Used in two places:
1. **UI** — only render the "Upload" link if `isAdmin(session)`
2. **API** — every admin route starts with `if (!isAdmin(session)) return 403;`

⚠️ **The API check is the real security.** Hiding a button proves nothing — anyone can call your API directly.

> Sign up with your `ADMIN_EMAIL` address like any normal user. The env var is what grants you upload rights.

---

## 8. Pages & API Routes

**Pages**
```
/                    Home — grid of published videos (public)
/signup              Create account (name, email, password)
/login               Sign in
/watch/[id]          Player + comments (must sign in to comment)
/admin/upload        Upload form            (YOUR EMAIL ONLY)
/admin/videos        Manage/delete videos   (YOUR EMAIL ONLY)
```

**API routes**
```
POST   /api/auth/signup            create account (hash password)
/api/auth/[...nextauth]            Auth.js login/logout/session

GET    /api/videos                 list published videos
GET    /api/videos/:id             one video's details
POST   /api/videos/:id/view        increment view count

GET    /api/videos/:id/comments    list comments
POST   /api/videos/:id/comments    add comment        (signed in)
DELETE /api/comments/:id           delete own comment (or any, if admin)

POST   /api/admin/upload-url       get pre-signed R2 upload URL   (admin)
POST   /api/admin/videos           save video record              (admin)
PATCH  /api/admin/videos/:id       edit title/desc/isPublished    (admin)
DELETE /api/admin/videos/:id       delete video + R2 files        (admin)
```

---

## 9. Build Phases

### Phase 1 — Scaffold + email/password auth
- Next.js + TypeScript + Tailwind app.
- Connect MongoDB Atlas via Mongoose (`MONGODB_URI`).
- `User` model with unique email index.
- Auth.js with **Credentials provider** + JWT sessions. Install `bcryptjs`.
- `/signup` page + `POST /api/auth/signup` (validate, hash, save).
- `/login` page with generic error messages.
- Header: shows "Log in / Sign up" when logged out; initials avatar + name + "Log out" when logged in.
- **Done when:** you create an account, log out, log back in, and your name shows in the header.

### Phase 2 — Video list + player (fake data first)
- `Video` model. Seed 3 videos pointing at any public sample MP4 URL.
- Home page: responsive grid of cards (thumbnail, title, duration, views).
- `/watch/[id]`: `<video controls>` player + title + description.
- **Done when:** clicking a card plays a video.

### Phase 3 — Owner-only upload to R2
- Add `ADMIN_EMAIL` + `isAdmin()` helper. Enforce on UI **and** every admin API route.
- Use `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` (R2 is S3-compatible).
- `/admin/upload`: title, description, video file picker, progress bar. **No thumbnail picker.**
- Reject files over 500 MB client-side with a "compress it first" message.
- **Auto-generate the thumbnail in the browser** (see below).
- **Done when:** you upload a real MP4 from your computer, it plays on the site, and its thumbnail was created automatically.

**Automatic thumbnail generation (client-side, free):**
1. On file select, create `URL.createObjectURL(file)` and load it into a hidden `<video>` (set `muted` and `preload="metadata"`).
2. Wait for `loadedmetadata` → read `duration`, `videoWidth`, `videoHeight`. Use duration for `durationSeconds` too.
3. Set `video.currentTime = duration / 2` and wait for the `seeked` event.
4. Draw the frame to a `<canvas>` with `ctx.drawImage(video, 0, 0, w, h)`, scaling so width is at most 1280px (keeps the JPEG small).
5. Export with `canvas.toBlob(cb, 'image/jpeg', 0.8)` → upload that blob to R2 as the thumbnail.
6. Always `URL.revokeObjectURL()` when finished.
7. Show a preview of the generated frame in the form so the owner can see it before publishing.

**Robustness requirements:**
- **Dark-frame retry:** if the midpoint frame is almost entirely uniform/black (common with fades), retry at 25%, then 10%, then 75%. Sample the canvas pixels to detect this.
- **Codec fallback:** browsers can only decode what they support (MP4/H.264 is safe; some MOV/MKV/AVI will not render a frame). If extraction fails or produces a blank frame, show a clear message and reveal an **optional** manual thumbnail picker as a fallback — do not block the upload.
- Keep `thumbnailUrl` and `thumbnailKey` in the schema unchanged; only how they get populated changes.

### Phase 4 — Views + comments
- `POST /api/videos/:id/view` increments `viewsCount`; fire once when playback starts, debounced so refreshes don't inflate it.
- Comment box under the player ("Log in to comment" if logged out).
- Comment list with initials avatar, name, text, relative time ("2 hours ago").
- Users delete their own comments; you can delete any.
- **Done when:** two different accounts can comment and views increase correctly.

### Phase 5 — Admin management + polish
- `/admin/videos`: table with edit title/description, toggle publish, delete (must also delete the R2 objects).
- Add login rate limiting.
- Loading skeletons, empty state, 404 page, mobile responsive check.
- **Done when:** you can manage everything without touching the database.

### Phase 6 — Deploy to Vercel (free)
- Push to GitHub → import into Vercel.
- Add all env vars in Vercel's dashboard.
- Set `NEXTAUTH_URL` to your Vercel URL.
- Add your Vercel URL to the R2 CORS `AllowedOrigins`.
- **Done when:** a friend opens the live URL, signs up, watches, and comments.

---

## 10. Environment Variables

`.env.local`:

```bash
# MongoDB Atlas  ✅ already have
MONGODB_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/videosite?retryWrites=true&w=majority

# Auth.js  (no Google keys needed!)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=            # generate: openssl rand -base64 32

# Cloudflare R2 — dash.cloudflare.com > R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=my-videos
R2_PUBLIC_URL=https://pub-xxxxxxxx.r2.dev

# You — the only uploader
ADMIN_EMAIL=aayushsahu1901@gmail.com
```

That's **7 values**, and you already have the first one. No Google credentials.

Generate `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
# Windows fallback:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

🔒 Add `.env*.local` to `.gitignore`. Never commit this file.

---

## 11. Getting the Cloudflare R2 credentials (your only external setup)

1. Sign up free at **dash.cloudflare.com**
2. Left sidebar → **R2** (under "Storage & databases") → **Create bucket**
   - Name: `my-videos` → **Create**
3. **Make it public** (so videos can be watched):
   - Open the bucket → **Settings** → **Public Development URL** → **Enable**
   - Copy the URL (`https://pub-xxxxxxxx.r2.dev`) → this is `R2_PUBLIC_URL`
4. **Get API keys:**
   - R2 main page → **Manage R2 API Tokens** → **Create API Token**
   - Permission: **Object Read & Write**, scoped to your `my-videos` bucket → **Create**
   - Copy the **Access Key ID** and **Secret Access Key** (shown only once!)
5. **Account ID** is on the R2 overview page → `R2_ACCOUNT_ID`

**CORS setup** (required for browser uploads) — bucket → **Settings** → **CORS Policy**:
```json
[
  {
    "AllowedOrigins": ["http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3000
  }
]
```
Add your Vercel URL to `AllowedOrigins` when you deploy.

---

## 12. Antigravity Kickoff Prompt

> Read `@video_streaming_platform_plan.md`. Build **Phase 1 and Phase 2 only**.
>
> Create a Next.js (App Router) + TypeScript + Tailwind app. Connect to MongoDB Atlas with Mongoose.
>
> Set up authentication using **Auth.js with the Credentials provider and JWT sessions — email and password only. Do NOT use Google or any OAuth provider.** Hash passwords with `bcryptjs` (10 salt rounds). Build `/signup` and `/login` pages plus `POST /api/auth/signup`. Follow all the password rules in section 4: server-side validation, minimum 8 characters, generic "Invalid email or password" errors, and never return `passwordHash` in any response. Add a header showing log in/sign up when logged out, and an initials-based avatar + name + log out when logged in.
>
> Then create the `Video` model from section 6, seed 3 sample videos using public sample MP4 URLs, build the home page video grid, and the `/watch/[id]` page using a native HTML `<video controls>` player.
>
> Use the exact env var names from section 10 and generate a `.env.example`. Follow the pages and API routes in section 8. **Stop after Phase 2** and tell me what to verify.

Then, one phase at a time:
> "Phase 2 verified. Now build **Phase 3** from `@video_streaming_platform_plan.md`."

---

## 13. Project Structure

```
my-video-site/
├─ app/
│  ├─ page.tsx                    # home — video grid
│  ├─ signup/page.tsx
│  ├─ login/page.tsx
│  ├─ watch/[id]/page.tsx         # player + comments
│  ├─ admin/
│  │  ├─ upload/page.tsx          # upload form (owner only)
│  │  └─ videos/page.tsx          # manage videos (owner only)
│  └─ api/
│     ├─ auth/
│     │  ├─ [...nextauth]/route.ts
│     │  └─ signup/route.ts
│     ├─ videos/...
│     ├─ comments/...
│     └─ admin/...
├─ components/
│  ├─ Header.tsx
│  ├─ Avatar.tsx                  # initials in a colored circle
│  ├─ VideoCard.tsx
│  ├─ VideoPlayer.tsx
│  └─ Comments.tsx
├─ lib/
│  ├─ mongodb.ts                  # connection helper
│  ├─ auth.ts                     # Auth.js config
│  ├─ isAdmin.ts                  # the owner check
│  └─ r2.ts                       # S3-compatible R2 client
├─ models/
│  ├─ User.ts
│  ├─ Video.ts
│  └─ Comment.ts
└─ .env.local
```

---

## 14. Sanity Checks Before Launch

**Auth**
- [ ] Sign up twice with the same email → second attempt rejected
- [ ] Log in with a wrong password → generic "Invalid email or password"
- [ ] Password of 3 characters → rejected by the **server**, not just the form
- [ ] Inspect any API response → `passwordHash` never appears
- [ ] Try 10 rapid wrong logins → rate limit kicks in

**Permissions**
- [ ] Logged out → open `/admin/upload` → blocked
- [ ] Sign up with a **different** email → no upload link visible
- [ ] Call `POST /api/admin/videos` from that account → returns **403**

**Everything else**
- [ ] Refresh a video page 5 times → views don't jump by 5
- [ ] Post a 2000-character comment → rejected (max 1000)
- [ ] Open the site on your phone → layout holds up
- [ ] Delete a video in admin → the file is gone from R2 too, not just the DB record

---

## 15. Staying Free — watch these limits

| Service | Free limit | If you exceed |
|---|---|---|
| Cloudflare R2 | 10 GB storage | $0.015/GB — pennies |
| R2 egress | **unlimited free** | never charged ✅ |
| MongoDB Atlas M0 | 512 MB database | text only, you won't come close |
| Vercel Hobby | 100 GB bandwidth/mo | videos stream from R2, not Vercel ✅ |
| Auth | self-hosted in your app | free forever ✅ |

**The key insight:** videos are served directly from R2, not through Vercel. That's what keeps both services inside their free tiers no matter how many people watch.

**Set a billing alert anyway:** Cloudflare dashboard → Notifications → billing alert at $1.

---

## 16. Adding Google login later (optional)

If you eventually want it, it's a small change — Auth.js supports multiple providers side by side. Add the Google provider to `lib/auth.ts`, add the two env vars, and existing email/password accounts keep working. **You are not locked in by this decision.**
