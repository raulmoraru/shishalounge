import { create } from 'zustand';

export type CameraTarget = 'lounge' | 'laptop' | 'shisha' | 'poster' | 'moto';
export type AvatarState = 'idle' | 'inhaling' | 'exhaling' | 'speaking' | 'coughing';
export type ActiveModal = 'none' | 'cv-pdf' | 'laptop-mobile' | 'architecture';
export type LaptopTab = 'Experience' | 'Featured Projects' | 'Tech Stack';
export type ViewMode = '3d' | '2d';
export type Locale = 'en' | 'ro';
/** The animated 3D <-> 2D switch: `cover` wipes the overlay in, the view swaps underneath, `reveal` fades it out. */
export interface ViewTransition { to: ViewMode; phase: 'cover' | 'hold' | 'reveal'; x: number; y: number }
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
  /** Animated switch. `origin`: where the iris wipe starts (the clicked button); `focus`: fly to this object after entering 3D. */
  switchView: (to: ViewMode, opts?: { origin?: { x: number; y: number }; focus?: CameraTarget; tab?: LaptopTab }) => void;
  viewTransition: ViewTransition | null;
  /** True once the 3D scene's assets are in and it has rendered a few frames (reset when the canvas unmounts). */
  sceneReady: boolean;
  setSceneReady: (v: boolean) => void;
  /** 3D asset loading, mirrored from drei's useProgress inside the canvas (so the UI never imports three). */
  loadProgress: { progress: number; active: boolean };
}

const COVER_MS = 520, MIN_HOLD_MS = 650, REVEAL_MS = 620, MAX_WAIT_MS = 20000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  viewTransition: null,
  sceneReady: false,
  setSceneReady: (sceneReady) => set({ sceneReady }),
  loadProgress: { progress: 0, active: false },
  switchView: (to, opts = {}) => {
    const s = get();
    if (s.viewTransition || to === s.viewMode) return;
    const apply3dFocus = () => {
      if (opts.tab) get().setLaptopTab(opts.tab);
      if (opts.focus && opts.focus !== 'lounge') get().setCameraTarget(opts.focus);
    };
    if (reducedMotion()) { s.setViewMode(to); apply3dFocus(); return; }
    const x = opts.origin?.x ?? window.innerWidth / 2, y = opts.origin?.y ?? window.innerHeight / 2;
    set({ viewTransition: { to, phase: 'cover', x, y } });
    void (async () => {
      await wait(COVER_MS);
      const shown = Date.now();
      get().setViewMode(to); // swaps underneath the overlay (unmounts / mounts the canvas)
      set((st) => ({ viewTransition: st.viewTransition && { ...st.viewTransition, phase: 'hold' } }));
      if (to === '3d') {
        // hold until the room has actually rendered, so the reveal never shows a half-loaded scene
        await new Promise<void>((done) => {
          if (get().sceneReady) return done();
          const t = setTimeout(() => { un(); done(); }, MAX_WAIT_MS);
          const un = usePortfolioStore.subscribe((st) => { if (st.sceneReady) { clearTimeout(t); un(); done(); } });
        });
      }
      await wait(Math.max(0, MIN_HOLD_MS - (Date.now() - shown)));
      set((st) => ({ viewTransition: st.viewTransition && { ...st.viewTransition, phase: 'reveal' } }));
      await wait(REVEAL_MS);
      set({ viewTransition: null });
      if (to === '3d') apply3dFocus(); // the camera travels to the object once the view is clear
    })();
  },
}));
