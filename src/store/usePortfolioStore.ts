import { create } from 'zustand';

export type CameraTarget = 'lounge' | 'laptop' | 'shisha' | 'poster';
export type AvatarState = 'idle' | 'inhaling' | 'exhaling' | 'speaking' | 'coughing';
export type ActiveModal = 'none' | 'cv-pdf' | 'laptop-mobile' | 'architecture';
export type LaptopTab = 'Experience' | 'Featured Projects' | 'Tech Stack';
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
  isStreaming: boolean;
  setStreaming: (v: boolean) => void;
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
    else step('inhaling', 3400, () => step('exhaling', 2600));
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
  isStreaming: false,
  setStreaming: (isStreaming) => set({ isStreaming }),
}));
