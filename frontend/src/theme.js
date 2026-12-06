import { useEffect, useState } from 'react';

// The saved theme lives in the same place as the other preferences (see Settings)
export const PREFERENCES_KEY = 'flashlearn_preferences';

export const readStoredTheme = () => {
  try {
    return JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}').theme === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
};

// Runs once before the first screen is drawn, so the page never flashes the wrong colours
export const applyStoredTheme = () => applyTheme(readStoredTheme());

// Chart colours for each theme. Charts cannot read CSS variables reliably, so they get real colours here.
const CHART_LIGHT = {
  brand: '#7c5cfc', known: '#55b99b', review: '#f4b95c', notStudied: '#dcd8e9',
  axis: '#8e90a3', axisSoft: '#a2a4b2', grid: '#eceaf4', track: '#f4f2fb',
  tooltipBg: '#ffffff', tooltipBorder: '#e8e6f2', tooltipText: '#24253a',
};
const CHART_DARK = {
  brand: '#9a85ff', known: '#5fc7a6', review: '#f4b95c', notStudied: '#4a4566',
  axis: '#aaa6c0', axisSoft: '#8d899f', grid: '#37334a', track: '#2c283d',
  tooltipBg: '#211e2e', tooltipBorder: '#37334a', tooltipText: '#f1effa',
};

const currentTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

// Re-renders a chart whenever the theme changes, from any source
export const useChartColors = () => {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(currentTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme === 'dark' ? CHART_DARK : CHART_LIGHT;
};

// Tooltip styling that follows the theme (the default tooltip is always white)
export const tooltipProps = (colors) => ({
  contentStyle: {
    background: colors.tooltipBg,
    border: `1px solid ${colors.tooltipBorder}`,
    borderRadius: 12,
    boxShadow: '0 12px 30px rgba(40, 30, 80, .12)',
    color: colors.tooltipText,
  },
  labelStyle: { color: colors.tooltipText, fontWeight: 600 },
  itemStyle: { color: colors.tooltipText },
});
