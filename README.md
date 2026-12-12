# Game Accounts Marketplace — Ayaz Aatish

Modern, mobile-friendly game accounts storefront built for **GitHub Pages** with:
- **Multi-Game Hub**: Showcases Dream Cricket 25, PUBG Mobile, Free Fire, Valorant, Call of Duty: Mobile, and Clash of Clans. Click any game to open its accounts.
- **8-Screenshot Grid & Lightbox**: Full-screen image viewer with keyboard & arrow navigation.
- **Pick Pics from Storage**: Upload screenshots directly from your phone or PC to add new games or accounts (saved in browser `localStorage`).
- **Direct WhatsApp Ordering**: Pre-filled order messages sent to `+923268878899`.

## Folder Structure
```text
game-accounts-marketplace/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── data.js          # Edit games, accounts, prices & WhatsApp number here
│   └── app.js
└── images/
    ├── covers/          # Game cover images (included)
    ├── profile.jpg      # Put your profile picture here
    └── acc1-img1.jpg    # Put your Dream Cricket 25 screenshots here (acc1-img1.jpg .. acc5-img8.jpg)
```

## Deploy to GitHub Pages
1. Upload this entire folder to a GitHub repository.
2. Put your `profile.jpg` and account screenshots (`acc1-img1.jpg` through `acc5-img8.jpg`) inside the `images/` folder.
3. Go to **Settings → Pages → Deploy from branch (`main` / `root`)** and save.
