# Unheard mobile app

The iPhone app, built with Expo (React Native + TypeScript).

## Run it on your iPhone (Windows)

One-time setup:

1. Install **Node.js LTS** from https://nodejs.org (pick the LTS button) and **Git** from https://git-scm.com. Accept the default options.
2. Open **PowerShell** and check both installed: `node -v` and `git --version`. Each should print a version number.
3. On your iPhone, install **Expo Go** from the App Store.

Get the code and start the app:

```powershell
cd $HOME\Documents
git clone https://github.com/zachcorbs/unheard.git
cd unheard
git checkout claude/project-thread-3o2tye   # only needed until this work is merged into main
cd mobile
npm.cmd install
npx.cmd expo start
```

Why `npm.cmd` and `npx.cmd`? Windows PowerShell blocks the plain `npm` and `npx` scripts by default. Adding `.cmd` runs the same tools without changing any security settings.

4. A QR code appears in PowerShell. Open the iPhone **Camera**, point it at the QR code and tap the Expo Go banner.
5. You should see "Unheard" on a dark screen.

If it can't connect: make sure the laptop and iPhone are on the same Wi-Fi. If Windows asks to allow Node.js through the firewall, allow it on private networks. If it still fails, stop the server with Ctrl+C and run `npx.cmd expo start --tunnel`.

If Expo Go says the project uses an incompatible SDK, tell Claude which SDK version Expo Go mentions.

## Connect the app to Supabase (step 3)

Do this after the backend is set up (`docs/SETUP_BACKEND.md`, 29+ tests passing).

1. Get the latest code and the new app packages:

   ```powershell
   cd $HOME\Documents\unheard
   git pull
   cd mobile
   npm.cmd install
   ```

2. Create `mobile\.env` with your project's **publishable** key (never the secret key):

   ```powershell
   copy .env.example .env
   notepad .env
   ```

3. Add demo music. These are generated tones (5 public, 1 private), so there are no rights issues:

   ```powershell
   cd ..\tools
   .venv\Scripts\python.exe seed_demo.py
   cd ..\mobile
   ```

4. Make your listener account in the Supabase dashboard: **Authentication > Users > Add user > Create new user**.
   Enter an email and a password of 8+ characters, and tick **Auto Confirm User**.
   (Signing up inside the app also works, but Supabase's free email service only sends a few confirmation emails per hour.)

5. Start the app. `--clear` makes Expo pick up the new `.env`:

   ```powershell
   npx.cmd expo start --clear
   ```

### Phone checks

- [ ] Sign in with the account from step 4.
- [ ] Discover shows coloured cards with only a genre and a mood. No names or titles.
- [ ] A preview plays. Swipe up: the previous one stops and only the new one plays.
- [ ] Tap a card to pause, tap again to play.
- [ ] Previews play with the silent switch on.
- [ ] During a preview, call your phone from another phone (or use Siri), then return. Tap to resume works.
- [ ] Tap **Reveal & listen**: the preview stops, and the full track plays with its title and artist.
- [ ] Close Reveal: Discover's preview carries on.
- [ ] "Demo Private" never appears, and no card reveals "Demo Artist E".

## Checks

```powershell
npm.cmd run typecheck
```

From `tools`, `.venv\Scripts\python.exe -m pytest tests\test_no_secret_in_app.py` checks that the secret key is nowhere in the app.
