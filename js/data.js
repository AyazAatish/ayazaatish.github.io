const DEFAULT_COVERS = {
  'dream-cricket': 'images/covers/dream-cricket/cover.svg',
  'hcr2': 'images/covers/hcr2/cover.svg',
  'wcc3': 'images/covers/wcc3/cover.svg',
  'wcc2': 'images/covers/wcc2/cover.svg',
  'wcc4': 'images/covers/wcc4/cover.svg',
  'rc20': 'images/covers/rc20/cover.svg',
  'sachin': 'images/covers/sachin-saga/cover.svg'
};

function getDefaultState() {
  return {
    settings: {
      storeName: 'Game Accounts Marketplace',
      ownerName: 'Ayaz Aatish',
      whatsapp: '+923268878899',
      email: 'ayazaatish.aa@gmail.com',
      hours: '10:00 AM - 2:00 AM (PKT)',
      address: 'Peshawar, Khyber Pakhtunkhwa, Pakistan',
      description: 'Welcome! I\'m Ayaz Aatish, your trusted source for verified gaming accounts and in-game currencies. Shop Dream Cricket, HCR2, WCC3, WCC2, WCC4, RC20, and Sachin Saga Pro—including maxed IDs, coins, platinum, gems, and diamonds—with original email access, instant delivery, and safe handover.',
      profilePic: 'images/profile/profile.jpg'
    },
    games: [
      {
        id: 'dream-cricket',
        name: 'Dream Cricket',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Coins, Gems, High SAR Teams & Rare Jerseys',
        cover: DEFAULT_COVERS['dream-cricket']
      },
      {
        id: 'hcr2',
        name: 'HCR2 (Hill Climb Racing 2)',
        category: 'Racing',
        platform: 'Android / iOS',
        tagline: 'Coins, Gems, Maxed Vehicles & Adventure Rank IDs',
        cover: DEFAULT_COVERS['hcr2']
      },
      {
        id: 'wcc3',
        name: 'WCC3',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Platinum, Coins, Unlocked Shots & Pro Accounts',
        cover: DEFAULT_COVERS['wcc3']
      },
      {
        id: 'wcc2',
        name: 'WCC2',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Coins, Platinum, Legendary Players & Maxed Teams',
        cover: DEFAULT_COVERS['wcc2']
      },
      {
        id: 'wcc4',
        name: 'WCC4',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Diamonds, Coins, Rare Kits & Verified Accounts',
        cover: DEFAULT_COVERS['wcc4']
      },
      {
        id: 'rc20',
        name: 'RC20 (Real Cricket 20)',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Coins, Tickets, Gems & Tournament Pro Accounts',
        cover: DEFAULT_COVERS['rc20']
      },
      {
        id: 'sachin',
        name: 'Sachin Saga Pro',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Diamonds, Coins, Legendary Bats & Maxed Profiles',
        cover: DEFAULT_COVERS['sachin']
      }
    ],
    accounts: [
      {
        id: 'DC-01',
        gameId: 'dream-cricket',
        title: 'Dream Cricket High SAR & Gems ID',
        price: 10000,
        prices: { PKR: 10000, INR: 3000, BDT: 4300, USDT: 36 },
        stock: 1,
        rank: 'Team SAR: 102',
        status: 'Available',
        featured: true,
        pinned: true,
        description: 'Top-tier Dream Cricket account with 102 SAR rating, 80+ players, 8+ rare jerseys, and 15,000+ coins & gems.',
        tags: ['80+ Players', '8+ Jerseys', '15,000+ Coins & Gems', 'Full Email Access'],
        images: [DEFAULT_COVERS['dream-cricket']]
      },
      {
        id: 'HCR2-01',
        gameId: 'hcr2',
        title: 'HCR2 Maxed Garage & Gems Account',
        price: 3500,
        prices: { PKR: 3500, INR: 1050, BDT: 1500, USDT: 13 },
        stock: 1,
        rank: 'Rank 120',
        status: 'Available',
        featured: true,
        pinned: false,
        description: 'Loaded HCR2 account with 15+ maxed vehicles, legendary skins, millions of coins, and gems.',
        tags: ['15+ Maxed Vehicles', 'Legendary Skins', 'Coins & Gems', 'Clean Handover'],
        images: [DEFAULT_COVERS['hcr2']]
      },
      {
        id: 'WCC3-01',
        gameId: 'wcc3',
        title: 'WCC3 Pro Platinum & Shots Edition',
        price: 8500,
        prices: { PKR: 8500, INR: 2550, BDT: 3650, USDT: 31 },
        stock: 1,
        rank: 'Level 100',
        status: 'Available',
        featured: true,
        pinned: false,
        description: 'Level 100 WCC3 account with Platinum, all signature shots unlocked, premium stadiums, and high stats.',
        tags: ['Platinum & Coins', 'All Shots Unlocked', 'Premium Stadiums', 'Verified Email'],
        images: [DEFAULT_COVERS['wcc3']]
      },
      {
        id: 'WCC2-01',
        gameId: 'wcc2',
        title: 'WCC2 Ultimate Legend Account',
        price: 4500,
        prices: { PKR: 4500, INR: 1350, BDT: 1950, USDT: 16 },
        stock: 1,
        rank: 'Level 85',
        status: 'Available',
        featured: false,
        pinned: false,
        description: 'Full email access included. All legendary players unlocked with maxed squad stats and 50,000+ coins.',
        tags: ['All Legendary Players', 'Maxed Team Stats', '50k+ Coins', 'Full Email Access'],
        images: [DEFAULT_COVERS['wcc2']]
      },
      {
        id: 'WCC4-01',
        gameId: 'wcc4',
        title: 'WCC4 Pro Diamonds & Squad ID',
        price: 6500,
        prices: { PKR: 6500, INR: 1950, BDT: 2800, USDT: 23 },
        stock: 1,
        rank: 'Pro Division',
        status: 'Available',
        featured: true,
        pinned: false,
        description: 'Verified WCC4 account packed with diamonds, coins, unlocked kits, and top squad upgrades.',
        tags: ['Diamonds & Coins', 'Rare Kits', 'Instant Delivery', 'Full Email Access'],
        images: [DEFAULT_COVERS['wcc4']]
      },
      {
        id: 'RC20-01',
        gameId: 'rc20',
        title: 'RC20 Tournament Pro & Coins ID',
        price: 4000,
        prices: { PKR: 4000, INR: 1200, BDT: 1720, USDT: 15 },
        stock: 1,
        rank: 'Level 75',
        status: 'Available',
        featured: false,
        pinned: false,
        description: 'Real Cricket 20 account with abundant coins, tickets, gems, and unlocked tournaments.',
        tags: ['Coins & Tickets', 'Gems Included', 'Unlocked Tournaments', 'Safe Handover'],
        images: [DEFAULT_COVERS['rc20']]
      },
      {
        id: 'SACHIN-01',
        gameId: 'sachin',
        title: 'Sachin Saga Pro Maxed Account',
        price: 2500,
        prices: { PKR: 2500, INR: 750, BDT: 1080, USDT: 9 },
        stock: 1,
        rank: 'Level 60',
        status: 'Available',
        featured: false,
        pinned: false,
        description: 'Maxed Sachin Saga Pro profile with all legendary bats, diamonds, and coins ready for transfer.',
        tags: ['All Legendary Bats', 'Diamonds & Coins', 'Max Level Sachin', 'Instant Delivery'],
        images: [DEFAULT_COVERS['sachin']]
      }
    ],
    currencyPacks: [
      {
        id: 'CURR-DC25-GEMS',
        gameId: 'dream-cricket',
        title: '✨ DREAM CRICKET 25 — 💎 GEM PRICE LIST 💎',
        currencyType: 'Gems Top-Up (Your Own Account)',
        badge: 'Google Receipt Included • Instant Delivery',
        startingPricePkr: 1000,
        image: DEFAULT_COVERS['dream-cricket'],
        description: `✨ DREAM CRICKET 25 ✨
💎 GEM PRICE LIST 💎

⚡ 1,000 Gems 💎
🇵🇰 1,000 PKR for Pakistanis

⚡ 2,000 Gems 💎
🇵🇰 2,000 PKR for Pakistanis
🇧🇩 1,500 BDT for Bangladeshi

⚡ 5,000 Gems 💎
🇵🇰 5,000 PKR for Pakistanis
🇮🇳 2,000 INR for Indians
🇧🇩 3,000 BDT for Bangladeshi

⚡ 10,000 Gems 💎
🇵🇰 9,000 PKR for Pakistanis
🇮🇳 4,000 INR for Indians
🇧🇩 6,000 BDT for Bangladeshi

⚡ 20,000 Gems 💎
🇵🇰 16,000 PKR for Pakistanis
🇮🇳 8,000 INR for Indians
🇧🇩 10,000 BDT for Bangladeshi

⚡ 40,000 Gems 💎
🇵🇰 30,000 PKR for Pakistanis
🇮🇳 15,000 INR for Indians
🇧🇩 18,000 BDT for Bangladeshi

✅ Google Payment receipts will be sent to buyer
✅ Instant delivery • 24/7 support`
      }
    ]
  };
}
