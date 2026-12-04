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

## Checks

```powershell
npm.cmd run typecheck
```
