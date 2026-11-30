# Inkline — Firebase Authentication Setup

Inkline supports **Google / Gmail** and **Email & Password** authentication through Firebase Auth (`src/lib/firebase.ts`).

## 1. Environment Variables

Your `.env` file in `d:\Inkline` is configured for Firebase project `inkline-cb560`. (Keep `.env` private; `.gitignore` excludes it automatically.)

## 2. Enable Sign-In Providers

In [Firebase Console](https://console.firebase.google.com/) for project `inkline-cb560`, go to **Build → Authentication → Sign-in method** and enable:

- **Google** — covers Google & Gmail popup login (set a support email and save).
- **Email/Password** — allows direct sign-up, sign-in, and password reset with any Gmail or email address.

## 3. Authorized Domains

Under **Authentication → Settings → Authorized domains**, ensure `localhost` is listed for local development, plus your production domain when deployed.
