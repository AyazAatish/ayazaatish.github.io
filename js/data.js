const DEFAULT_COVERS = {
  wcc2: 'images/covers/wcc2.jpg',
  wcc3: 'images/covers/wcc3.jpg',
  hillclimb: 'images/covers/hillclimb.jpg',
  dc25: 'images/covers/dream-cricket-25.jpg',
  sachin: 'images/covers/sachin-saga.jpg',
  pubg: 'images/covers/pubg-mobile.jpg'
};

function getDefaultState() {
  return {
    settings: {
      storeName: 'Ayaz Aatish Marketplace',
      ownerName: 'Ayaz Aatish',
      whatsapp: '+923268878899'
    },
    games: [
      { id: 'wcc2', name: 'World Cricket Championship 2', category: 'Sports', platform: 'Android / iOS', tagline: 'Legendary Players, Maxed Teams & Rare Kits', cover: DEFAULT_COVERS.wcc2 },
      { id: 'wcc3', name: 'World Cricket Championship 3', category: 'Sports', platform: 'Android / iOS', tagline: 'Unlocked Shots, Premium Kits & High Stats', cover: DEFAULT_COVERS.wcc3 },
      { id: 'hillclimb', name: 'Hill Climb Racing 2', category: 'Racing', platform: 'Android / iOS', tagline: 'Maxed Vehicles, High Adventure Rank', cover: DEFAULT_COVERS.hillclimb },
      { id: 'dc25', name: 'Dream Cricket 25', category: 'Sports', platform: 'Android / iOS', tagline: 'High SAR Teams, Rare Jerseys', cover: DEFAULT_COVERS.dc25 },
      { id: 'sachin', name: 'Sachin Saga Pro Cricket', category: 'Sports', platform: 'Android / iOS', tagline: 'Max Level, Legendary Bats', cover: DEFAULT_COVERS.sachin },
      { id: 'pubg', name: 'PUBG Mobile', category: 'Battle Royale', platform: 'Android / iOS', tagline: 'Glacier M416, X-Suits & Conqueror IDs', cover: DEFAULT_COVERS.pubg }
    ],
    accounts: [
      { id: 'WCC2-01', gameId: 'wcc2', title: 'WCC2 Ultimate Legend Account', price: 4500, rank: 'Level 85', status: 'Available', tags: ['All Legendary Players', 'Maxed Team Stats', '50k+ Coins'], images: ['images/acc-wcc2-1.jpg'] },
      { id: 'WCC3-01', gameId: 'wcc3', title: 'WCC3 Pro Batsman Edition', price: 8500, rank: 'Level 100', status: 'Available', tags: ['All Shots Unlocked', 'Premium Stadiums', 'High Stats'], images: ['images/acc-wcc3-1.jpg'] },
      { id: 'HCR2-01', gameId: 'hillclimb', title: 'Hill Climb 2 Maxed Garage', price: 3500, rank: 'Rank 120', status: 'Available', tags: ['15+ Maxed Vehicles', 'Legendary Skins', 'Millions of Coins'], images: ['images/acc-hcr2-1.jpg'] },
      { id: 'DC25-01', gameId: 'dc25', title: 'Dream Cricket 25 High SAR', price: 10000, rank: 'Team SAR: 102', status: 'Available', tags: ['80+ Players', '8+ Jerseys', '15,000+ Coins'], images: ['images/acc-dc25-1.jpg'] },
      { id: 'SACHIN-01', gameId: 'sachin', title: 'Sachin Saga Maxed Profile', price: 2500, rank: 'Level 60', status: 'Available', tags: ['All Legendary Bats', 'Max Level Sachin'], images: ['images/acc-sachin-1.jpg'] }
    ]
  };
}