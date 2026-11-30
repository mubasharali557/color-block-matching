import type {
  AchievementRecord,
  AvatarId,
  PlayerProgress,
  UserAccount,
  WalletTransaction,
} from '../game/types';

export interface AuthSessionResponse {
  user: UserAccount;
  playerData: PlayerProgress;
  transactions: WalletTransaction[];
}

export interface SyncGameResponse {
  playerData: PlayerProgress;
  transactions: WalletTransaction[];
  newlyUnlockedAchievements: AchievementRecord[];
  leveledUp: boolean;
  newLevel: number;
}

export interface PurchaseResponse {
  playerData: PlayerProgress;
  transactions: WalletTransaction[];
  newlyUnlockedAchievements?: AchievementRecord[];
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const apiClient = {
  getMe() {
    return requestJson<AuthSessionResponse>('/api/auth/me');
  },
  register(payload: { name: string; email: string; password: string; avatarId: AvatarId }) {
    return requestJson<AuthSessionResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return requestJson<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  updateProfile(payload: { name: string; username: string; avatarId: AvatarId }) {
    return requestJson<{ user: UserAccount }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  syncGame(payload: {
    currentScore: number;
    xpEarned: number;
    coinsEarned: number;
    linesClearedDelta?: number;
    hammersDelta?: number;
    refreshesDelta?: number;
    gameEnded?: boolean;
  }) {
    return requestJson<SyncGameResponse>('/api/game/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  claimDaily() {
    return requestJson<PurchaseResponse>('/api/wallet/daily', { method: 'POST' });
  },
  topupCoins(bundleId: string) {
    return requestJson<PurchaseResponse>('/api/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ bundleId }),
    });
  },
  purchaseItem(category: 'consumable' | 'theme' | 'nut' | 'bolt', itemId: string) {
    return requestJson<PurchaseResponse>('/api/shop/purchase', {
      method: 'POST',
      body: JSON.stringify({ category, itemId }),
    });
  },
  equipItem(category: 'theme' | 'nut' | 'bolt', itemId: string) {
    return requestJson<{ playerData: PlayerProgress }>('/api/shop/equip', {
      method: 'POST',
      body: JSON.stringify({ category, itemId }),
    });
  },
  resetProgress() {
    return requestJson<{ playerData: PlayerProgress }>('/api/game/reset', {
      method: 'POST',
    });
  },
};

