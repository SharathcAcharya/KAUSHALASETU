# KaushalaSetu — Production Deployment Guide

## 1. Pre-Deployment Checklist
- [x] `npm run lint` passes with 0 errors
- [x] `npx tsc --noEmit` passes with 0 errors
- [x] `npm run build` completes cleanly
- [x] `.env*` is excluded in `.gitignore`
- [x] MongoDB Atlas (`kaushalasetu`), Firebase Admin SDK, and Cloudinary verified live
- [x] Security headers configured in `next.config.ts`

## 2. Vercel Deployment Steps
1. Push the repository to GitHub/GitLab (verify `.env` and any `.json` service account keys are **not** tracked by `git status`).
2. Import the project in **Vercel** (`Framework Preset: Next.js`).
3. Add all environment variables from `.env.example` into **Vercel → Project Settings → Environment Variables**:
   - `MONGODB_URI`, `MONGODB_DB=kaushalasetu`
   - `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `NEXT_PUBLIC_APP_URL=https://<your-vercel-domain>`
4. In **Firebase Console → Authentication → Settings → Authorized domains**, add your production Vercel domain (`<your-app>.vercel.app` or custom domain).
5. In **MongoDB Atlas → Network Access**, ensure Vercel serverless IPs are permitted (`0.0.0.0/0` with strong database user credentials).
6. Deploy and verify `https://<your-vercel-domain>/api/health` returns `database.connected: true`, `firebaseAdmin.configured: true`, and `cloudinary.configured: true`.

## 3. Initial Admin & Sample Data Setup
1. Open `/login` on your deployed site and sign in with Google.
2. In MongoDB Atlas Data Explorer (`kaushalasetu.users`), change your user's `role` from `"customer"` to `"admin"`.
3. Open `/dashboard/admin` and click **ಮಾದರಿ ಡೇಟಾ ಸೇರಿಸಿ (Seed Sample Data)** to populate sample Coastal Karnataka artisans, craft categories, and sample heritage records.
4. When real artisan data is ready, click **ಮಾದರಿ ಡೇಟಾ ತೆಗೆದುಹಾಕಿ (Remove Sample Data)** to remove all `isSample: true` records.
