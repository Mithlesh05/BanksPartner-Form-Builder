export const THEME_PRESETS = [
  { id: 'partner', name: 'Partner', primary: '#123B68', accent: '#D71920', background: '#F4F6F9' },
  { id: 'navy', name: 'Navy', primary: '#0F3A6B', accent: '#1A5FAD', background: '#EEF3F8' },
  { id: 'red', name: 'Crimson', primary: '#B71C1C', accent: '#D71920', background: '#FBF4F4' },
  { id: 'teal', name: 'Teal', primary: '#0F766E', accent: '#0D9488', background: '#F0F7F6' },
  { id: 'green', name: 'Forest', primary: '#166534', accent: '#15803D', background: '#F2F7F3' },
  { id: 'purple', name: 'Royal', primary: '#5B21B6', accent: '#7C3AED', background: '#F6F3FB' },
  { id: 'slate', name: 'Slate', primary: '#334155', accent: '#0F172A', background: '#F4F5F7' },
  { id: 'gold', name: 'Gold', primary: '#92400E', accent: '#D97706', background: '#FBF7F0' },
];

export function defaultTheme() {
  return {
    preset: 'partner',
    primary: '#123B68',
    accent: '#D71920',
    background: '#F4F6F9',
    header: 'gradient',
    font: 'sans',
    headerImage: '',
  };
}

export function resolveTheme(theme) {
  return { ...defaultTheme(), ...(theme || {}) };
}

export function getThemeStyle(theme) {
  const t = resolveTheme(theme);
  const header =
    t.header === 'solid'
      ? t.primary
      : `linear-gradient(90deg, ${t.primary} 0%, ${t.primary} 62%, ${t.accent} 100%)`;
  const font =
    t.font === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : t.font === 'display'
        ? '"Palatino Linotype", Palatino, serif'
        : 'var(--font)';
  return {
    '--theme-primary': t.primary,
    '--theme-accent': t.accent,
    '--theme-bg': t.background,
    '--theme-header': header,
    '--theme-font': font,
  };
}
