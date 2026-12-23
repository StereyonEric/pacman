// ============================================================================
// gfx/themes.js : one source of truth for each world's palette & mood
// sky: gradient stops top→bottom · far/mid/near: parallax silhouettes far→near
// top/topHi: walkable cap · body/bodyLo/bodyHi: terrain mass · edge: outline
// acc/acc2: accents · glow: light colour · dark: ambient darkness 0..1 · fog
// ============================================================================
const THEMES = {
  vale: { name: 'Sunlit Highlands', sky: ['#1b4f9c', '#4fa8e8', '#bfe9f2', '#ffeec2'], far: '#8cc4d8', mid: '#5aa68c', near: '#2f7f5c', top: '#7ed957', topHi: '#c8f77a', body: '#a8693c', bodyLo: '#74401f', bodyHi: '#c98a52', edge: '#3f2413', acc: '#ffd23f', acc2: '#ff7096', glow: '#fff3b0', dark: 0, fog: '#ffeec2', water: '#3fb6e8', music: 'vale' },
  cave: { name: 'Glimmer Hollows', sky: ['#070417', '#130a33', '#1d1450', '#2a1b66'], far: '#1c1450', mid: '#241a68', near: '#150d3d', top: '#6f5bd6', topHi: '#a992ff', body: '#35276f', bodyLo: '#1b1242', bodyHi: '#4d3b98', edge: '#0c0724', acc: '#4dfff0', acc2: '#ff5ce1', glow: '#7df9ff', dark: .55, fog: '#2a1b66', water: '#2c6fd6', music: 'cave' },
  sky: { name: 'Windward Isles', sky: ['#2b3fa8', '#6d7fe8', '#f0a8d0', '#ffe0b8'], far: '#a59be0', mid: '#d3aee0', near: '#f7d3e6', top: '#9be86a', topHi: '#dbff9e', body: '#d9c4a4', bodyLo: '#9a7f86', bodyHi: '#f3e5c6', edge: '#5a4460', acc: '#ff8a5c', acc2: '#6ff0e0', glow: '#fff0d0', dark: 0, fog: '#ffe0b8', water: '#5fc8f0', music: 'sky' },
  forge: { name: 'Cindermaw Foundry', sky: ['#120305', '#2e080a', '#5c140c', '#a8330f'], far: '#3a0d0e', mid: '#2a090c', near: '#180508', top: '#6b6470', topHi: '#a39aa8', body: '#3a3038', bodyLo: '#1e171c', bodyHi: '#554a55', edge: '#0d080a', acc: '#ff7a1a', acc2: '#ffd23f', glow: '#ff9a3c', dark: .38, fog: '#7a1f0a', water: '#c04a1a', music: 'forge' },
  reef: { name: 'Drowned Lanterns', sky: ['#021226', '#042c4a', '#065a72', '#0a7f86'], far: '#06405a', mid: '#05334c', near: '#032338', top: '#ff8f7a', topHi: '#ffc6a8', body: '#2f6f7e', bodyLo: '#184450', bodyHi: '#4d98a0', edge: '#07202a', acc: '#6bffcf', acc2: '#ff7ac8', glow: '#7dffe0', dark: .42, fog: '#065a72', water: '#0c6a8c', music: 'reef' },
  clock: { name: 'The Haunted Hours', sky: ['#0b0a1a', '#1c1836', '#3a2a50', '#6a4458'], far: '#241d40', mid: '#1b1632', near: '#100d20', top: '#b8893c', topHi: '#f0cc74', body: '#4a3a4e', bodyLo: '#2a2032', bodyHi: '#665068', edge: '#120d1a', acc: '#8cff9a', acc2: '#ffb84d', glow: '#ffd98a', dark: .45, fog: '#3a2a50', water: '#3a6a5a', music: 'clock' },
  frost: { name: 'Shiverpeak', sky: ['#0a1e48', '#23579c', '#7ab8e8', '#e6f4ff'], far: '#9cc4e8', mid: '#6b9bd0', near: '#3f6ca8', top: '#ffffff', topHi: '#ffffff', body: '#6d8fc4', bodyLo: '#44609a', bodyHi: '#94b4e0', edge: '#1c2f5c', acc: '#7df0ff', acc2: '#ff9ad0', glow: '#d8f6ff', dark: .08, fog: '#e6f4ff', water: '#4a9cd8', music: 'frost' },
  void: { name: 'The Obsidian Throne', sky: ['#030108', '#0e0420', '#26083c', '#5a0f4a'], far: '#1c0830', mid: '#140524', near: '#0a0214', top: '#8a3cff', topHi: '#d29cff', body: '#221433', bodyLo: '#0f0818', bodyHi: '#3a2456', edge: '#050208', acc: '#ff3c7a', acc2: '#ffb03c', glow: '#c77dff', dark: .5, fog: '#3a0c40', water: '#5a1a7a', music: 'void' },
};
const WORLD_THEME = [null, 'vale', 'cave', 'sky', 'forge', 'reef', 'clock', 'frost', 'void'];
const WORLD_NAMES = [null, ...WORLD_THEME.slice(1).map(k => THEMES[k].name)];
const themeOf = W => { const a = areaAt(W, W.P.x); return THEMES[a.def.theme || W.L.def.theme] || THEMES.vale; };
const themeKey = W => { const a = areaAt(W, W.P.x); return a.def.theme || W.L.def.theme || 'vale'; };
// colour helpers
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
