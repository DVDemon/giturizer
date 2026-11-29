import { create } from 'zustand';

export type ThemeName = 'light' | 'dark';

interface ThemeState {
    theme: ThemeName;
    toggle: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
    theme: 'light',
    toggle: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
}));
