import type {
  ActiveMode,
  AnimState,
  AvatarId,
  BestieGender,
  ChatMessage,
  FireworkBurst,
  HeartParticle,
  PolaroidMemory,
  QualityProfile,
  RelationshipMode,
  RemotePlayer,
  SkyLantern,
  SkyStroke,
  StarMemory,
} from '../types';
import { POLAROID_MEMORIES, STAR_MEMORIES } from '../world/layout';

import { create } from 'zustand';

export interface WorldStore {
  mode: ActiveMode;
  setMode: (m: ActiveMode) => void;

  // Profile
  playerId: string;
  playerName: string;
  partnerName: string;
  avatar: AvatarId;
  roomId: string;
  setProfile: (patch: Partial<{ playerName: string; partnerName: string; avatar: AvatarId; roomId: string }>) => void;

  // Companion toggle (shows friendly partner avatar when solo in room so couple experience shines!)
  showCompanion: boolean;
  setShowCompanion: (v: boolean) => void;

  // Relationship / Invite Theme Mode (drives entire UI theme, gender-filtered characters & ?mode= link!)
  relationshipMode: RelationshipMode;
  setRelationshipMode: (m: RelationshipMode) => void;
  bestieGender: BestieGender | null;
  setBestieGender: (g: BestieGender | null) => void;

  // Custom room dance song (persisted per roomId in IndexedDB!)
  roomSongUrl: string | null;
  roomSongName: string | null;
  setRoomSong: (url: string | null, name: string | null) => void;

  // Audio & quality
  muted: boolean;
  toggleMute: () => void;
  quality: QualityProfile;
  setQuality: (q: QualityProfile) => void;

  // Player live transform (read by minimap, camera, multiplayer without rerendering scene)
  playerPos: [number, number, number];
  playerRotY: number;
  playerAnim: AnimState;
  setPlayerTransform: (x: number, y: number, z: number, rotY: number, anim: AnimState) => void;

  // Local speech bubble
  localBubble: string;
  localBubbleAt: number;
  setLocalBubble: (text: string) => void;

  // Controls
  joystickVec: [number, number];
  setJoystickVec: (x: number, y: number) => void;
  jumpRequested: number;
  requestJump: () => void;
  cameraYawOffset: number;
  cameraPitchOffset: number;
  cameraZoom: number;
  orbitCamera: (dyaw: number, dpitch: number) => void;
  zoomCamera: (delta: number) => void;

  // Interactions & Progress
  nearbyPrompt: { id: string; label: string; icon: string; refId?: string } | null;
  setNearbyPrompt: (p: WorldStore['nearbyPrompt']) => void;
  viewedMemories: string[];
  markMemoryViewed: (id: string) => void;
  foundStars: string[];
  markStarFound: (id: string) => void;
  ridesTried: string[];
  markRideTried: (id: string) => void;
  activitiesDone: string[];
  markActivityDone: (id: string) => void;

  // Popups / Panels
  openPolaroid: PolaroidMemory | null;
  setOpenPolaroid: (m: PolaroidMemory | null) => void;
  openStar: StarMemory | null;
  setOpenStar: (s: StarMemory | null) => void;
  polaroidCustomImages: Record<string, string>;
  setPolaroidCustomImage: (id: string, url: string) => void;
  memories: PolaroidMemory[];
  stars: StarMemory[];

  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;
  inviteOpen: boolean;
  setInviteOpen: (v: boolean) => void;
  voiceOpen: boolean;
  setVoiceOpen: (v: boolean) => void;
  promiseOpen: boolean;
  setPromiseOpen: (v: boolean) => void;
  burnOpen: boolean;
  setBurnOpen: (v: boolean) => void;
  burnActiveAt: number;
  triggerBurnEmber: () => void;
  pierLetterOpen: boolean;
  setPierLetterOpen: (v: boolean) => void;
  midnightMessageOpen: boolean;
  setMidnightMessageOpen: (v: boolean) => void;
  pierLetterText: string;
  midnightMessageText: string;
  setLetters: (patch: Partial<{ pierLetterText: string; midnightMessageText: string }>) => void;
  starBadge: string;
  setStarBadge: (s: string) => void;
  zoneBanner: string;
  setZoneBanner: (s: string) => void;
  introElapsed: number;
  startIntro: () => void;
  tickIntro: (dt: number) => void;
  plazaDanceElapsed: number;
  tickPlazaDance: (dt: number) => void;
  skyReveal: number;
  triggerSkyReveal: () => void;
  tickSkyReveal: (dt: number) => void;
  flashAlpha: number;
  triggerPhotoFlash: () => void;
  capturedPhoto: string | null;
  setCapturedPhoto: (url: string | null) => void;

