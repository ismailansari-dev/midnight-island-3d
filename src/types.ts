export type AvatarId = 'alex' | 'maya' | 'girl_custom';

export type RelationshipMode = 'girlfriend' | 'boyfriend' | 'bestie';
export type BestieGender = 'female' | 'male';

export type AnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'sit'
  | 'dance'
  | 'wave'
  | 'hug';

export type QualityProfile = 'high' | 'balanced' | 'low';

export type ActiveMode =
  | 'title'
  | 'intro'
  | 'explore'
  | 'plaza_dance'
  | 'floor_dance'
  | 'pier_bench'
  | 'balloon_ride'
  | 'boat_ride'
  | 'campfire'
  | 'photo_booth'
  | 'quiz'
  | 'skywrite'
  | 'firework_show'
  | 'cinematic';

export interface PolaroidMemory {
  id: string;
  title: string;
  caption: string;
  dateLabel: string;
  theme: 'roses' | 'chai' | 'pier' | 'stars' | 'lanterns' | 'beach' | 'sunset' | 'fireworks';
  x: number;
  z: number;
  rotY: number;
  customImageUrl?: string;
}

export interface StarMemory {
  id: string;
  title: string;
  caption: string;
  x: number;
  z: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  avatar: AvatarId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  anim: AnimState;
  bubble?: string;
  bubbleAt?: number;
  speaking?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  name: string;
  text: string;
  emoji?: string;
  at: number;
  isSelf?: boolean;
}

export interface InteractableDef {
  id: string;
  label: string;
  shortLabel: string;
  icon: 'memory' | 'dance' | 'balloon' | 'boat' | 'fire' | 'quiz' | 'chai' | 'photo' | 'draw' | 'lantern' | 'pop' | 'firework' | 'star' | 'countdown' | 'seat' | 'letter';
  x: number;
  z: number;
  radius: number;
  refId?: string;
}

export interface ColliderCircle {
  x: number;
  z: number;
  r: number;
}

export interface FireworkBurst {
  id: number;
  x: number;
  y: number;
  z: number;
  color: string;
  shape: 'sphere' | 'heart' | 'ring';
  bornAt: number;
}

export interface SkyLantern {
  id: number;
  x: number;
  y: number;
  z: number;
  driftX: number;
  driftZ: number;
  speed: number;
  phase: number;
  wishText?: string;
  author?: string;
  roomId?: string;
}

export interface HeartParticle {
  id: number;
  x: number;
  y: number;
  z: number;
  bornAt: number;
}

export interface SkyStroke {
  points: [number, number][]; // normalized [-1, 1] x [-1, 1]
}
