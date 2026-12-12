# Aatish Gaming — Game Accounts Marketplace Pro

A responsive static storefront with a browser-based admin dashboard.

## Features
- Editable store/owner profile, WhatsApp, currency and hero description.
- Add, edit and delete games and account listings.
- Game detail pages, categories, search, account status and price sorting.
- Multiple screenshots, detail gallery and full-screen lightbox.
- WhatsApp order links.
- JSON export/import backup.
- Responsive mobile and desktop UI.
- No build step or server required.

## Run
Open `index.html` in a modern browser, or publish the folder to GitHub Pages / any static host.

## Image folders
Place manually managed images using this convention:

```text
images/
  profile/
    avatar.jpg
  games/
    pubg-mobile/
      cover.jpg
      account1/
        1.jpg
        2.jpg
    free-fire/
      cover.jpg
      account1/
        1.jpg
```

The sample data references these paths. If an image is missing, the layout remains usable; add your own images using the same names or edit the game/account in Admin.

**Browser upload behaviour:** Images uploaded in the Admin dashboard are compressed and saved as data inside that browser's local storage. A static GitHub Pages site cannot write files into its deployed `images/` directory. Use Export backup to preserve browser-uploaded images and Import backup to restore them on another browser/device. For a multi-device shared admin with server-side image folders, a backend/API and authentication are required.

## Admin
Tap the gear icon in the header. Profile, Games, Accounts and Backup & Data tabs are available. This starter has no login/authentication; do not treat the admin dashboard as secure against public visitors. Add server-side authentication before using it as a production public admin panel.

## Update installer
Extract the ZIP. Run `INSTALL_UPDATE.bat`, enter the existing website folder path, and confirm. It creates a timestamped backup of the target folder, then replaces its contents with this package. Do not point it at a drive root or a folder containing unrelated files.
