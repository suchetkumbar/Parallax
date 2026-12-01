import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ViewMode } from './timelineStore';

export interface User {
  id: string;
  email: string;
  username: string | null;
  avatar: string | null;
  personalityProfile?: Record<string, unknown> | null;
  onboardingComplete: boolean;
  explorerScore: number;
  createdAt: string;
}

export interface UserPreferences {
  defaultViewMode: ViewMode;
  autoSplitDecisions: boolean;
  notificationSettings: {
    paradoxAlerts: boolean;
    timelineMilestones: boolean;
    friendActivity: boolean;
  };
  privacySettings: {
    showTimelinesPublicly: boolean;
    allowGhostMode: boolean;
  };
  visualSettings: {
    particleDensity: 'low' | 'medium' | 'high';
    glowIntensity: number;
    reducedMotion: boolean;
  };
}

interface UserStore {
  user: User | null;
  token: string | null;
  preferences: UserPreferences;
  explorerScore: number;

  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  incrementExplorerScore: (points: number) => void;
  logout: () => void;
}

const defaultPreferences: UserPreferences = {
  defaultViewMode: 'feed',
  autoSplitDecisions: false,
  notificationSettings: {
    paradoxAlerts: true,
    timelineMilestones: true,
    friendActivity: true,
  },
  privacySettings: {
    showTimelinesPublicly: false,
    allowGhostMode: true,
  },
  visualSettings: {
    particleDensity: 'medium',
    glowIntensity: 50,
    reducedMotion: false,
  },
};

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      preferences: defaultPreferences,
      explorerScore: 0,

      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      updatePreferences: (prefs) => set((state) => ({
        preferences: { ...state.preferences, ...prefs },
      })),
      incrementExplorerScore: (points) => set((state) => ({
        explorerScore: state.explorerScore + points,
      })),
      logout: () => set({
        user: null,
        token: null,
        explorerScore: 0,
      }),
    }),
    {
      name: 'user-storage',
    }
  )
);
