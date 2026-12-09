# KaushalaSetu — Setup & Deployment Guide

## 1. Prerequisites
- Node.js 20+
- A MongoDB Atlas cluster (Free M0 tier works)
- A Firebase project with Google Sign-In enabled
- A Cloudinary account for image uploads
- A Vercel account for deployment (optional)

## 2. Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

### MongoDB Atlas Setup
1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow your IP (or `0.0.0.0/0` for Vercel serverless functions).
3. Copy the connection string into `MONGODB_URI` and set `MONGODB_DB="kaushalasetu"`.

### Firebase Authentication Setup
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Authentication → Sign-in method → Google**.
3. Register a Web App and copy the public keys into `NEXT_PUBLIC_FIREBASE_*` in `.env.local`.
4. Go to **Project Settings → Service Accounts → Generate new private key**.
5. Copy `project_id`, `client_email`, and `private_key` (with `\n` for newlines) into `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY`.
   - **NEVER** commit the service account JSON file to git.

### Cloudinary Setup
1. Sign in to [Cloudinary](https://cloudinary.com/).
2. Copy your **Cloud Name**, **API Key**, and **API Secret** into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
3. Only `apiKey` and `cloudName` are sent to the browser with a short-lived server-generated signature (`POST /api/upload/sign`). `CLOUDINARY_API_SECRET` stays strictly on the server.

## 3. Creating Your First Administrator & Seeding Sample Data
1. Sign in once on `/login` using Google. Your MongoDB user record is created automatically with role `"customer"`.
2. In MongoDB Atlas (Data Explorer), locate your user in the `users` collection and update `role` from `"customer"` to `"admin"`.
3. Visit `/dashboard/admin` and click **Seed Sample Data** (`ಮಾದರಿ ಡೇಟಾ ಸೇರಿಸಿ`) to populate sample Coastal Karnataka artisans, craft categories, and sample heritage records. You can remove all sample records anytime with **Remove Sample Data**.

## 4. Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. The interface opens in **Kannada (`kn`)** by default, with a language selector for **English (`en`)** and **Tulu (`tcy`)**.

## 5. Vercel Deployment
1. Push your repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Add all environment variables from `.env.example` in Vercel **Project Settings → Environment Variables**.
4. Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.
5. Deploy!
