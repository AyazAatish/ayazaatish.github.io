# Game Accounts Marketplace — Ayaz Aatish

Modern, mobile-friendly **Light Pink & White** game accounts storefront built for **GitHub Pages**.

## Folder Structure
```text
game-accounts-marketplace/
├── index.html
├── README.md
├── css/
│   └── styles.css
├── js/
│   ├── data.js                 # Default games, accounts, prices & WhatsApp settings
│   └── app.js                  # Storefront logic, filters, wishlist, lightbox & admin
└── images/
    ├── profile/
    │   └── profile.jpg         # Put your own profile photo here
    ├── covers/                 # Separate folder for each game cover
    │   ├── wcc2/cover.svg
    │   ├── wcc3/cover.svg
    │   ├── hillclimb/cover.svg
    │   ├── dream-cricket-25/cover.svg
    │   ├── sachin-saga/cover.svg
    │   └── pubg-mobile/cover.svg
    └── accounts/               # Separate folders for account screenshots
        ├── wcc2/
        ├── wcc3/
        ├── hillclimb/
        ├── dream-cricket-25/
        ├── sachin-saga/
        └── pubg-mobile/
```

## Hidden Seller Admin Access (Hidden from Viewers)
No admin button is visible to customers or visitors. To unlock Admin Mode (PIN: `5513744`):
- **Desktop**: Press **`Ctrl + Shift + A`** anywhere on the page, or visit `?admin=1`.
- **Mobile / Touch**: Tap the invisible corner trigger in the bottom-right footer (next to the WhatsApp number).

## Deploy to GitHub Pages
1. Upload this entire folder to your GitHub repository.
2. Place your `profile.jpg` inside `images/profile/`.
3. Go to **Settings → Pages → Deploy from branch (`main` / `root`)** and save.
