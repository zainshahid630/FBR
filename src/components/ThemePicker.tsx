// src/components/ThemePicker.tsx
'use client';
import React, { useEffect, useState } from 'react';

type Theme = {
  background: string;
  foreground: string;
  primary: string;
  secondary: string;
};

export default function ThemePicker() {
  const [theme, setTheme] = useState<Theme>({
    background: '#0f172a',
    foreground: '#f1f5f9',
    primary: '#818cf8',
    secondary: '#2dd4bf',
  });

  // Load theme from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('user-theme');
    if (stored) setTheme(JSON.parse(stored));
    applyTheme(JSON.parse(stored) || theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyTheme(t: Theme) {
    Object.entries(t).forEach(([key, value]) => {
      document.documentElement.style.setProperty(`--${key}`, value);
    });
  
    // Also update card and input backgrounds dynamically
    document.documentElement.style.setProperty(`--card-bg`, t.background);
    document.documentElement.style.setProperty(`--input-bg`, t.background);
  }
  

  function handleChange(key: keyof Theme, value: string) {
    const newTheme = { ...theme, [key]: value };
    setTheme(newTheme);
    applyTheme(newTheme);
    localStorage.setItem('user-theme', JSON.stringify(newTheme));
  }

  return (
    <div className="p-4 bg-[var(--card-bg)] rounded shadow space-y-3">
      <h2 className="text-lg font-semibold">Customize Theme</h2>
      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col">
          Background
          <input type="color" value={theme.background} onChange={e => handleChange('background', e.target.value)} />
        </label>
        <label className="flex flex-col">
          Foreground
          <input type="color" value={theme.foreground} onChange={e => handleChange('foreground', e.target.value)} />
        </label>
        <label className="flex flex-col">
          Primary
          <input type="color" value={theme.primary} onChange={e => handleChange('primary', e.target.value)} />
        </label>
        <label className="flex flex-col">
          Secondary
          <input type="color" value={theme.secondary} onChange={e => handleChange('secondary', e.target.value)} />
        </label>
      </div>
    </div>
  );
}
