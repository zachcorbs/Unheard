# Backend setup (Supabase, free plan)

This sets up the private backend for the Swipe and Reveal prototype on Windows.
It takes about 30 minutes the first time. Nothing here costs money on Supabase's free plan.

All commands run in **PowerShell** from the `unheard` folder unless a step says otherwise.
Use `npx.cmd` (not `npx`) on Windows.

## 1. Create the Supabase project (in your browser)

1. Go to https://supabase.com and sign up (signing in with GitHub is easiest). Choose the **Free** plan.
2. Click **New project**.
   - Name: `unheard-dev`
   - Database password: click **Generate a password** and save it in your password manager. You need it in step 3.
   - Region: **West EU (London)**
3. Wait a minute or two for the project to start.
4. Open **Project Settings > API Keys** and keep the tab open. You will need:
   - the **Project URL** (looks like `https://abcdefgh.supabase.co`; the `abcdefgh` part is your *project ref*)
   - the **publishable** key (`sb_publishable_...`), which is safe to put in the app
   - the **secret** key (`sb_secret_...`), which can read and change everything. Never share it, paste it in chat, or put it in the app.

## 2. Install the tools

```powershell
winget install ffmpeg
winget install Python.Python.3.13
```

Close PowerShell and open it again, then check: `ffmpeg -version` and `python --version`.

## 3. Send the database and server functions to Supabase

Run these from the **top `unheard` folder** (not `mobile`), after getting the latest code.
The `dir` line should list `discover-feed` and `reveal`; if it says the path doesn't exist, you are in the wrong folder or haven't pulled.

```powershell
cd $HOME\Documents\unheard
git pull
dir supabase\functions
npx.cmd supabase@3.5.0 login
npx.cmd supabase@3.5.0 link --project-ref YOUR_PROJECT_REF
npx.cmd supabase@3.5.0 db push --remote
npx.cmd supabase@3.5.0 functions deploy discover-feed --use-api
npx.cmd supabase@3.5.0 functions deploy reveal --use-api
```

- `login` opens your browser to approve access.
- `link` asks for the database password from step 1.
- `db push --remote` creates the tables, the privacy rules and the private `audio` storage bucket in your online project. Without `--remote` it tries a local copy that needs Docker, which you don't have, so always include it.
- `functions deploy` always goes to your linked online project, so it needs no `--remote`.
- The two `functions deploy` lines upload the feed and reveal server code.

## 4. Set up the Python tools

```powershell
cd tools
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
notepad .env
```

In Notepad, paste your Project URL, publishable key and secret key, then save.
`tools/.env` is ignored by git, so it will never be uploaded.

## 5. Run the privacy tests

```powershell
.venv\Scripts\python.exe -m pytest
```

Expected: `29 passed`. If it says `5 passed, 24 skipped`, read the SKIPPED line underneath: it says which setting is missing from `tools\.env`. The tests create a test listener and two test tracks, check that nothing private
or identifying leaks, then delete everything they created.

## 6. Add your own test tracks

1. Put audio files you have the rights to in `tools\seed\audio\` (this folder is ignored by git).
2. Copy `tools\seed\tracks.example.json` to `tools\seed\tracks.json` and edit it: one entry per track.
   Set `"visibility": "public"` only for tracks that should appear in Discover. Keep at least one `"private"`.
3. Run:

```powershell
.venv\Scripts\python.exe seed_tracks.py seed\tracks.json
```

## What is where

| Path | What it is |
| --- | --- |
| `supabase/migrations/` | Database tables, privacy rules and the private storage bucket |
| `supabase/functions/discover-feed/` | Server code for the anonymous feed |
| `supabase/functions/reveal/` | Server code for Reveal (artist and full track) |
| `tools/seed_tracks.py` | Cuts previews, strips metadata, uploads test tracks |
| `tools/tests/` | Audio and privacy tests |
