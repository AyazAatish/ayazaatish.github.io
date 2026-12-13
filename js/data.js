const DEFAULT_COVERS = {
  wcc2: 'images/covers/wcc2/cover.svg',
  wcc3: 'images/covers/wcc3/cover.svg',
  hillclimb: 'images/covers/hillclimb/cover.svg',
  dc25: 'images/covers/dream-cricket-25/cover.svg',
  sachin: 'images/covers/sachin-saga/cover.svg',
  pubg: 'images/covers/pubg-mobile/cover.svg'
};

function getDefaultState() {
  return {
    settings: {
      storeName: 'Ayaz Aatish Marketplace',
      ownerName: 'Ayaz Aatish',
      whatsapp: '+923268878899',
      email: 'ayazaatish.aa@gmail.com',
      hours: '10:00 AM - 2:00 AM (PKT)',
      profilePic: 'images/profile/profile.jpg'
    },
    games: [
      {
        id: 'wcc2',
        name: 'World Cricket Championship 2',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Legendary Players, Maxed Teams & Rare Kits',
        cover: DEFAULT_COVERS.wcc2
      },
      {
        id: 'wcc3',
        name: 'World Cricket Championship 3',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Unlocked Shots, Premium Kits & High Stats',
        cover: DEFAULT_COVERS.wcc3
      },
      {
        id: 'hillclimb',
        name: 'Hill Climb Racing 2',
        category: 'Racing',
        platform: 'Android / iOS',
        tagline: 'Maxed Vehicles, High Adventure Rank & Skins',
        cover: DEFAULT_COVERS.hillclimb
      },
      {
        id: 'dc25',
        name: 'Dream Cricket 25',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'High SAR Teams, Rare Jerseys & Top Squads',
        cover: DEFAULT_COVERS.dc25
      },
      {
        id: 'sachin',
        name: 'Sachin Saga Pro Cricket',
        category: 'Sports',
        platform: 'Android / iOS',
        tagline: 'Max Level Profiles, Legendary Bats & Coins',
        cover: DEFAULT_COVERS.sachin
      },
      {
        id: 'pubg',
        name: 'PUBG Mobile',
        category: 'Battle Royale',
        platform: 'Android / iOS',
        tagline: 'Glacier M416, X-Suits & Conqueror IDs',
        cover: DEFAULT_COVERS.pubg
      }
    ],
    accounts: [
      {
        id: 'WCC2-01',
        gameId: 'wcc2',
        title: 'WCC2 Ultimate Legend Account',
        price: 4500,
        prices: { PKR: 4500, INR: 1350, BDT: 1950, USDT: 16 },
        rank: 'Level 85',
        status: 'Available',
        featured: true,
        description: 'Full email access included. All legendary players unlocked with maxed-out squad stats and 50,000+ coins ready to play.',
        tags: ['All Legendary Players', 'Maxed Team Stats', '50k+ Coins', 'Full Email Access'],
        images: [DEFAULT_COVERS.wcc2]
      },
      {
        id: 'WCC3-01',
        gameId: 'wcc3',
        title: 'WCC3 Pro Batsman Edition',
        price: 8500,
        prices: { PKR: 8500, INR: 2550, BDT: 3650, USDT: 31 },
        rank: 'Level 100',
        status: 'Available',
        featured: true,
        description: 'Competitive Level 100 account featuring all signature shots unlocked, premium stadiums, and high career stats.',
        tags: ['All Shots Unlocked', 'Premium Stadiums', 'High Stats', 'Verified Email'],
        images: [DEFAULT_COVERS.wcc3]
      },
      {
        id: 'HCR2-01',
        gameId: 'hillclimb',
        title: 'Hill Climb 2 Maxed Garage',
        price: 3500,
        prices: { PKR: 3500, INR: 1050, BDT: 1500, USDT: 13 },
        rank: 'Rank 120',
        status: 'Available',
        featured: false,
        description: 'Loaded garage with 15+ maxed vehicles, legendary skins, and millions of coins for cups and adventure mode.',
        tags: ['15+ Maxed Vehicles', 'Legendary Skins', 'Millions of Coins', 'Clean Handover'],
        images: [DEFAULT_COVERS.hillclimb]
      },
      {
        id: 'DC25-01',
        gameId: 'dc25',
        title: 'Dream Cricket 25 High SAR',
        price: 10000,
        prices: { PKR: 10000, INR: 3000, BDT: 4300, USDT: 36 },
        rank: 'Team SAR: 102',
        status: 'Available',
        featured: true,
        description: 'Top-tier Dream Cricket 25 squad with 102 SAR rating, 80+ players, 8+ rare jerseys, and 15,000+ coins.',
        tags: ['80+ Players', '8+ Jerseys', '15,000+ Coins', 'Team SAR 102'],
        images: [DEFAULT_COVERS.dc25]
      },
      {
        id: 'SACHIN-01',
        gameId: 'sachin',
        title: 'Sachin Saga Maxed Profile',
        price: 2500,
        prices: { PKR: 2500, INR: 750, BDT: 1080, USDT: 9 },
        rank: 'Level 60',
        status: 'Available',
        featured: false,
        description: 'Maxed Sachin Saga profile with all legendary bats unlocked and ready for instant transfer.',
        tags: ['All Legendary Bats', 'Max Level Sachin', 'Instant Delivery'],
        images: [DEFAULT_COVERS.sachin]
      },
      {
        id: 'PUBG-01',
        gameId: 'pubg',
        title: 'PUBG Mobile Glacier M416 & Mythic ID',
        price: 18500,
        prices: { PKR: 18500, INR: 5550, BDT: 7950, USDT: 66 },
        rank: 'Ace Dominator',
        status: 'Available',
        featured: true,
        description: 'Clean global account with Glacier M416, multiple mythic outfits, high KD history, and safe email binding.',
        tags: ['Glacier M416', 'Mythic Fashion', 'Ace Dominator', 'Safe Bind'],
        images: [DEFAULT_COVERS.pubg]
      }
    ]
  };
}
