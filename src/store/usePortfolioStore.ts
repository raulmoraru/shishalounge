import { create } from 'zustand';

export type CameraTarget = 'lounge' | 'laptop' | 'shisha' | 'poster';
export type AvatarState = 'idle' | 'inhaling' | 'exhaling' | 'speaking' | 'coughing';
export type ActiveModal = 'none' | 'cv-pdf' | 'laptop-mobile' | 'architecture';
export type LaptopTab = 'Experience' | 'Featured Projects' | 'Tech Stack';
export type ViewMode = '3d' | '2d';
export type Locale = 'en' | 'ro';
export interface ChatMessage { id: string; role: 'user' | 'assistant'; content: string }

interface PortfolioState {
  cameraTarget: CameraTarget;
  setCameraTarget: (t: CameraTarget) => void;
  avatarState: AvatarState;
  setAvatarState: (s: AvatarState) => void;
  /** Manual smoke button: one click = a drag; a second click within 7s = a coughing fit. */
  smoke: () => void;
  isLaptopFlipped: boolean;
  laptopTab: LaptopTab;
  setLaptopTab: (t: LaptopTab) => void;
  activeModal: ActiveModal;
  setActiveModal: (m: ActiveModal) => void;
  messages: ChatMessage[];
  addMessage: (m: ChatMessage) => void;
  appendToMessage: (id: string, chunk: string) => void;
  clearMessages: () => void;
  isStreaming: boolean;
  setStreaming: (v: boolean) => void;
  /** HUD: hide the side cards (Snapshot + Conversation) for an unobstructed view of the room. */
  sideCardsCollapsed: boolean;
  toggleSideCards: () => void;
  /** Mobile only: the Snapshot card, opened from the top bar's Stats chip. */
  statsOpen: boolean;
  setStatsOpen: (v: boolean) => void;
  /** Bumped by Esc: the camera rig re-frames the current target, even after a manual orbit in the lounge. */
  viewNonce: number;
  resetView: () => void;
  /** 3D lounge (default on every screen size) or the 2D executive CV. In 2D the WebGL canvas is unmounted entirely. */
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  /** 2D view: the docked "Ask Raul's AI" drawer. */
  chatDrawerOpen: boolean;
  setChatDrawerOpen: (v: boolean) => void;
}

let seq = 0, clicks = 0, lastClick = 0;

export const usePortfolioStore = create<PortfolioState>()((set, get) => ({
  cameraTarget: 'lounge',
  setCameraTarget: (t) =>
    set((s) => {
      const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
      return {
        cameraTarget: t,
        isLaptopFlipped: t === 'laptop',
        activeModal: t === 'laptop' && mobile ? 'laptop-mobile' : s.activeModal === 'laptop-mobile' ? 'none' : s.activeModal,
      };
    }),
  avatarState: 'idle',
  setAvatarState: (avatarState) => set({ avatarState }),
  smoke: () => {
    if (get().isStreaming) return;
    const now = Date.now();
    clicks = now - lastClick < 7000 ? clicks + 1 : 1;
    lastClick = now;
    const my = ++seq;
    const step = (state: AvatarState, ms: number, next?: () => void) => {
      set({ avatarState: state });
      setTimeout(() => {
        if (seq !== my || get().isStreaming) return;
        if (next) next(); else set({ avatarState: 'idle' });
      }, ms);
    };
    if (clicks >= 2) { clicks = 0; step('coughing', 3000); }
    else step('inhaling', 2400, () => step('exhaling', 2600)); // hose already in hand: 0.65 s lift + 1.2 s at the lips
  },
  isLaptopFlipped: false,
  laptopTab: 'Experience',
  setLaptopTab: (laptopTab) => set({ laptopTab }),
  activeModal: 'none',
  setActiveModal: (activeModal) => set({ activeModal }),
  messages: [],
  addMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
  appendToMessage: (id, chunk) =>
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + chunk } : m)) })),
  clearMessages: () => set((s) => (s.isStreaming ? {} : { messages: [] })),
  isStreaming: false,
  setStreaming: (isStreaming) => set({ isStreaming }),
  sideCardsCollapsed: false,
  toggleSideCards: () => set((s) => ({ sideCardsCollapsed: !s.sideCardsCollapsed })),
  statsOpen: false,
  setStatsOpen: (statsOpen) => set({ statsOpen }),
  viewNonce: 0,
  resetView: () => set((s) => ({ cameraTarget: 'lounge', isLaptopFlipped: false, viewNonce: s.viewNonce + 1, activeModal: s.activeModal === 'laptop-mobile' ? 'none' : s.activeModal })),
  viewMode: '3d',
  // entering 3D always remounts the scene at the lounge framing; leaving it drops 3D-only UI state
  setViewMode: (viewMode) => set((s) => (viewMode === s.viewMode ? {} : {
    viewMode, cameraTarget: 'lounge', isLaptopFlipped: false, statsOpen: false, chatDrawerOpen: false,
    activeModal: s.activeModal === 'laptop-mobile' ? 'none' : s.activeModal,
  })),
  locale: 'en',
  setLocale: (locale) => set({ locale }),
  chatDrawerOpen: false,
  setChatDrawerOpen: (chatDrawerOpen) => set({ chatDrawerOpen }),
}));
