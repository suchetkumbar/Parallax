import { create } from 'zustand';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  duration?: number;
}

interface UIStore {
  isLoading: boolean;
  activeModal: string | null;
  notifications: Notification[];
  theme: 'dark' | 'light';

  setLoading: (loading: boolean) => void;
  openModal: (modal: string) => void;
  closeModal: () => void;
  addNotification: (notif: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  toggleTheme: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  isLoading: false,
  activeModal: null,
  notifications: [],
  theme: 'dark',

  setLoading: (loading) => set({ isLoading: loading }),
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
  addNotification: (notif) => set((state) => ({
    notifications: [
      ...state.notifications,
      { ...notif, id: Date.now().toString() },
    ],
  })),
  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter((n) => n.id !== id),
  })),
  toggleTheme: () => set((state) => ({
    theme: state.theme === 'dark' ? 'light' : 'dark',
  })),
}));
