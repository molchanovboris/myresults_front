import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'auth_token';

// SecureStore is unavailable on web.
const isWeb = Platform.OS === 'web';

// Writes run one after another so that a quick logout and login cannot be reordered.
let pendingWrite: Promise<void> = Promise.resolve();

function isExpired(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const { exp } = JSON.parse(atob(padded)) as { exp?: number };
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

async function writeToken(token: string | null) {
  if (isWeb) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    return;
  }
  if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export function saveToken(token: string | null) {
  pendingWrite = pendingWrite.then(() => writeToken(token)).catch(() => undefined);
  return pendingWrite;
}

export async function loadToken() {
  try {
    const token = isWeb ? localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY);
    if (token && isExpired(token)) {
      await saveToken(null);
      return null;
    }
    return token;
  } catch {
    return null;
  }
}
