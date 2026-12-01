import { create } from 'zustand';

export interface Timeline {
  id: string;
  userId: string;
  parentTimelineId?: string | null;
  splitPointPostId?: string | null;
  name?: string | null;
  colorCode: string;
  probabilityScore: number;
  vitalityScore: number;
  isArchived: boolean;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  posts?: Post[];
}

export interface Post {
  id: string;
  timelineId: string;
  userId: string;
  content: string;
  isDecisionPoint: boolean;
  decisionOptions?: string[] | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    username: string | null;
    avatar: string | null;
  };
  timeline?: {
    id: string;
    name: string | null;
    colorCode: string;
  };
  comments?: Comment[];
  reactions?: Reaction[];
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string | null;
    avatar: string | null;
  };
}

export interface Reaction {
  id: string;
  postId: string;
  userId: string;
  type: string;
  createdAt: string;
}

export type ViewMode = 'feed' | 'subway';

interface TimelineStore {
  // State
  timelines: Timeline[];
  activeTimelineId: string | null;
  posts: Post[];
  viewMode: ViewMode;
  selectedPost: Post | null;
  zoomLevel: number;
  panPosition: { x: number; y: number };
  isCreatingPost: boolean;
  isSplitting: boolean;

  // Actions
  setTimelines: (timelines: Timeline[]) => void;
  setActiveTimeline: (id: string) => void;
  addTimeline: (timeline: Timeline) => void;
  removeTimeline: (id: string) => void;
  setPosts: (posts: Post[]) => void;
  addPost: (post: Post) => void;
  updatePost: (id: string, post: Partial<Post>) => void;
  setViewMode: (mode: ViewMode) => void;
  selectPost: (post: Post | null) => void;
  setZoomLevel: (level: number) => void;
  setPanPosition: (position: { x: number; y: number }) => void;
  setIsCreatingPost: (creating: boolean) => void;
  setIsSplitting: (splitting: boolean) => void;
}

export const useTimelineStore = create<TimelineStore>((set) => ({
  timelines: [],
  activeTimelineId: null,
  posts: [],
  viewMode: 'feed',
  selectedPost: null,
  zoomLevel: 1,
  panPosition: { x: 0, y: 0 },
  isCreatingPost: false,
  isSplitting: false,

  setTimelines: (timelines) => set({ timelines }),
  setActiveTimeline: (id) => set({ activeTimelineId: id }),
  addTimeline: (timeline) => set((state) => ({
    timelines: [...state.timelines, timeline],
  })),
  removeTimeline: (id) => set((state) => ({
    timelines: state.timelines.filter((t) => t.id !== id),
  })),
  setPosts: (posts) => set({ posts }),
  addPost: (post) => set((state) => ({
    posts: [...state.posts, post],
  })),
  updatePost: (id, updates) => set((state) => ({
    posts: state.posts.map((p) => (p.id === id ? { ...p, ...updates } : p)),
  })),
  setViewMode: (mode) => set({ viewMode: mode }),
  selectPost: (post) => set({ selectedPost: post }),
  setZoomLevel: (level) => set({ zoomLevel: level }),
  setPanPosition: (position) => set({ panPosition: position }),
  setIsCreatingPost: (creating) => set({ isCreatingPost: creating }),
  setIsSplitting: (splitting) => set({ isSplitting: splitting }),
}));
