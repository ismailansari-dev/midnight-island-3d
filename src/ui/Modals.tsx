import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Mic, MicOff, Send, Upload, X } from 'lucide-react';
import { useWorldStore } from '../store/useWorldStore';
import { BURN_CHIPS, EMOJI_REACTIONS, PROMISE_CHIPS, QUICK_PHRASES, WORLD_LANDMARKS } from '../world/layout';
import { mpClient } from '../net/multiplayer';
import { voiceManager } from '../net/voice';
import { getPolaroidArtworkUrl, paintPolaroidArtwork } from '../utils/textures';
import { audio } from '../utils/audio';
import { deleteRoomSong, saveRoomSong } from '../utils/roomSongStore';
import type { PolaroidMemory, QualityProfile } from '../types';

export function Modals() {
  const openPolaroid = useWorldStore((s) => s.openPolaroid);
  const setOpenPolaroid = useWorldStore((s) => s.setOpenPolaroid);
  const polaroidCustomImages = useWorldStore((s) => s.polaroidCustomImages);
  const setPolaroidCustomImage = useWorldStore((s) => s.setPolaroidCustomImage);
  const openStar = useWorldStore((s) => s.openStar);
  const setOpenStar = useWorldStore((s) => s.setOpenStar);
  const chatOpen = useWorldStore((s) => s.chatOpen);
  const setChatOpen = useWorldStore((s) => s.setChatOpen);
  const settingsOpen = useWorldStore((s) => s.settingsOpen);
  const setSettingsOpen = useWorldStore((s) => s.setSettingsOpen);
  const inviteOpen = useWorldStore((s) => s.inviteOpen);
  const setInviteOpen = useWorldStore((s) => s.setInviteOpen);
  const voiceOpen = useWorldStore((s) => s.voiceOpen);
  const setVoiceOpen = useWorldStore((s) => s.setVoiceOpen);
  const promiseOpen = useWorldStore((s) => s.promiseOpen);
  const setPromiseOpen = useWorldStore((s) => s.setPromiseOpen);
  const burnOpen = useWorldStore((s) => s.burnOpen);
  const setBurnOpen = useWorldStore((s) => s.setBurnOpen);
  const pierLetterOpen = useWorldStore((s) => s.pierLetterOpen);
  const setPierLetterOpen = useWorldStore((s) => s.setPierLetterOpen);
  const midnightMessageOpen = useWorldStore((s) => s.midnightMessageOpen);
  const setMidnightMessageOpen = useWorldStore((s) => s.setMidnightMessageOpen);
  const pierLetterText = useWorldStore((s) => s.pierLetterText);
  const midnightMessageText = useWorldStore((s) => s.midnightMessageText);
  const starBadge = useWorldStore((s) => s.starBadge);
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);
  const capturedPhoto = useWorldStore((s) => s.capturedPhoto);
  const setCapturedPhoto = useWorldStore((s) => s.setCapturedPhoto);
  const flashAlpha = useWorldStore((s) => s.flashAlpha);

  return (
    <>
      {/* Camera flash effect */}
      {flashAlpha > 0 && <div className="photo-flash" style={{ opacity: flashAlpha }} />}

      {/* Polaroid Memory Card Viewer */}
      {openPolaroid && (
        <div className="modal-backdrop" onClick={() => setOpenPolaroid(null)}>
          <div className="polaroid-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-dark" onClick={() => setOpenPolaroid(null)} aria-label="Close"><X size={18} /></button>
            <PolaroidArtworkView memory={openPolaroid} customUrl={polaroidCustomImages[openPolaroid.id]} />
            <div className="polaroid-caption-row">
              <div>
                <div className="polaroid-hand">{openPolaroid.title}</div>
                <div className="polaroid-sub">{openPolaroid.caption}</div>
              </div>
              <span className="polaroid-heart">♥</span>
            </div>
            <label className="upload-chip">
              <Upload size={14} /> Replace with your photo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setPolaroidCustomImage(openPolaroid.id, reader.result);
                    }
                  };
                  reader.readAsDataURL(f);
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Airmail Postcard Star Memory Popup matching video `03:24–04:10` */}
      {openStar && (
        <div className="modal-backdrop" onClick={() => setOpenStar(null)}>
          <div className="star-modal-stack" onClick={(e) => e.stopPropagation()}>
            <div className="star-badge-pill">✦ {starBadge}</div>
            <div className="airmail-card">
              <div className="airmail-inner">
                <div className="airmail-title">{openStar.title}</div>
                <div className="airmail-body">{openStar.caption}</div>
                <button className="airmail-btn" onClick={() => setOpenStar(null)}>Keep close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pier Letter Box Postcard (editable in Settings!) */}
      {pierLetterOpen && (
        <div className="modal-backdrop" onClick={() => setPierLetterOpen(false)}>
          <div className="airmail-card" onClick={(e) => e.stopPropagation()}>
            <div className="airmail-inner">
              <div className="airmail-title">Dear {partnerName},</div>
              <div className="airmail-body">{pierLetterText} — {playerName}</div>
              <button className="airmail-btn" onClick={() => setPierLetterOpen(false)}>Fold gently</button>
            </div>
          </div>
        </div>
      )}

      {/* "Your First Message of the Year" opens automatically at Midnight under the fireworks! */}
      {midnightMessageOpen && (
        <div className="modal-backdrop" onClick={() => setMidnightMessageOpen(false)}>
          <div className="star-modal-stack" onClick={(e) => e.stopPropagation()}>
            <div className="star-badge-pill">🎆 First Message of 2027</div>
            <div className="airmail-card">
              <div className="airmail-inner">
                <div className="airmail-title">Happy New Year, {partnerName}</div>
                <div className="airmail-body">{midnightMessageText} — {playerName}</div>
                <button className="airmail-btn" onClick={() => setMidnightMessageOpen(false)}>Keep this forever</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* "Burn what hurt" Bonfire Ritual Modal */}
      {burnOpen && <BurnHurtModal onClose={() => setBurnOpen(false)} />}

      {/* "Our promise for 2027" Lantern Modal matching video `06:18` */}
      {promiseOpen && <PromiseModal onClose={() => setPromiseOpen(false)} />}

      {/* Emotes + Live Chat Panel matching `cinematic_006` */}
      {chatOpen && <ChatModal onClose={() => setChatOpen(false)} />}

      {/* Settings & Avatar Customization */}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}

      {/* Multiplayer Invite & Room Modal */}
      {inviteOpen && <InviteModal onClose={() => setInviteOpen(false)} />}
      <WishLanternBanner />

      {/* Voice / LiveKit Status Modal */}
      {voiceOpen && <VoiceModal onClose={() => setVoiceOpen(false)} />}

      {/* Captured Snapshot Modal */}
      {capturedPhoto && (
        <div className="modal-backdrop" onClick={() => setCapturedPhoto(null)}>
          <div className="polaroid-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-dark" onClick={() => setCapturedPhoto(null)}><X size={18} /></button>
            <img src={capturedPhoto} alt="Captured memory" className="polaroid-img" />
            <div className="polaroid-caption-row">
              <div className="polaroid-hand">Midnight Island Snapshot</div>
              <a className="upload-chip" href={capturedPhoto} download="midnight-island-2027.png">
                <Download size={14} /> Save PNG
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PolaroidArtworkView({ memory, customUrl }: { memory: PolaroidMemory; customUrl?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const effectiveUrl = customUrl || getPolaroidArtworkUrl(memory.theme);
  useEffect(() => {
    if (effectiveUrl || !ref.current) return;
    const ctx = ref.current.getContext('2d');
    if (ctx) paintPolaroidArtwork(ctx, memory.theme, 320, 280);
  }, [memory, effectiveUrl]);

  if (effectiveUrl) {
    return <img src={effectiveUrl} alt={memory.title} className="polaroid-img" />;
  }
  return <canvas ref={ref} width={320} height={280} className="polaroid-img" />;
}

function ChatModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [tab, setTab] = useState<'emotes' | 'chat'>('emotes');
  const messages = useWorldStore((s) => s.messages);
  const mpStatus = useWorldStore((s) => s.mpStatus);
  const spawnHeartBurst = useWorldStore((s) => s.spawnHeartBurst);
  const playerPos = useWorldStore((s) => s.playerPos);
  const relationshipMode = useWorldStore((s) => s.relationshipMode);

  const activePhrases =
    relationshipMode === 'bestie'
      ? [
          { id: 'bestie', text: 'Bestie!', emoji: '🙌', anim: 'wave' as const },
          { id: 'pic', text: 'Click a pic!', emoji: '📸', anim: 'wave' as const },
          { id: 'chai', text: 'Chai time?', emoji: '☕', anim: 'wave' as const },
          { id: 'come', text: 'Come with me', emoji: '👣', anim: 'wave' as const },
          { id: 'dance', text: "Let's dance!", emoji: '🎶', anim: 'dance' as const },
          { id: 'haha', text: 'Hahaha!', emoji: '😄', anim: 'dance' as const },
        ]
      : QUICK_PHRASES;

  const send = (val: string, emoji?: string, anim?: 'idle' | 'dance' | 'wave' | 'hug') => {
    const clean = val.trim();
    if (!clean) return;
    mpClient.sendChat(clean, emoji);
    if (anim) useWorldStore.setState({ playerAnim: anim });
    if (anim === 'hug') spawnHeartBurst(playerPos[0], 1.8, playerPos[2], 6);
    audio.playChime(690);
    setText('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="emote-card" onClick={(e) => e.stopPropagation()}>
        <div className="emote-header">
          <div className="tab-row">
            <button className={tab === 'emotes' ? 'tab active' : 'tab'} onClick={() => setTab('emotes')}>Quick Emotes</button>
            <button className={tab === 'chat' ? 'tab active' : 'tab'} onClick={() => setTab('chat')}>
              Live Chat {messages.length > 0 ? `(${messages.length})` : ''}
            </button>
          </div>
          <button className="modal-close-dark" onClick={onClose}><X size={16} /></button>
        </div>

        {tab === 'emotes' ? (
          <>
            <div className="emoji-row">
              {EMOJI_REACTIONS.map((em) => (
                <button
                  key={em}
                  className="emoji-btn"
                  onClick={() => {
                    send(em, undefined, 'hug');
                    onClose();
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="quick-phrase-grid">
              {activePhrases.map((p) => (
                <button
                  key={p.id}
                  className="quick-phrase-btn"
                  onClick={() => {
                    send(p.text, p.emoji, p.anim);
                    onClose();
                  }}
                >
                  <span>{p.emoji}</span> {p.text}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="chat-log">
            <div className="chat-status-note">
              {mpStatus === 'connected'
                ? 'Connected to multiplayer room — real messages sync across tabs.'
                : 'Offline solo mode — messages appear above your avatar locally.'}
            </div>
            {messages.length === 0 ? (
              <div className="chat-empty">Say hi to start the conversation.</div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`chat-msg ${m.isSelf ? 'self' : ''}`}>
                  <strong>{m.name}:</strong> {m.emoji ? `${m.emoji} ` : ''}{m.text}
                </div>
              ))
            )}
          </div>
        )}

        <form
          className="chat-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
            setTab('chat');
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            maxLength={140}
          />
          <button type="submit" className="send-btn" aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
    </div>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);
  const avatar = useWorldStore((s) => s.avatar);
  const showCompanion = useWorldStore((s) => s.showCompanion);
  const quality = useWorldStore((s) => s.quality);
  const pierLetterText = useWorldStore((s) => s.pierLetterText);
  const midnightMessageText = useWorldStore((s) => s.midnightMessageText);
  const setLetters = useWorldStore((s) => s.setLetters);
  const setProfile = useWorldStore((s) => s.setProfile);
  const setShowCompanion = useWorldStore((s) => s.setShowCompanion);
  const setQuality = useWorldStore((s) => s.setQuality);
  const memories = useWorldStore((s) => s.memories);
  const polaroidCustomImages = useWorldStore((s) => s.polaroidCustomImages);
  const setPolaroidCustomImage = useWorldStore((s) => s.setPolaroidCustomImage);
  const customCount = Object.keys(polaroidCustomImages).length;
  const roomId = useWorldStore((s) => s.roomId);
  const roomSongName = useWorldStore((s) => s.roomSongName);
  const setRoomSong = useWorldStore((s) => s.setRoomSong);
  const relationshipMode = useWorldStore((s) => s.relationshipMode);
  const bestieGender = useWorldStore((s) => s.bestieGender);
  const allowedGender: 'female' | 'male' | null =
    relationshipMode === 'girlfriend'
      ? 'female'
      : relationshipMode === 'boyfriend'
      ? 'male'
      : bestieGender;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="glass-modal-header">
          <h3>Island Settings</h3>
          <button className="circle-glass small" onClick={onClose}><X size={16} /></button>
        </div>

        <label className="field-label">Your Name</label>
        <input
          className="field-input"
          value={playerName}
          maxLength={18}
          onChange={(e) => {
            setProfile({ playerName: e.target.value });
            mpClient.sendProfile(e.target.value, avatar);
          }}
        />

        <label className="field-label">Partner / Skywriting Name</label>
        <input
          className="field-input"
          value={partnerName}
          maxLength={18}
          onChange={(e) => setProfile({ partnerName: e.target.value })}
        />

        <label className="field-label">Your Avatar ({relationshipMode === 'bestie' && !bestieGender ? 'Choose gender in Invite first' : relationshipMode})</label>
        <div className="seg-row">
          {allowedGender !== 'female' && (
            <button
              className={`seg-btn ${avatar === 'alex' ? 'active' : ''}`}
              onClick={() => {
                setProfile({ avatar: 'alex' });
                mpClient.sendProfile(playerName, 'alex');
              }}
            >
              Male (Alex)
            </button>
          )}
          {allowedGender !== 'male' && (
            <>
              <button
                className={`seg-btn ${avatar === 'maya' ? 'active' : ''}`}
                onClick={() => {
                  setProfile({ avatar: 'maya' });
                  mpClient.sendProfile(playerName, 'maya');
                }}
              >
                Female 1 (Maya)
              </button>
              <button
                className={`seg-btn ${avatar === 'girl_custom' ? 'active' : ''}`}
                onClick={() => {
                  setProfile({ avatar: 'girl_custom' });
                  mpClient.sendProfile(playerName, 'girl_custom');
                }}
              >
                Female 2 (Custom)
              </button>
            </>
          )}
        </div>

        <label className="field-label">Graphics Quality</label>
        <div className="seg-row">
          {(['high', 'balanced', 'low'] as QualityProfile[]).map((q) => (
            <button key={q} className={`seg-btn ${quality === q ? 'active' : ''}`} onClick={() => setQuality(q)}>
              {q[0].toUpperCase() + q.slice(1)}
            </button>
          ))}
        </div>

        <label className="toggle-row">
          <span>Show partner companion when solo</span>
          <input type="checkbox" checked={showCompanion} onChange={(e) => setShowCompanion(e.target.checked)} />
        </label>

        <label className="field-label">Upload Photos (All {memories.length} Stands — {customCount} Custom)</label>
        <div className="seg-row" style={{ gap: 8 }}>
          <label className="seg-btn active" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Upload size={14} /> Bulk Upload Photos
            <input
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                files.slice(0, memories.length).forEach((file, idx) => {
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setPolaroidCustomImage(memories[idx].id, reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                });
                e.target.value = '';
              }}
            />
          </label>
          <button
            className="seg-btn"
            onClick={() => {
              try { localStorage.removeItem('midnight-polaroid-images-v1'); } catch { /* ignore */ }
              window.location.reload();
            }}
          >
            Reset Photos
          </button>
        </div>

        <label className="field-label">Room Dance Song (Saved in Room &ldquo;{roomId}&rdquo;)</label>
        <div className="seg-row" style={{ gap: 8 }}>
          <label className="seg-btn active" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Upload size={14} /> {roomSongName ? `Change (${roomSongName.slice(0, 14)})` : 'Upload Song'}
            <input
              type="file"
              accept="audio/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void saveRoomSong(roomId, file).then((entry) => {
                  const url = URL.createObjectURL(entry.blob);
                  setRoomSong(url, entry.name);
                });
                e.target.value = '';
              }}
            />
          </label>
          {roomSongName && (
            <button
              className="seg-btn"
              onClick={() => {
                void deleteRoomSong(roomId).then(() => setRoomSong(null, null));
              }}
            >
              Remove Song
            </button>
          )}
        </div>

        <label className="field-label">Sunrise Pier Letter</label>
        <textarea
          className="field-input"
          rows={2}
          maxLength={280}
          value={pierLetterText}
          onChange={(e) => setLetters({ pierLetterText: e.target.value })}
        />

        <label className="field-label">Midnight First Message of 2027</label>
        <textarea
          className="field-input"
          rows={2}
          maxLength={280}
          value={midnightMessageText}
          onChange={(e) => setLetters({ midnightMessageText: e.target.value })}
        />
      </div>
    </div>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const roomId = useWorldStore((s) => s.roomId);
  const mpStatus = useWorldStore((s) => s.mpStatus);
  const remotePlayersMap = useWorldStore((s) => s.remotePlayers);
  const relationshipMode = useWorldStore((s) => s.relationshipMode);
  const setRelationshipMode = useWorldStore((s) => s.setRelationshipMode);
  const bestieGender = useWorldStore((s) => s.bestieGender);
  const setBestieGender = useWorldStore((s) => s.setBestieGender);
  const remotePlayers = Object.values(remotePlayersMap);
  const [draftRoom, setDraftRoom] = useState(roomId);
  const [copied, setCopied] = useState(false);

  const MODE_OPTIONS = [
    { id: 'girlfriend' as const, label: 'Girlfriend', sub: 'Female only', desc: 'Rose-gold night theme — female characters only.' },
    { id: 'boyfriend' as const, label: 'Boyfriend', sub: 'Male only', desc: 'Sapphire-blue night theme — male characters only.' },
    { id: 'bestie' as const, label: 'Bestie', sub: 'Choose gender', desc: 'Violet-pearl friendship theme — pick Female or Male.' },
  ];
  const activeMeta = MODE_OPTIONS.find((m) => m.id === relationshipMode) || MODE_OPTIONS[0];
  const genderQuery = relationshipMode === 'bestie' && bestieGender ? `&gender=${bestieGender}` : '';
  const shareUrl = `${window.location.origin}/?room=${encodeURIComponent(roomId)}&mode=${relationshipMode}${genderQuery}`;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="glass-modal-header">
          <h3>Invite &amp; Category Mode</h3>
          <button className="circle-glass small" onClick={onClose}><X size={16} /></button>
        </div>

        <label className="field-label">Select Category</label>
        <div className="category-grid">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              className={`category-card ${relationshipMode === opt.id ? 'active' : ''}`}
              onClick={() => {
                if (opt.id === 'bestie') setBestieGender(null);
                setRelationshipMode(opt.id);
              }}
            >
              <span>{opt.label}</span>
              <span className="category-sub">{opt.sub}</span>
            </button>
          ))}
        </div>

        {relationshipMode === 'bestie' && (
          <div style={{ marginTop: 8 }}>
            <label className="field-label">Bestie Character Gender</label>
            <div className="seg-row" style={{ gap: 8 }}>
              <button
                className={`seg-btn ${bestieGender === 'female' ? 'active' : ''}`}
                onClick={() => setBestieGender('female')}
              >
                Female
              </button>
              <button
                className={`seg-btn ${bestieGender === 'male' ? 'active' : ''}`}
                onClick={() => setBestieGender('male')}
              >
                Male
              </button>
            </div>
          </div>
        )}

        <div className="status-banner" style={{ marginTop: 8 }}>
          <span>
            {relationshipMode === 'bestie' && !bestieGender
              ? 'Please pick Female or Male above before sharing a Bestie invite link.'
              : activeMeta.desc}
          </span>
        </div>

        <div className="status-banner">
          <span className={`status-dot-inline ${mpStatus === 'connected' ? 'on' : ''}`} />
          <span>
            {mpStatus === 'connected'
              ? `Connected · ${remotePlayers.length + 1} player(s) in "${roomId}"`
              : mpStatus === 'connecting'
              ? 'Connecting to local WebSocket server...'
              : 'Solo companion mode active — share the link below to invite!'}
          </span>
        </div>

        <label className="field-label">Room Code</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="field-input" value={draftRoom} onChange={(e) => setDraftRoom(e.target.value)} maxLength={24} />
          <button className="btn-gold" style={{ padding: '0 16px' }} onClick={() => mpClient.connect(draftRoom)}>Join</button>
        </div>

        <label className="field-label">Shareable Invite Link ({activeMeta.label})</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="field-input" value={shareUrl} readOnly />
          <button
            className="circle-glass small"
            title="Copy invite link"
            onClick={() => {
              void navigator.clipboard?.writeText(shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
          </button>
        </div>

        {remotePlayers.length > 0 && (
          <div className="player-list">
            {remotePlayers.map((rp) => (
              <div key={rp.id} className="player-pill">● {rp.name} ({rp.avatar})</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BurnHurtModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const triggerBurnEmber = useWorldStore((s) => s.triggerBurnEmber);
  const spawnHeartBurst = useWorldStore((s) => s.spawnHeartBurst);
  const spawnLantern = useWorldStore((s) => s.spawnLantern);
  const markActivityDone = useWorldStore((s) => s.markActivityDone);
  const setSubtitle = useWorldStore((s) => s.setSubtitle);

  const burn = (msg: string) => {
    const clean = msg.trim() || 'Anything heavy from 2026';
    triggerBurnEmber();
    markActivityDone('burn_hurt');
    spawnHeartBurst(WORLD_LANDMARKS.campfire.x, 1.8, WORLD_LANDMARKS.campfire.z, 10);
    spawnLantern(WORLD_LANDMARKS.campfire.x, 1.6, WORLD_LANDMARKS.campfire.z, `Released: ${clean}`);
    setSubtitle(`Letting "${clean}" turn to warm sparks and drift away...`);
    setTimeout(() => setSubtitle(''), 4800);
    audio.playFirework();
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="promise-modal" onClick={(e) => e.stopPropagation()}>
        <div className="promise-title">Burn what hurt</div>
        <p style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 12 }}>
          Write down one thing you want to leave in 2026 and let the bonfire turn it into sparks.
        </p>
        <div className="promise-input-row">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Letting go of..."
            maxLength={80}
          />
          <button className="skydesk-btn-coral" onClick={() => burn(text)}>🔥 Let it burn</button>
        </div>
        <div className="promise-chips">
          {BURN_CHIPS.map((chip) => (
            <button key={chip} className="promise-chip" onClick={() => burn(chip)}>
              {chip}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PromiseModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const spawnLantern = useWorldStore((s) => s.spawnLantern);
  const markActivityDone = useWorldStore((s) => s.markActivityDone);
  const setSubtitle = useWorldStore((s) => s.setSubtitle);

  const launch = (msg: string) => {
    const clean = msg.trim() || 'Always make time for each other';
    markActivityDone('lantern');
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        spawnLantern(WORLD_LANDMARKS.lanternTable.x + (i - 1) * 0.6, 1.8, WORLD_LANDMARKS.lanternTable.z, clean);
        mpClient.sendEvent('lantern', { x: WORLD_LANDMARKS.lanternTable.x, wishText: clean });
      }, i * 320);
    }
    mpClient.sendChat(clean, '🏮');
    setSubtitle(`Our promise for 2027: "${clean}"`);
    setTimeout(() => setSubtitle(''), 4800);
    audio.playChime(760);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="promise-modal" onClick={(e) => e.stopPropagation()}>
        <div className="promise-title">Our promise for 2027</div>
        <div className="promise-input-row">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="We will..."
            maxLength={80}
          />
          <button className="skydesk-btn-coral" onClick={() => launch(text)}>🏮 Let it fly</button>
        </div>
        <div className="promise-chips">
          {PROMISE_CHIPS.map((chip) => (
            <button key={chip} className="promise-chip" onClick={() => launch(chip)}>
              {chip}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function VoiceModal({ onClose }: { onClose: () => void }) {
  const micActive = useWorldStore((s) => s.micActive);
  const micMuted = useWorldStore((s) => s.micMuted);
  const micLevel = useWorldStore((s) => s.micLevel);
  const voiceError = useWorldStore((s) => s.voiceError);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="glass-modal-header">
          <h3>Voice Chat (LiveKit-Ready)</h3>
          <button className="circle-glass small" onClick={onClose}><X size={16} /></button>
        </div>

        <p className="voice-note">
          <strong>Honest Status:</strong> No LiveKit server credentials are configured in this local environment, so
          remote voice transmission is <strong>standby</strong>. You can test your local microphone meter below —
          voice recording is strictly disabled and audio is never stored.
        </p>

        {voiceError && <div className="voice-error">{voiceError}</div>}

        <div className="mic-meter-bg">
          <div className="mic-meter-fill" style={{ width: `${Math.round(micLevel * 100)}%` }} />
        </div>

        <div className="seg-row" style={{ marginTop: 14 }}>
          <button className="btn-gold" onClick={() => voiceManager.toggleMute()}>
            {!micActive ? <><Mic size={16} /> Test Local Mic</> : micMuted ? <><Mic size={16} /> Unmute</> : <><MicOff size={16} /> Mute</>}
          </button>
          {micActive && (
            <button className="btn-glass" onClick={() => voiceManager.stop()}>Stop Mic</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Displays a clicked floating sky lantern's wish at the top of the screen and auto-closes after 10 seconds */
function WishLanternBanner() {
  const activeWish = useWorldStore((s) => s.activeWishLantern);
  const openWishLantern = useWorldStore((s) => s.openWishLantern);
  const roomId = useWorldStore((s) => s.roomId);

  useEffect(() => {
    if (!activeWish) return;
    const timer = window.setTimeout(() => {
      openWishLantern(null);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [activeWish, openWishLantern]);

  if (!activeWish) return null;

  return (
    <div
      onClick={() => openWishLantern(null)}
      style={{
        position: 'fixed',
        top: 68,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        maxWidth: 'min(480px, 90vw)',
        padding: '14px 20px',
        borderRadius: 16,
        background: 'var(--glass-bg)',
        border: '1px solid var(--gold-a)',
        boxShadow: '0 10px 32px rgba(0,0,0,0.45)',
        backdropFilter: 'blur(14px)',
        textAlign: 'center',
        cursor: 'pointer',
      }}
    >
      <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--gold-a)', marginBottom: 4 }}>
        Lantern Wish · Room {activeWish.roomId || roomId}
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.35 }}>
        &ldquo;{activeWish.wishText || 'Wishing you a joyful New Year!'}&rdquo;
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-soft)', marginTop: 4 }}>
        — {activeWish.author || 'Guest'} · Closes in 10s (click to dismiss)
      </div>
    </div>
  );
}
