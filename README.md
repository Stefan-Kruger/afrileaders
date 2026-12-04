# AfriLeaders — Online Leadership Training Platform

Connected to your live Supabase database with all 150 modules, 3 Pillars, 4 Learning Paths, user authentication, progress tracking, and interactive worksheets.

## Quick Start (Local)
1. Install Node.js (v18+) if you don't have it yet: https://nodejs.org
2. Open this folder in your terminal and run:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and paste your Supabase Project URL and anon key (from Supabase Dashboard -> Project Settings -> API).
4. Start the site:
   ```bash
   npm run dev
   ```
   Open the local URL shown (usually `http://localhost:5173`).

## Deploy Live (Free on Vercel)
1. Push this folder to a GitHub repository.
2. Go to https://vercel.com -> Add New Project -> import your GitHub repo.
3. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Click **Deploy**.
