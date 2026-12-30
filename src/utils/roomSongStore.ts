/**
 * Lightweight IndexedDB storage for custom room dance songs (supports large MP3/M4A/WAV/OGG files
 * that exceed localStorage's ~5 MB limit!). Scoped strictly per roomId so every room keeps its own song.
 */
const DB_NAME = 'midnight-island-media-v1';
const STORE_NAME = 'room-songs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface StoredRoomSong {
  blob: Blob;
  name: string;
}

export async function saveRoomSong(roomId: string, file: File): Promise<StoredRoomSong> {
  const db = await openDb();
  const entry: StoredRoomSong = { blob: file, name: file.name };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry, roomId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return entry;
}

export async function loadRoomSong(roomId: string): Promise<StoredRoomSong | null> {
  try {
    const db = await openDb();
    return await new Promise<StoredRoomSong | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(roomId);
      req.onsuccess = () => resolve((req.result as StoredRoomSong) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteRoomSong(roomId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(roomId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
}
