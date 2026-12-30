import { create } from 'zustand';

import { loadToken, saveToken } from '@/lib/token-storage';

interface AppState {
  token: string | null;
  sessionRestored: boolean;
  setToken: (token: string | null) => void;
  restoreSession: () => Promise<void>;
  reset: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  token: null,
  sessionRestored: false,
  setToken: (token) => {
    set({ token });
    void saveToken(token);
  },
  restoreSession: async () => {
    if (get().sessionRestored) return;
    const token = await loadToken();
    set({ token, sessionRestored: true });
  },
  reset: () => get().setToken(null),
}));