  // Wish balloons
  wishBalloonsPopped: number[];
  popWishBalloon: (idx: number) => void;
  resetWishBalloons: () => void;

  // Quiz
  quizIndex: number;
  quizVotes: Record<number, 'player' | 'partner'>;
  answerQuiz: (idx: number, choice: 'player' | 'partner') => void;
  resetQuiz: () => void;

  // Dynamic 3D VFX
  fireworks: FireworkBurst[];
  spawnFirework: (x?: number, y?: number, z?: number, shape?: FireworkBurst['shape']) => void;
  clearOldFireworks: () => void;

  lanterns: SkyLantern[];
  spawnLantern: (x?: number, y?: number, z?: number, wishText?: string, author?: string) => void;
  activeWishLantern: SkyLantern | null;
  openWishLantern: (l: SkyLantern | null) => void;

  hearts: HeartParticle[];
  spawnHeartBurst: (x: number, y: number, z: number, count?: number) => void;

  skyStrokes: SkyStroke[];
  addSkyStroke: (points: [number, number][]) => void;
  clearSkyStrokes: () => void;

  // Subtitle line
  subtitle: string;
  setSubtitle: (text: string) => void;

  // Midnight Countdown & Cinematic
  countdownActive: boolean;
  countdownElapsed: number;
  startCountdown: () => void;
  stopCountdown: () => void;
  tickCountdown: (dt: number) => void;

  cinematicElapsed: number;
  startCinematic: () => void;
  stopCinematic: () => void;
  tickCinematic: (dt: number) => void;

  // Multiplayer
  mpStatus: 'disconnected' | 'connecting' | 'connected' | 'offline';
  setMpStatus: (s: WorldStore['mpStatus']) => void;
  remotePlayers: Record<string, RemotePlayer>;
  setRemotePlayers: (list: RemotePlayer[]) => void;
  upsertRemotePlayer: (p: RemotePlayer) => void;
  patchRemotePlayer: (id: string, patch: Partial<RemotePlayer>) => void;
  removeRemotePlayer: (id: string) => void;

  messages: ChatMessage[];
  addMessage: (m: ChatMessage) => void;

  // Voice
  micActive: boolean;
  micMuted: boolean;
  micLevel: number;
  voiceError: string;
  setVoiceState: (patch: Partial<{ micActive: boolean; micMuted: boolean; micLevel: number; voiceError: string }>) => void;

  // External action trigger (teleport/walk helpers)
  teleportRequest: { x: number; z: number; rotY?: number; seq: number } | null;
  requestTeleport: (x: number, z: number, rotY?: number) => void;
}

const randomId = () => `p_${Math.random().toString(36).slice(2, 10)}`;
let vfxSeq = 1;

const FIREWORK_COLORS = ['#FF79A8', '#FFE07D', '#7CE8FF', '#C49BFF', '#FF9F6E', '#FFFFFF'];

