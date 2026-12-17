/* 内置表情包：用 SVG 生成，不依赖外部图片 */
const svg = (emoji, label, bg) => {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <rect width="160" height="160" rx="34" fill="${bg}"/>
  <circle cx="80" cy="68" r="44" fill="rgba(255,255,255,.55)"/>
  <text x="80" y="92" font-size="58" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${emoji}</text>
  
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
};

export const STICKERS = [
  { id: 's_hug', label: '抱抱', src: svg('🤗', '抱抱', '#FFE8E1') },
  { id: 's_pat', label: '拍拍头', src: svg('👋', '拍拍头', '#E8F1FF') },
  { id: 's_tea', label: '递杯茶', src: svg('🍵', '递杯茶', '#E9F7EE') },
  { id: 's_night', label: '晚安', src: svg('🌙', '晚安', '#E8EAFF') },
  { id: 's_yeah', label: '好耶', src: svg('🎉', '好耶', '#FFF3D6') },
  { id: 's_angry', label: '哼', src: svg('😤', '哼', '#FFE3E3') },
  { id: 's_cry', label: '哭一下', src: svg('😢', '哭一下', '#E4F4FF') },
  { id: 's_miss', label: '想你', src: svg('🥰', '想你', '#FDE8F1') },
];

export const QUICK_EMOJIS = ['😊', '🥹', '😴', '🌧️', '☕️', '🍊', '🌙', '🫧', '🍞', '🐈', '🌿', '✨'];
