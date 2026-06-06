import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

const STORAGE_KEY = 'app_general_settings';

export const defaultSettings = {
  language: 'vi',
  dateFormat: 'dd/mm/yyyy',
  currency: 'VND',
  theme: 'light',
  accentColor: 'blue',
  density: 'normal',
  sidebarCollapsed: false,
  showBreadcrumb: true,
  animationsEnabled: true,
  itemsPerPage: '20',
  autoRefresh: 'off',
};

const ACCENT_MAP = {
  blue:   { primary: '#1E56A0', hover: '#1a4a8a', light: '#eff6ff' },
  indigo: { primary: '#4f46e5', hover: '#4338ca', light: '#eef2ff' },
  green:  { primary: '#059669', hover: '#047857', light: '#ecfdf5' },
  rose:   { primary: '#e11d48', hover: '#be123c', light: '#fff1f2' },
  amber:  { primary: '#d97706', hover: '#b45309', light: '#fffbeb' },
};

/* ─── Apply all settings to the DOM ────────────────────────────── */
function applyToDOM(settings) {
  const root = document.documentElement;

  // 1. Theme
  let resolvedTheme = settings.theme;
  if (settings.theme === 'system') {
    resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', resolvedTheme);

  // 2. Density
  root.setAttribute('data-density', settings.density);

  // 3. Animations
  if (settings.animationsEnabled) {
    root.removeAttribute('data-no-animations');
  } else {
    root.setAttribute('data-no-animations', '');
  }

  // 4. Accent color – inject override <style>
  const accent = ACCENT_MAP[settings.accentColor] || ACCENT_MAP.blue;
  let styleEl = document.getElementById('app-accent-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'app-accent-style';
    document.head.appendChild(styleEl);
  }

  // Only override if NOT the default blue (avoid unnecessary specificity)
  if (settings.accentColor === 'blue') {
    styleEl.textContent = '';
    return;
  }

  styleEl.textContent = `
    .bg-\\[\\#1E56A0\\]                          { background-color: ${accent.primary} !important; }
    .text-\\[\\#1E56A0\\]                         { color: ${accent.primary} !important; }
    .border-\\[\\#1E56A0\\]                        { border-color: ${accent.primary} !important; }
    .ring-\\[\\#1E56A0\\]                          { --tw-ring-color: ${accent.primary} !important; }
    .focus\\:border-\\[\\#1E56A0\\]:focus           { border-color: ${accent.primary} !important; }
    .focus\\:ring-\\[\\#1E56A0\\]:focus             { --tw-ring-color: ${accent.primary} !important; }
    .hover\\:bg-blue-800:hover                    { background-color: ${accent.hover} !important; }
    .shadow-blue-200                             { --tw-shadow-color: ${accent.light}90 !important; }
    .bg-blue-50                                  { background-color: ${accent.light} !important; }
    .bg-blue-100                                 { background-color: ${accent.light} !important; }
    .text-blue-700                               { color: ${accent.primary} !important; }
    .text-blue-600                               { color: ${accent.primary} !important; }
    .bg-blue-600                                 { background-color: ${accent.primary} !important; }
    .from-blue-600                               { --tw-gradient-from: ${accent.primary} !important; }
    .to-blue-700                                 { --tw-gradient-to: ${accent.hover} !important; }
    .border-blue-200                             { border-color: ${accent.light} !important; }
    .hover\\:bg-blue-50:hover                     { background-color: ${accent.light} !important; }
    .hover\\:bg-blue-700:hover                    { background-color: ${accent.hover} !important; }
  `;
}

/* ─── Context ───────────────────────────────────────────────────── */
export const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [hasUnsaved, setHasUnsaved] = useState(false);
  const autoRefreshTimer = useRef(null);

  const setupAutoRefresh = (interval) => {
    clearInterval(autoRefreshTimer.current);
    if (interval !== 'off') {
      autoRefreshTimer.current = setInterval(() => {
        window.dispatchEvent(new CustomEvent('app:refresh'));
      }, parseInt(interval) * 1000);
    }
  };

  // Apply on mount from localStorage
  useEffect(() => {
    applyToDOM(settings);
    setupAutoRefresh(settings.autoRefresh);

    // Listen for system theme changes when using 'system' mode
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemTheme = () => {
      if (settings.theme === 'system') applyToDOM(settings);
    };
    mq.addEventListener('change', handleSystemTheme);
    return () => {
      mq.removeEventListener('change', handleSystemTheme);
      clearInterval(autoRefreshTimer.current);
    };
  }, []);

  // updateSetting: changes state AND applies to DOM immediately (live preview)
  const updateSetting = (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    setHasUnsaved(true);
    applyToDOM(next);
    if (key === 'autoRefresh') setupAutoRefresh(value);
  };

  // saveSettings: persists current settings to localStorage
  const saveSettings = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setHasUnsaved(false);
  };

  // resetSettings: revert to defaults everywhere
  const resetSettings = () => {
    setSettings(defaultSettings);
    localStorage.removeItem(STORAGE_KEY);
    setHasUnsaved(false);
    applyToDOM(defaultSettings);
    setupAutoRefresh(defaultSettings.autoRefresh);
  };

  return (
    <SettingsContext.Provider value={{ settings, hasUnsaved, updateSetting, saveSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};
