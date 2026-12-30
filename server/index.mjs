import { WebSocketServer } from 'ws';
import http from 'node:http';

const PORT = Number(process.env.WS_PORT || 5195);
const MAX_ROOM_SIZE = 12;
const MAX_COORD = 65;

const rooms = new Map();

function sanitizeText(text, maxLen = 140) {
  if (typeof text !== 'string') return '';
  return text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function clamp(v, min, max) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0;
}

function getRoom(roomId) {
  const clean = sanitizeText(roomId, 32).toLowerCase().replace(/[^a-z0-9-_]/g, '') || 'midnight-1';
  if (!rooms.has(clean)) {
    rooms.set(clean, {
      players: new Map(),
      quizAnswers: {},
    });
  }
  return { id: clean, room: rooms.get(clean) };
}

function broadcast(room, payload, exceptId = null) {
  const raw = JSON.stringify(payload);
  for (const [pid, p] of room.players.entries()) {
    if (pid === exceptId) continue;
    if (p.ws.readyState === 1) {
      p.ws.send(raw);
    }
  }
}

function serializePlayer(p) {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    x: p.x,
    y: p.y,
    z: p.z,
    rotY: p.rotY,
    anim: p.anim,
    bubble: p.bubble,
    bubbleAt: p.bubbleAt,
    speaking: p.speaking,
  };
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(
    JSON.stringify({
      status: 'ok',
      service: 'midnight-island-multiplayer',
      rooms: rooms.size,
      players: Array.from(rooms.values()).reduce((sum, r) => sum + r.players.size, 0),
    }),
  );
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  let currentRoomId = null;
  let currentRoom = null;
  let playerId = null;

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join') {
      const { id, room } = getRoom(msg.roomId || 'midnight-1');
      if (room.players.size >= MAX_ROOM_SIZE) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full (max 12 players).' }));
        return;
      }
      if (currentRoom && playerId) {
        currentRoom.players.delete(playerId);
        broadcast(currentRoom, { type: 'leave', id: playerId });
      }
      playerId = sanitizeText(msg.id, 36) || `p_${Math.random().toString(36).slice(2, 10)}`;
      currentRoomId = id;
      currentRoom = room;
      const p = {
        ws,
        id: playerId,
        name: sanitizeText(msg.name, 20) || 'Guest',
        avatar: msg.avatar === 'maya' ? 'maya' : 'alex',
        x: clamp(msg.x, -MAX_COORD, MAX_COORD),
        y: clamp(msg.y, -5, 40),
        z: clamp(msg.z, -MAX_COORD, MAX_COORD),
        rotY: clamp(msg.rotY, -Math.PI * 4, Math.PI * 4),
        anim: 'idle',
        bubble: '',
        bubbleAt: 0,
        speaking: false,
      };
      room.players.set(playerId, p);

      ws.send(
        JSON.stringify({
          type: 'welcome',
          roomId: id,
          id: playerId,
          players: Array.from(room.players.values()).map(serializePlayer),
        }),
      );
      broadcast(room, { type: 'join', player: serializePlayer(p) }, playerId);
      return;
    }

    if (!currentRoom || !playerId) return;
    const p = currentRoom.players.get(playerId);
    if (!p) return;

    switch (msg.type) {
      case 'state': {
        p.x = clamp(msg.x, -MAX_COORD, MAX_COORD);
        p.y = clamp(msg.y, -5, 45);
        p.z = clamp(msg.z, -MAX_COORD, MAX_COORD);
        p.rotY = clamp(msg.rotY, -Math.PI * 4, Math.PI * 4);
        const allowedAnims = new Set(['idle', 'walk', 'run', 'jump', 'sit', 'dance', 'wave', 'hug']);
        p.anim = allowedAnims.has(msg.anim) ? msg.anim : 'idle';
        p.speaking = Boolean(msg.speaking);
        broadcast(
          currentRoom,
          {
            type: 'state',
            id: playerId,
            x: p.x,
            y: p.y,
            z: p.z,
            rotY: p.rotY,
            anim: p.anim,
            speaking: p.speaking,
          },
          playerId,
        );
        break;
      }
      case 'profile': {
        if (typeof msg.name === 'string') p.name = sanitizeText(msg.name, 20) || p.name;
        if (msg.avatar === 'alex' || msg.avatar === 'maya') p.avatar = msg.avatar;
        broadcast(currentRoom, { type: 'profile', id: playerId, name: p.name, avatar: p.avatar }, playerId);
        break;
      }
      case 'chat': {
        const text = sanitizeText(msg.text, 180);
        if (!text) return;
        const emoji = sanitizeText(msg.emoji, 12);
        p.bubble = text;
        p.bubbleAt = Date.now();
        broadcast(currentRoom, {
          type: 'chat',
          id: playerId,
          name: p.name,
          text,
          emoji,
          at: Date.now(),
        });
        break;
      }
      case 'event': {
        const allowed = new Set(['firework', 'lantern', 'balloon_pop', 'countdown', 'skywrite', 'heart_burst']);
        if (!allowed.has(msg.event)) return;
        broadcast(currentRoom, {
          type: 'event',
          from: playerId,
          event: msg.event,
          payload: msg.payload ?? null,
        }, playerId);
        break;
      }
      default:
        break;
    }
  });

  ws.on('close', () => {
    if (currentRoom && playerId) {
      currentRoom.players.delete(playerId);
      broadcast(currentRoom, { type: 'leave', id: playerId });
      if (currentRoom.players.size === 0 && currentRoomId) {
        rooms.delete(currentRoomId);
      }
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Midnight Island WS] listening on ws://127.0.0.1:${PORT}`);
});