export const useWorldStore = create<WorldStore>((set, get) => ({
  mode: 'title',
  setMode: (mode) => set({ mode }),

  playerId: randomId(),
  playerName: 'Alex',
  partnerName: 'Maya',
  avatar: 'alex',
  roomId: 'midnight-1',
  setProfile: (patch) => set((s) => ({ ...s, ...patch })),

  showCompanion: false,
  setShowCompanion: (showCompanion) => set({ showCompanion }),

  relationshipMode: 'girlfriend',
  setRelationshipMode: (relationshipMode) => {
    try {
      document.documentElement.dataset.theme = relationshipMode;
    } catch { /* ignore */ }
    set((s) => {
      // Strictly enforce allowed character gender per category!
      if (relationshipMode === 'girlfriend') {
        const nextAvatar = s.avatar === 'alex' ? 'maya' : s.avatar;
        return { relationshipMode, avatar: nextAvatar, bestieGender: null };
      }
      if (relationshipMode === 'boyfriend') {
        return { relationshipMode, avatar: 'alex', bestieGender: null };
      }
      // Bestie: keep current bestieGender if already chosen; otherwise prompt Female/Male step
      return { relationshipMode };
    });
  },
  bestieGender: null,
  setBestieGender: (bestieGender) =>
    set((s) => {
      if (bestieGender === 'male') return { bestieGender, avatar: 'alex' };
      if (bestieGender === 'female') return { bestieGender, avatar: s.avatar === 'alex' ? 'maya' : s.avatar };
      return { bestieGender };
    }),

  roomSongUrl: null,
  roomSongName: null,
  setRoomSong: (roomSongUrl, roomSongName) => set({ roomSongUrl, roomSongName }),

  muted: false,
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  quality: 'high',
  setQuality: (quality) => set({ quality }),

  playerPos: [-0.46, 0.34, 18.8],
  playerRotY: Math.PI,
  playerAnim: 'idle',
  setPlayerTransform: (x, y, z, rotY, anim) =>
    set({ playerPos: [x, y, z], playerRotY: rotY, playerAnim: anim }),

  localBubble: '',
  localBubbleAt: 0,
  setLocalBubble: (text) => set({ localBubble: text, localBubbleAt: Date.now() }),

  joystickVec: [0, 0],
  setJoystickVec: (x, y) => set({ joystickVec: [x, y] }),
  jumpRequested: 0,
  requestJump: () => set((s) => ({ jumpRequested: s.jumpRequested + 1 })),
  cameraYawOffset: 0,
  cameraPitchOffset: 0.25,
  cameraZoom: 8.8,
  orbitCamera: (dyaw, dpitch) =>
    set((s) => ({
      // Full unrestricted 360° horizontal yaw + smooth upward sky look (-79°) to downward (+77°)
      cameraYawOffset: s.cameraYawOffset + dyaw,
      cameraPitchOffset: Math.max(-1.38, Math.min(1.35, s.cameraPitchOffset + dpitch)),
    })),
  zoomCamera: (delta) =>
    set((s) => ({ cameraZoom: Math.max(4.2, Math.min(18.0, s.cameraZoom + delta)) })),

  nearbyPrompt: null,
  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),
  viewedMemories: [],
  markMemoryViewed: (id) =>
    set((s) => (s.viewedMemories.includes(id) ? s : { viewedMemories: [...s.viewedMemories, id] })),
  foundStars: [],
  markStarFound: (id) =>
    set((s) => (s.foundStars.includes(id) ? s : { foundStars: [...s.foundStars, id] })),
  ridesTried: [],
  markRideTried: (id) =>
    set((s) => (s.ridesTried.includes(id) ? s : { ridesTried: [...s.ridesTried, id] })),
  activitiesDone: [],
  markActivityDone: (id) =>
    set((s) => (s.activitiesDone.includes(id) ? s : { activitiesDone: [...s.activitiesDone, id] })),

  openPolaroid: null,
  setOpenPolaroid: (openPolaroid) => set({ openPolaroid }),
  openStar: null,
  setOpenStar: (openStar) => set({ openStar }),
  polaroidCustomImages: (() => {
    try {
      const raw = localStorage.getItem('midnight-polaroid-images-v1');
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  })(),
  setPolaroidCustomImage: (id, url) =>
    set((s) => {
      const next = { ...s.polaroidCustomImages, [id]: url };
      try {
        localStorage.setItem('midnight-polaroid-images-v1', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors cleanly
      }
      return { polaroidCustomImages: next };
    }),
  memories: POLAROID_MEMORIES,
  stars: STAR_MEMORIES,

  chatOpen: false,
  setChatOpen: (chatOpen) => set({ chatOpen }),
  settingsOpen: false,
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  inviteOpen: false,
  setInviteOpen: (inviteOpen) => set({ inviteOpen }),
  voiceOpen: false,
  setVoiceOpen: (voiceOpen) => set({ voiceOpen }),
  promiseOpen: false,
  setPromiseOpen: (promiseOpen) => set({ promiseOpen }),
  burnOpen: false,
  setBurnOpen: (burnOpen) => set({ burnOpen }),
  burnActiveAt: 0,
  triggerBurnEmber: () => set({ burnActiveAt: performance.now() / 1000 }),
  pierLetterOpen: false,
  setPierLetterOpen: (pierLetterOpen) => set({ pierLetterOpen }),
  midnightMessageOpen: false,
  setMidnightMessageOpen: (midnightMessageOpen) => set({ midnightMessageOpen }),
  pierLetterText: 'No matter how fast the year moves, I always want a quiet bench by the water with you. Here is to every laugh, every chai glass, and every midnight ahead.',
  midnightMessageText: 'Happy New Year 2027! Thank you for being my favorite part of every single day. Whatever this year brings, I want to walk into it hand-in-hand with you.',
  setLetters: (patch) => set((s) => ({ ...s, ...patch })),
  starBadge: 'Found one!',
  setStarBadge: (starBadge) => set({ starBadge }),
  zoneBanner: '',
  setZoneBanner: (zoneBanner) => set({ zoneBanner }),
  introElapsed: 0,
  startIntro: () => set({ mode: 'intro', introElapsed: 0, zoneBanner: '' }),
  tickIntro: (dt) =>
    set((s) => {
      if (s.mode !== 'intro') return s;
      const next = s.introElapsed + dt;
      if (next >= 8.2) {
        return {
          mode: 'explore',
          introElapsed: 0,
          zoneBanner: '',
          subtitle: `${s.playerName}: "It's the last night of 2026, ${s.partnerName}. I saved it for us."`,
        };
      }
      return { introElapsed: next };
    }),
  plazaDanceElapsed: 0,
  tickPlazaDance: (dt) =>
    set((s) => {
      if (s.mode !== 'plaza_dance') return s.plazaDanceElapsed === 0 ? s : { plazaDanceElapsed: 0 };
      return { plazaDanceElapsed: s.plazaDanceElapsed + dt };
    }),
  skyReveal: 1,
  triggerSkyReveal: () => set({ skyReveal: 0 }),
  tickSkyReveal: (dt) =>
    set((s) => (s.skyReveal < 1 ? { skyReveal: Math.min(1, s.skyReveal + dt * 0.42) } : s)),
  flashAlpha: 0,
  triggerPhotoFlash: () => {
    set({ flashAlpha: 0.95 });
    setTimeout(() => set({ flashAlpha: 0 }), 360);
  },
  capturedPhoto: null,
  setCapturedPhoto: (capturedPhoto) => set({ capturedPhoto }),

  wishBalloonsPopped: [],
  popWishBalloon: (idx) =>
    set((s) =>
      s.wishBalloonsPopped.includes(idx)
        ? s
        : { wishBalloonsPopped: [...s.wishBalloonsPopped, idx] },
    ),
  resetWishBalloons: () => set({ wishBalloonsPopped: [] }),

  quizIndex: 0,
  quizVotes: {},
  answerQuiz: (idx, choice) =>
    set((s) => ({
      quizVotes: { ...s.quizVotes, [idx]: choice },
      quizIndex: Math.min(4, idx + 1),
    })),
  resetQuiz: () => set({ quizIndex: 0, quizVotes: {} }),

  fireworks: [],
  spawnFirework: (x, y, z, shape) =>
    set((s) => {
      const now = performance.now() / 1000;
      const fx = x ?? (Math.random() - 0.5) * 26;
      const fy = y ?? 11 + Math.random() * 8;
      const fz = z ?? -6 + (Math.random() - 0.5) * 14;
      const burst: FireworkBurst = {
        id: vfxSeq++,
        x: fx,
        y: fy,
        z: fz,
        color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
        shape: shape ?? (Math.random() > 0.65 ? 'heart' : Math.random() > 0.45 ? 'ring' : 'sphere'),
        bornAt: now,
      };
      return { fireworks: [...s.fireworks.slice(-14), burst] };
    }),
  clearOldFireworks: () =>
    set((s) => {
      const now = performance.now() / 1000;
      const next = s.fireworks.filter((f) => now - f.bornAt < 2.8);
      return next.length === s.fireworks.length ? s : { fireworks: next };
    }),

  lanterns: [
    { id: 9001, x: -24, y: 11.5, z: -2, driftX: 0.14, driftZ: -0.06, speed: 0.18, phase: 0.4, wishText: 'Here is to endless laughter and calm nights ahead.', author: 'Alex' },
    { id: 9002, x: -12.5, y: 14.5, z: -15, driftX: 0.10, driftZ: 0.08, speed: 0.15, phase: 1.9, wishText: 'One big trip together this year!', author: 'Maya' },
    { id: 9003, x: 6.2, y: 16.5, z: -14, driftX: 0.12, driftZ: -0.08, speed: 0.19, phase: 4.5, wishText: 'Never forget how magical tonight felt.', author: 'Alex' },
    { id: 9004, x: 18, y: 10.5, z: -6, driftX: -0.10, driftZ: 0.06, speed: 0.17, phase: 2.3, wishText: 'Good health, bright mornings, and fearless dreams.', author: 'Maya' },
    { id: 9005, x: -14, y: 6.5, z: 7, driftX: 0.09, driftZ: -0.09, speed: 0.16, phase: 0.9, wishText: 'Always make time for the people who matter most.', author: 'Alex' },
    { id: 9006, x: 15, y: 7.0, z: 5, driftX: -0.11, driftZ: -0.07, speed: 0.14, phase: 3.8, wishText: 'May every quiet wish turn into a bright reality.', author: 'Maya' },
  ],
  activeWishLantern: null,
  openWishLantern: (activeWishLantern) => set({ activeWishLantern }),
  spawnLantern: (x, y, z, wishText, author) =>
    set((s) => {
      const next: SkyLantern = {
        id: vfxSeq++,
        x: x ?? 16.2 + (Math.random() - 0.5) * 1.2,
        y: y ?? 1.8,
        z: z ?? -1.8 + (Math.random() - 0.5) * 1.2,
        driftX: (Math.random() - 0.5) * 0.55,
        driftZ: (Math.random() - 0.5) * 0.45,
        speed: 0.7 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        wishText: wishText?.trim() || 'Wishing you a joyful, bright New Year!',
        author: author || s.playerName,
        roomId: s.roomId,
      };
      const updated = [...s.lanterns.slice(-18), next];
      try {
        localStorage.setItem(`midnight-room-lanterns-${s.roomId}`, JSON.stringify(updated));
      } catch { /* ignore */ }
      return { lanterns: updated };
    }),

  hearts: [],
  spawnHeartBurst: (x, y, z, count = 6) =>
    set((s) => {
      const now = performance.now() / 1000;
      const items: HeartParticle[] = [];
      for (let i = 0; i < count; i++) {
        items.push({
          id: vfxSeq++,
          x: x + (Math.random() - 0.5) * 1.8,
          y: y + Math.random() * 0.8,
          z: z + (Math.random() - 0.5) * 1.4,
          bornAt: now - i * 0.08,
        });
      }
      return { hearts: [...s.hearts.filter((h) => now - h.bornAt < 3.5).slice(-28), ...items] };
    }),

  // Starts empty — whenever a new drawing is saved, it replaces the previous one!
  skyStrokes: [],
  addSkyStroke: (points) => set({ skyStrokes: [{ points }], skyReveal: 0 }),
  clearSkyStrokes: () => set({ skyStrokes: [] }),

  subtitle: '',
  setSubtitle: (subtitle) => set({ subtitle }),

  countdownActive: false,
  countdownElapsed: 0,
  startCountdown: () => {
    set({
      countdownActive: true,
      countdownElapsed: 0,
      subtitle: 'Make a wish together as midnight strikes...',
    });
    get().markActivityDone('countdown');
  },
  stopCountdown: () => set({ countdownActive: false, countdownElapsed: 0, subtitle: '' }),
  tickCountdown: (dt) =>
    set((s) => {
      if (!s.countdownActive) return s;
      const prev = s.countdownElapsed;
      const next = prev + dt;
      // Open "First message of the year" right after the heart & names glow under fireworks!
      if (prev < 16.5 && next >= 16.5 && !s.midnightMessageOpen) {
        return { countdownElapsed: next, midnightMessageOpen: true };
      }
      if (next > 24.5) {
        return { countdownActive: false, countdownElapsed: 0, subtitle: '' };
      }
      return { countdownElapsed: next };
    }),

  cinematicElapsed: 0,
  startCinematic: () =>
    set({
      mode: 'cinematic',
      cinematicElapsed: 0,
      chatOpen: false,
      settingsOpen: false,
      inviteOpen: false,
      voiceOpen: false,
      openPolaroid: null,
      openStar: null,
    }),
  stopCinematic: () =>
    set({
      mode: 'explore',
      cinematicElapsed: 0,
      subtitle: '',
      countdownActive: false,
    }),
  tickCinematic: (dt) =>
    set((s) => {
      if (s.mode !== 'cinematic') return s;
      const next = s.cinematicElapsed + dt;
      if (next > 30.8) return { cinematicElapsed: 0 };
      return { cinematicElapsed: next };
    }),

  mpStatus: 'disconnected',
  setMpStatus: (mpStatus) => set({ mpStatus }),
  remotePlayers: {},
  setRemotePlayers: (list) => {
    const map: Record<string, RemotePlayer> = {};
    for (const p of list) map[p.id] = p;
    set({ remotePlayers: map });
  },
  upsertRemotePlayer: (p) =>
    set((s) => ({ remotePlayers: { ...s.remotePlayers, [p.id]: p } })),
  patchRemotePlayer: (id, patch) =>
    set((s) => {
      const prev = s.remotePlayers[id];
      if (!prev) return s;
      return { remotePlayers: { ...s.remotePlayers, [id]: { ...prev, ...patch } } };
    }),
  removeRemotePlayer: (id) =>
    set((s) => {
      const next = { ...s.remotePlayers };
      delete next[id];
      return { remotePlayers: next };
    }),

  messages: [],
  addMessage: (m) => set((s) => ({ messages: [...s.messages.slice(-59), m] })),

  micActive: false,
  micMuted: true,
  micLevel: 0,
  voiceError: '',
  setVoiceState: (patch) => set((s) => ({ ...s, ...patch })),

  teleportRequest: null,
  requestTeleport: (x, z, rotY) =>
    set((s) => ({ teleportRequest: { x, z, rotY, seq: (s.teleportRequest?.seq ?? 0) + 1 } })),
}));
