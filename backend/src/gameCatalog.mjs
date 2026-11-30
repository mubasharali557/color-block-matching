export const BOARD_THEMES = [
  { id: 'sapphire', name: 'Midnight Sapphire', cost: 0 },
  { id: 'cosmic', name: 'Cosmic Amethyst', cost: 250 },
  { id: 'emerald', name: 'Emerald Prism', cost: 400 },
  { id: 'solar', name: 'Solar Gold', cost: 600 },
];

export const NUT_ITEMS = [
  { id: 'steel_hex', name: 'Steel Hex Nut', cost: 0, color: '#9EB6DB' },
  { id: 'gold_hex', name: '24K Gold Nut', cost: 180, color: '#FBCF38' },
  { id: 'titanium', name: 'Titanium Core', cost: 320, color: '#80F2FC' },
  { id: 'plasma_nut', name: 'Amethyst Plasma', cost: 480, color: '#D896F8' },
];

export const BOLT_ITEMS = [
  { id: 'chrome_bolt', name: 'Chrome Bolt', cost: 0, color: '#C6D9F5' },
  { id: 'brass_bolt', name: 'Royal Brass Bolt', cost: 160, color: '#F59E0B' },
  { id: 'cyber_bolt', name: 'Cyber Cyan Bolt', cost: 300, color: '#26C6FF' },
  { id: 'ruby_bolt', name: 'Ruby Lock Bolt', cost: 450, color: '#E61C4E' },
];

export const CONSUMABLE_ITEMS = [
  { id: 'hammer', name: 'Hammer Smash', cost: 100 },
  { id: 'refresh_pack', name: 'Queue Refresh ×2', cost: 80 },
  { id: 'single_refresh', name: 'Queue Swap', cost: 40 },
];

export const COIN_BUNDLES = [
  { id: 'starter_pouch', name: 'Starter Coin Pouch', coins: 500, label: 'FREE BONUS' },
  { id: 'gem_chest', name: 'Gem Chest Pack', coins: 1200, label: 'VIP PACK' },
  { id: 'royal_vault', name: 'Royal Block Vault', coins: 3000, label: 'MEGA PACK' },
];

export const ACHIEVEMENT_DEFS = [
  { id: 'first_drop', title: 'First Block', desc: 'Score your first points', rewardCoins: 50 },
  { id: 'line_breaker', title: 'Line Breaker', desc: 'Clear your first full line', rewardCoins: 75 },
  { id: 'high_500', title: 'Rising Star', desc: 'Reach a High Score of 500+', rewardCoins: 100 },
  { id: 'high_2000', title: 'Burst Master', desc: 'Reach a High Score of 2,000+', rewardCoins: 250 },
  { id: 'level_3', title: 'Speed Runner', desc: 'Reach Level 3', rewardCoins: 150 },
  { id: 'collector', title: 'Custom Gear', desc: 'Unlock a theme, nut, or bolt', rewardCoins: 120 },
];

export const DAILY_REWARDS = [
  { day: 1, coins: 100, hammers: 0 },
  { day: 2, coins: 150, hammers: 1 },
  { day: 3, coins: 220, hammers: 0 },
  { day: 4, coins: 250, hammers: 1 },
  { day: 5, coins: 350, hammers: 0 },
  { day: 6, coins: 400, hammers: 2 },
  { day: 7, coins: 750, hammers: 3 },
];

export const AVATAR_IDS = ['ruby', 'cyan', 'emerald', 'gold', 'orange', 'amethyst'];

export function xpRequiredForLevel(level) {
  return 600 + (level - 1) * 250;
}
