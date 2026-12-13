const DEFAULT_COVERS = {
  "dream-cricket": "images/covers/dream-cricket/cover.jpg",
  "hcr2": "images/covers/hcr2/cover.jpg",
  "wcc3": "images/covers/wcc3/cover.jpg"
};

function getDefaultState() {
  return {
  "settings": {
    "storeName": "Game Accounts Marketplace",
    "ownerName": "Ayaz Aatish",
    "whatsapp": "+923268878899",
    "email": "ayazaatish.aa@gmail.com",
    "hours": "10:00 AM - 2:00 AM (PKT)",
    "address": "Peshawar, Khyber Pakhtunkhwa, Pakistan",
    "description": "Welcome! I'm Ayaz Aatish, your trusted source for verified gaming accounts and in-game currencies. Shop Dream Cricket, HCR2, WCC3, WCC2, WCC4, RC20, and Sachin Saga Pro\u2014including maxed IDs, coins, platinum, gems, and diamonds\u2014with original email access, instant delivery, and safe handover.",
    "profilePic": "images/profile/profile.jpg"
  },
  "games": [
    {
      "id": "dream-cricket",
      "name": "Dream Cricket (DC25, DC26,DC27)",
      "category": "Sports",
      "platform": "Android / iOS",
      "tagline": "Coins, Gems, High SAR Teams & Rare Jerseys",
      "cover": "images/covers/dream-cricket/cover.jpg"
    },
    {
      "id": "hcr2",
      "name": "Hill Climb Racing 2 (HCR2)",
      "category": "Racing",
      "platform": "Android / iOS",
      "tagline": "Coins, Gems, Maxed Vehicles & Adventure Rank IDs",
      "cover": "images/covers/hcr2/cover.jpg"
    },
    {
      "id": "wcc3",
      "name": "World Cricket Championship 3 (WCC3)",
      "category": "Sports",
      "platform": "Android / iOS",
      "tagline": "Platinum, Coins, Unlocked Shots & Pro Accounts",
      "cover": "images/covers/wcc3/cover.jpg"
    }
  ],
  "accounts": [
    {
      "id": "DC-01",
      "gameId": "dream-cricket",
      "title": "Dream Cricket High SAR & Gems ID",
      "price": 10000,
      "prices": {
        "PKR": 10000,
        "INR": 3000,
        "BDT": 4300,
        "USDT": 36
      },
      "rank": "Team SAR: 102",
      "status": "Available",
      "featured": true,
      "pinned": true,
      "description": "Top-tier Dream Cricket account with 102 SAR rating, 80+ players, 8+ rare jerseys, and 15,000+ coins & gems.",
      "tags": [
        "80+ Players",
        "8+ Jerseys",
        "15,000+ Coins & Gems",
        "Full Email Access"
      ],
      "images": [
        "images/covers/dream-cricket/cover.svg"
      ]
    },
    {
      "id": "HCR2-01",
      "gameId": "hcr2",
      "title": "Hill Climb Racing 2 (HCR2) Account For Sale",
      "price": 35000,
      "prices": {
        "PKR": 35000,
        "INR": 15000,
        "BDT": 22000,
        "USDT": 150
      },
      "rank": "Garage Power 14000+",
      "status": "Available",
      "featured": true,
      "pinned": false,
      "description": "\ud83d\udd0b 14,000+ Garage Power \u2013 Built to crush every leaderboard\n\ud83d\udc8e 11,000+ GEMS \u2013 Unlimited premium currency\n\ud83d\udcb0 6,900,000+ COINS \u2013 Never run out of cash\n\ud83d\udd13 All Stages Unlocked \u2013 Full game access from Day 1\n\ud83d\ude97 All Cars Unlocked \u2013 Every vehicle in your garage\n\u2b06\ufe0f All Cars Fully Upgraded \u2013 Max performance on every ride\n\ud83d\udc65 All Characters Unlocked \u2013 Complete roster ready\n\ud83d\udc55 All Outfits Unlocked \u2013 Full customization freedom\n\ud83c\udfa8 All Vehicle Paints & Tyres Unlocked \u2013 Style meets speed\n\u2728 All Animations Unlocked \u2013 The full visual experience",
      "tags": [
        "14200+ Garage Power",
        "11000+ GEMS",
        "6900000+ COINS",
        "All Stages Unlocked",
        "All Cars Fully Upgraded",
        "All Vehicle Paints & Tyres Unlocked"
      ],
      "images": [
        "images/accounts/hcr2/HCR2-01-1.jpg",
        "images/accounts/hcr2/HCR2-01-2.jpg",
        "images/accounts/hcr2/HCR2-01-3.jpg",
        "images/accounts/hcr2/HCR2-01-4.jpg",
        "images/accounts/hcr2/HCR2-01-5.jpg",
        "images/accounts/hcr2/HCR2-01-6.jpg",
        "images/accounts/hcr2/HCR2-01-7.jpg",
        "images/accounts/hcr2/HCR2-01-8.jpg",
        "images/accounts/hcr2/HCR2-01-9.jpg",
        "images/accounts/hcr2/HCR2-01-10.jpg",
        "images/accounts/hcr2/HCR2-01-11.jpg",
        "images/accounts/hcr2/HCR2-01-12.jpg",
        "images/accounts/hcr2/HCR2-01-13.jpg",
        "images/accounts/hcr2/HCR2-01-14.jpg",
        "images/accounts/hcr2/HCR2-01-15.jpg",
        "images/accounts/hcr2/HCR2-01-16.jpg",
        "images/accounts/hcr2/HCR2-01-17.jpg",
        "images/accounts/hcr2/HCR2-01-18.jpg",
        "images/accounts/hcr2/HCR2-01-19.jpg",
        "images/accounts/hcr2/HCR2-01-20.jpg",
        "images/accounts/hcr2/HCR2-01-21.jpg",
        "images/accounts/hcr2/HCR2-01-22.jpg",
        "images/accounts/hcr2/HCR2-01-23.jpg",
        "images/accounts/hcr2/HCR2-01-24.jpg",
        "images/accounts/hcr2/HCR2-01-25.jpg"
      ]
    },
    {
      "id": "WCC3-01",
      "gameId": "wcc3",
      "title": "WCC3 Pro Platinum & Shots Edition",
      "price": 8500,
      "prices": {
        "PKR": 8500,
        "INR": 2550,
        "BDT": 3650,
        "USDT": 31
      },
      "rank": "Level 100",
      "status": "Available",
      "featured": true,
      "pinned": false,
      "description": "Level 100 WCC3 account with Platinum, all signature shots unlocked, premium stadiums, and high stats.",
      "tags": [
        "Platinum & Coins",
        "All Shots Unlocked",
        "Premium Stadiums",
        "Verified Email"
      ],
      "images": [
        "images/covers/wcc3/cover.svg"
      ]
    }
  ]
};
}
