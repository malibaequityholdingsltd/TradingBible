import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext({ theme: 'dark', setTheme: () => {}, toggleTheme: () => {} });

const STORAGE_KEY = 'tb-theme';

function getSavedTheme() {
    if (typeof window === 'undefined') return null;
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) { /* ignore */ }
    return null;
}

function getSystemTheme() {
    if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme() {
    // Appearance follows the OS until the member makes an explicit choice.
    return getSavedTheme() || getSystemTheme();
}

function applyThemeClass(theme) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
}

export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState(getInitialTheme);

    useEffect(() => { applyThemeClass(theme); }, [theme]);

    const setTheme = useCallback((next) => {
        setThemeState(next);
        try { window.localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignore */ }
    }, []);

    const toggleTheme = useCallback(() => {
        setThemeState((prev) => {
            const next = prev === 'dark' ? 'light' : 'dark';
            try { window.localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignore */ }
            return next;
        });
    }, []);

    // Until the member explicitly picks light or dark, keep following the
    // system appearance live (including macOS/iOS automatic day-night
    // switching). A saved preference always wins.
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia || getSavedTheme()) return undefined;
        const query = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (event) => setThemeState(event.matches ? 'dark' : 'light');
        if (query.addEventListener) query.addEventListener('change', onChange);
        else query.addListener(onChange);
        return () => {
            if (query.removeEventListener) query.removeEventListener('change', onChange);
            else query.removeListener(onChange);
        };
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}

export default useTheme;
