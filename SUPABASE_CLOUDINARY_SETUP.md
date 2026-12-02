# Inkline — Supabase Database & Cloudinary Storage Setup

Inkline uses **Firebase Auth** (Google / Gmail), **Supabase PostgreSQL** (database + novel/story text), and **Cloudinary** (free card-free media CDN for manga pages and covers).

---

## 1. Supabase Database (Already Created)

- Project `inkline` (`xlktrnmrawsqzgqqtnps`, region `ap-south-1` Mumbai) is live and schema [`supabase/schema.sql`](supabase/schema.sql) is already applied.
- **One final step in Supabase Dashboard** for authenticated writes:
  1. Open **Authentication → Third-Party Auth → Add Provider → Firebase**.
  2. Enter your Firebase project ID: `inkline-cb560`.

---

## 2. Cloudinary Storage Setup (No Credit Card Required)

Cloudinary's free tier gives **25 monthly credits** (`1 credit = 1 GB storage OR 1 GB bandwidth OR 1,000 transformations`) with **no card required** and **automatic WebP/AVIF compression** (`f_auto,q_auto`) so manga pages load fast and use less bandwidth.

1. Create a free account at [cloudinary.com](https://cloudinary.com/) (no card required).
2. From the **Programmable Media Dashboard**, copy your **Cloud Name**.
3. Go to **Settings (gear icon) → Upload → Upload presets → Add upload preset**:
   - **Upload preset name**: e.g. `inkline_unsigned`
   - **Signing Mode**: **Unsigned**
   - **Folder** (optional): `inkline`
   - Save the preset.
4. Paste both values into `.env` in `d:\Inkline`:

```env
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=inkline_unsigned
```

Until those two Cloudinary values are filled in, Inkline automatically stores uploaded images as local Data URLs so everything keeps working in local testing.
