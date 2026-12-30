import { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  Camera,
  Coffee,
  Disc3,
  Maximize2,
  Minimize2,
  Flame,
  Heart,
  Image as ImageIcon,
  Lamp,
  Mail,
  MessageCircleHeart,
  Mic,
  MicOff,
  Music,
  PartyPopper,
  Pencil,
  Play,
  Sailboat,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
} from 'lucide-react';
import { useWorldStore } from '../store/useWorldStore';
import { Minimap } from './Minimap';
import { QUIZ_QUESTIONS, WORLD_LANDMARKS } from '../world/layout';
import { mpClient } from '../net/multiplayer';
import { audio } from '../utils/audio';
import { deleteRoomSong, loadRoomSong, saveRoomSong } from '../utils/roomSongStore';
import {
  enterMobileGameMode,
  exitMobileGameMode,
  isFullscreenActive,
  isTouchMobileDevice,
} from '../utils/mobileGameMode';

export function Hud() {
  const mode = useWorldStore((s) => s.mode);
  const setMode = useWorldStore((s) => s.setMode);
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);
  const viewedMemories = useWorldStore((s) => s.viewedMemories);
  const ridesTried = useWorldStore((s) => s.ridesTried);
  const activitiesDone = useWorldStore((s) => s.activitiesDone);
  const foundStars = useWorldStore((s) => s.foundStars);
  const nearbyPrompt = useWorldStore((s) => s.nearbyPrompt);
  const subtitle = useWorldStore((s) => s.subtitle);
  const setSubtitle = useWorldStore((s) => s.setSubtitle);
  const muted = useWorldStore((s) => s.muted);
  const toggleMute = useWorldStore((s) => s.toggleMute);
  const mpStatus = useWorldStore((s) => s.mpStatus);
  const remoteCount = useWorldStore((s) => Object.keys(s.remotePlayers).length);
  const micActive = useWorldStore((s) => s.micActive);
  const micMuted = useWorldStore((s) => s.micMuted);

  const setChatOpen = useWorldStore((s) => s.setChatOpen);
  const setSettingsOpen = useWorldStore((s) => s.setSettingsOpen);
  const setInviteOpen = useWorldStore((s) => s.setInviteOpen);
  const setVoiceOpen = useWorldStore((s) => s.setVoiceOpen);
  const setPromiseOpen = useWorldStore((s) => s.setPromiseOpen);
  const setBurnOpen = useWorldStore((s) => s.setBurnOpen);
  const setPierLetterOpen = useWorldStore((s) => s.setPierLetterOpen);
  const setOpenPolaroid = useWorldStore((s) => s.setOpenPolaroid);
  const zoneBanner = useWorldStore((s) => s.zoneBanner);
  const startIntro = useWorldStore((s) => s.startIntro);
  const memories = useWorldStore((s) => s.memories);
  const roomId = useWorldStore((s) => s.roomId);
  const avatar = useWorldStore((s) => s.avatar);
  const setProfile = useWorldStore((s) => s.setProfile);
  const relationshipMode = useWorldStore((s) => s.relationshipMode);
  const setRelationshipMode = useWorldStore((s) => s.setRelationshipMode);
  const bestieGender = useWorldStore((s) => s.bestieGender);
  const setBestieGender = useWorldStore((s) => s.setBestieGender);
  const roomSongUrl = useWorldStore((s) => s.roomSongUrl);
  const roomSongName = useWorldStore((s) => s.roomSongName);
  const setRoomSong = useWorldStore((s) => s.setRoomSong);
  const danceAudioRef = useRef<HTMLAudioElement | null>(null);
  const [joinCode, setJoinCode] = useState(roomId);
  const [nameInput, setNameInput] = useState(playerName === 'Alex' ? '' : playerName);
  const [entryTab, setEntryTab] = useState<'join' | 'create'>('create');
  const [createdCode, setCreatedCode] = useState(() => `NY27-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);
  useEffect(() => {
    setJoinCode(roomId);
    if (roomId && roomId !== 'midnight-1') setEntryTab('join');
  }, [roomId]);

  // Load saved custom room song whenever the active roomId changes
  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    void loadRoomSong(roomId).then((entry) => {
      if (!active) return;
      if (entry) {
        objUrl = URL.createObjectURL(entry.blob);
        setRoomSong(objUrl, entry.name);
      } else {
        setRoomSong(null, null);
      }
    });
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [roomId, setRoomSong]);
  const markMemoryViewed = useWorldStore((s) => s.markMemoryViewed);
  const markRideTried = useWorldStore((s) => s.markRideTried);
  const markActivityDone = useWorldStore((s) => s.markActivityDone);
  const spawnFirework = useWorldStore((s) => s.spawnFirework);
  const spawnLantern = useWorldStore((s) => s.spawnLantern);
  const spawnHeartBurst = useWorldStore((s) => s.spawnHeartBurst);
  const popWishBalloon = useWorldStore((s) => s.popWishBalloon);
  const wishBalloonsPopped = useWorldStore((s) => s.wishBalloonsPopped);
  const resetWishBalloons = useWorldStore((s) => s.resetWishBalloons);
  const startCountdown = useWorldStore((s) => s.startCountdown);
  const requestTeleport = useWorldStore((s) => s.requestTeleport);
  const countdownActive = useWorldStore((s) => s.countdownActive);
  const triggerPhotoFlash = useWorldStore((s) => s.triggerPhotoFlash);
  const playerPos = useWorldStore((s) => s.playerPos);

  const quizIndex = useWorldStore((s) => s.quizIndex);
  const quizVotes = useWorldStore((s) => s.quizVotes);
  const answerQuiz = useWorldStore((s) => s.answerQuiz);
  const resetQuiz = useWorldStore((s) => s.resetQuiz);

  // Play custom room song when dancing or celebrating (or dreamy ride soundtrack during tours)
  useEffect(() => {
    const useCustom = mode === 'floor_dance' || mode === 'plaza_dance' || countdownActive;
    const el = danceAudioRef.current;
    if (useCustom && roomSongUrl && el) {
      el.muted = muted;
      el.loop = true;
      void el.play().catch(() => { /* autoplay guard */ });
    } else if (el) {
      el.pause();
    }

    const useSynth = mode === 'balloon_ride' || mode === 'boat_ride' || (countdownActive && !roomSongUrl);
    if (useSynth) {
      audio.startRideSong();
    } else {
      audio.stopRideSong();
    }
    return () => {
      if (!useSynth) audio.stopRideSong();
    };
  }, [mode, roomSongUrl, muted, countdownActive]);

  const triggerInteraction = () => {
    audio.unlock();
    if (!nearbyPrompt) return;
    const { id, refId } = nearbyPrompt;

    if (id.startsWith('polaroid_') && refId) {
      const m = memories.find((mm) => mm.id === refId);
      if (m) {
        markMemoryViewed(m.id);
        setOpenPolaroid(m);
        audio.playChime(660);
      }
      return;
    }

    switch (id) {
      case 'dance_floor': {
        markActivityDone('dance');
        spawnHeartBurst(WORLD_LANDMARKS.danceFloor.audienceX, 1.8, WORLD_LANDMARKS.danceFloor.audienceZ, 8);
        setMode('floor_dance');
        setSubtitle("Dance with the one who makes you forget who's watching.");
        audio.playChime(580);
        break;
      }
      case 'plaza_dance': {
        markActivityDone('plaza_dance');
        spawnHeartBurst(0, 1.9, 5.4, 10);
        setMode('plaza_dance');
        setSubtitle("Two lights, until you stood next to me.");
        audio.playChime(640);
        break;
      }
      case 'pier_bench': {
        markActivityDone('pier_bench');
        setMode('pier_bench');
        setSubtitle('Somewhere between the old year and the new one, there was us.');
        audio.playChime(520);
        break;
      }
      case 'pier_letter': {
        setPierLetterOpen(true);
        audio.playChime(700);
        break;
      }
      case 'countdown': {
        startCountdown();
        mpClient.sendEvent('countdown');
        audio.playFirework();
        break;
      }
      case 'hot_air_balloon': {
        markRideTried('balloon');
        setMode('balloon_ride');
        setSubtitle("Sit back and enjoy the 90s moonlit sky tour — watch Big Ben, cottages & the stars!");
        audio.startRideSong();
        audio.playChime(520);
        break;
      }
      case 'rowboat': {
        markRideTried('boat');
        setMode('boat_ride');
        setSubtitle('Enjoy the 90s moonlit ocean cruise — sky, lanterns & the glowing island.');
        audio.startRideSong();
        audio.playChime(520);
        break;
      }
      case 'quiz_stage': {
        resetQuiz();
        setMode('quiz');
        markActivityDone('quiz');
        audio.playChime(620);
        break;
      }
      case 'chai_stall': {
        markActivityDone('chai');
        mpClient.sendChat('So good... ☕', '☕');
        spawnHeartBurst(WORLD_LANDMARKS.chaiStall.x, 1.8, WORLD_LANDMARKS.chaiStall.z + 1.1, 4);
        setSubtitle('Some conversations need nothing but two small glasses of chai.');
        setTimeout(() => setSubtitle(''), 4400);
        audio.playChime(700);
        break;
      }
      case 'photo_booth': {
        markActivityDone('photo');
        setMode('photo_booth');
        spawnHeartBurst(WORLD_LANDMARKS.photoBooth.x, 2.2, WORLD_LANDMARKS.photoBooth.z, 8);
        setSubtitle('Say 2027! That one goes straight on the fridge.');
        audio.playShutter();
        setTimeout(() => {
          triggerPhotoFlash();
          window.dispatchEvent(new CustomEvent('midnight-capture'));
        }, 700);
        break;
      }
      case 'campfire': {
        markActivityDone('campfire');
        setMode('campfire');
        spawnHeartBurst(WORLD_LANDMARKS.campfire.x - 1.5, 1.6, WORLD_LANDMARKS.campfire.z + 0.5, 8);
        setSubtitle('Listen... the fire and the sea at the same time.');
        audio.playChime(480);
        break;
      }
      case 'campfire_burn': {
        setBurnOpen(true);
        audio.playChime(460);
        break;
      }
      case 'skywrite': {
        setMode('skywrite');
        setSubtitle('Write something bright in the midnight sky.');
        break;
      }
      case 'lantern_table': {
        setPromiseOpen(true);
        audio.playChime(720);
        break;
      }
      case 'wish_balloons': {
        markActivityDone('balloons');
        const nextIdx = [0, 1, 2, 3, 4, 5].find((idx) => !wishBalloonsPopped.includes(idx));
        if (nextIdx !== undefined) {
          popWishBalloon(nextIdx);
          spawnHeartBurst(WORLD_LANDMARKS.wishBalloons.x, 2.5, WORLD_LANDMARKS.wishBalloons.z, 6);
          audio.playPop();
          if (wishBalloonsPopped.length >= 5) {
            setTimeout(() => resetWishBalloons(), 4000);
          }
        } else {
          resetWishBalloons();
        }
        break;
      }
      case 'firework_rack': {
        markActivityDone('fireworks');
        setMode('firework_show');
        setSubtitle('Look up at the midnight sky — Happy New Year!');
        const fx = WORLD_LANDMARKS.fireworkRack.x;
        const fz = WORLD_LANDMARKS.fireworkRack.z;
        // Grand 12-burst multi-wave cinematic fireworks barrage right above the sky view!
        for (let i = 0; i < 12; i++) {
          setTimeout(() => {
            const x = fx * 0.35 + (Math.random() - 0.5) * 24;
            const y = 13 + Math.random() * 11;
            const z = fz * 0.35 + (Math.random() - 0.5) * 18;
            const shape = i % 2 === 0 ? 'heart' : 'ring';
            spawnFirework(x, y, z, shape);
            mpClient.sendEvent('firework', { x, y, z, shape });
            audio.playFirework();
          }, i * 520);
        }
        break;
      }
      default:
        break;
    }
  };

  useEffect(() => {
    const onInteract = () => triggerInteraction();
    window.addEventListener('midnight-interact', onInteract);
    return () => window.removeEventListener('midnight-interact', onInteract);
  });

  // TITLE SCREEN — Real Multiplayer Entry: Create/Join Room + Name Input + Male/Female Picker!
  if (mode === 'title') {
    const hasPartner = remoteCount > 0;
    const modeTag = hasPartner
      ? relationshipMode === 'girlfriend' ? `made for ${partnerName}`
        : relationshipMode === 'boyfriend' ? `made for ${partnerName}`
        : `bestie night with ${partnerName}`
      : 'create or join a room to celebrate together';

    const showBestieGenderStep = relationshipMode === 'bestie' && !bestieGender;
    const allowedGender: 'female' | 'male' | null =
      relationshipMode === 'girlfriend'
        ? 'female'
        : relationshipMode === 'boyfriend'
        ? 'male'
        : bestieGender;

    return (
      <div className="title-overlay">
        <button
          className="ghost-pill title-top-right-reel"
          style={{ display: 'none' }}
          aria-hidden="true"
        />
        <div className="title-eyebrow">
          {hasPartner ? `${playerName} & ${partnerName}` : nameInput.trim() || 'Welcome'}
        </div>
        <h1 className="title-main">Our New Year Island</h1>
        <p className="title-sub">The last night of 2026 — {modeTag}</p>

        {/* Create Room / Join Room + Name + Girlfriend / Boyfriend / Bestie Gender-Filtered Character Picker */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            width: 'min(390px, 90vw)',
            margin: '14px auto 0',
            padding: '12px 14px',
            borderRadius: 16,
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="seg-row" style={{ gap: 8 }}>
            <button
              className={`seg-btn ${entryTab === 'create' ? 'active' : ''}`}
              onClick={() => setEntryTab('create')}
            >
              Create Room
            </button>
            <button
              className={`seg-btn ${entryTab === 'join' ? 'active' : ''}`}
              onClick={() => setEntryTab('join')}
            >
              Join Room
            </button>
          </div>

          <input
            className="field-input"
            placeholder="Enter your name"
            value={nameInput}
            maxLength={18}
            onChange={(e) => setNameInput(e.target.value)}
            style={{ textAlign: 'center', fontWeight: 600 }}
          />

          {entryTab === 'create' ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                className="field-input"
                value={createdCode}
                readOnly
                style={{ textAlign: 'center', fontWeight: 700, letterSpacing: '0.08em' }}
              />
              <button
                className="seg-btn"
                style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}
                onClick={() => setCreatedCode(`NY27-${Math.random().toString(36).slice(2, 6).toUpperCase()}`)}
              >
                New
              </button>
            </div>
          ) : (
            <input
              className="field-input"
              placeholder="Enter Invitation / Room Code"
              value={joinCode}
              maxLength={24}
              onChange={(e) => setJoinCode(e.target.value)}
              style={{ textAlign: 'center', fontWeight: 600, letterSpacing: '0.03em' }}
            />
          )}

          {/* 3 Direct Category Cards: GIRLFRIEND / BOYFRIEND / BESTIE */}
          <div className="category-grid">
            <button
              className={`category-card ${relationshipMode === 'girlfriend' ? 'active' : ''}`}
              onClick={() => setRelationshipMode('girlfriend')}
            >
              <span>Girlfriend</span>
              <span className="category-sub">Female only</span>
            </button>
            <button
              className={`category-card ${relationshipMode === 'boyfriend' ? 'active' : ''}`}
              onClick={() => setRelationshipMode('boyfriend')}
            >
              <span>Boyfriend</span>
              <span className="category-sub">Male only</span>
            </button>
            <button
              className={`category-card ${relationshipMode === 'bestie' ? 'active' : ''}`}
              onClick={() => {
                setBestieGender(null);
                setRelationshipMode('bestie');
              }}
            >
              <span>Bestie</span>
              <span className="category-sub">Choose gender</span>
            </button>
          </div>

          {/* Bestie separate gender step OR strictly filtered character options */}
          {showBestieGenderStep ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11, color: 'var(--text-soft)', textAlign: 'center' }}>
                Select Bestie character gender
              </div>
              <div className="seg-row" style={{ gap: 8 }}>
                <button className="seg-btn" onClick={() => setBestieGender('female')}>
                  Female
                </button>
                <button className="seg-btn" onClick={() => setBestieGender('male')}>
                  Male
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {relationshipMode === 'bestie' && (
                <button
                  className="room-code-link"
                  style={{ margin: 0, fontSize: 11, alignSelf: 'flex-start' }}
                  onClick={() => setBestieGender(null)}
                >
                  ← Change Bestie gender ({bestieGender})
                </button>
              )}
              <div className="seg-row" style={{ gap: 6 }}>
                {allowedGender === 'female' ? (
                  <>
                    <button
                      className={`seg-btn ${avatar === 'maya' ? 'active' : ''}`}
                      onClick={() => setProfile({ avatar: 'maya' })}
                    >
                      Maya (Female 1)
                    </button>
                    <button
                      className={`seg-btn ${avatar === 'girl_custom' ? 'active' : ''}`}
                      onClick={() => setProfile({ avatar: 'girl_custom' })}
                    >
                      Custom (Female 2)
                    </button>
                  </>
                ) : (
                  <button
                    className={`seg-btn ${avatar === 'alex' ? 'active' : ''}`}
                    style={{ width: '100%' }}
                    onClick={() => setProfile({ avatar: 'alex' })}
                  >
                    Alex (Male)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="title-actions" style={{ marginTop: 14 }}>
          <button
            className="btn-gold btn-play-hero"
            disabled={showBestieGenderStep}
            style={showBestieGenderStep ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
            onClick={() => {
              const targetRoom =
                entryTab === 'create' ? createdCode : joinCode.trim() || 'midnight-1';
              const finalAvatar =
                allowedGender === 'male'
                  ? 'alex'
                  : avatar === 'alex'
                  ? 'maya'
                  : avatar;
              const finalName = nameInput.trim() || (finalAvatar === 'alex' ? 'Player 1' : 'Player 2');
              setProfile({ playerName: finalName, roomId: targetRoom, avatar: finalAvatar });
              mpClient.connect(targetRoom);
              mpClient.sendProfile(finalName, finalAvatar);
              audio.unlock();
              audio.setMuted(muted);
              audio.playChime(660);
              if (isTouchMobileDevice()) {
                void enterMobileGameMode(document.querySelector<HTMLElement>('.app-shell'));
              }
              startIntro();
            }}
          >
            {entryTab === 'create' ? 'Create & Enter' : 'Join & Enter'}
          </button>
        </div>
        <button className="room-code-link" onClick={() => setInviteOpen(true)}>
          Invite settings &amp; theme mode
        </button>
      </div>
    );
  }

  // INTRO ARRIVAL SWEEP — Skippable 8.2s camera sweep matching video `00:04–00:09`
  if (mode === 'intro') {
    return (
      <div className="intro-overlay" onClick={() => { setMode('explore'); useWorldStore.getState().setZoneBanner(''); }}>
        {zoneBanner && <div className="intro-zone-title">{zoneBanner}</div>}
        <button className="intro-skip-pill">Tap to skip</button>
      </div>
    );
  }

  const memDone = Math.min(3, viewedMemories.length);
  const rideDone = Math.min(2, ridesTried.length);
  const actDone = Math.min(5, activitiesDone.length);

  const isRideOrScene =
    mode === 'balloon_ride' ||
    mode === 'boat_ride' ||
    mode === 'campfire' ||
    mode === 'photo_booth' ||
    mode === 'plaza_dance' ||
    mode === 'floor_dance' ||
    mode === 'firework_show' ||
    mode === 'pier_bench';
  const exitLabel =
    mode === 'balloon_ride' || mode === 'boat_ride' ? 'Get off'
    : mode === 'plaza_dance' || mode === 'floor_dance' ? 'Stop dancing'
    : mode === 'pier_bench' || mode === 'campfire' ? 'Stand up'
    : 'Back to island';
  const currentQ = QUIZ_QUESTIONS[quizIndex];
  const quizComplete = Object.keys(quizVotes).length >= QUIZ_QUESTIONS.length;

  return (
    <div className="hud-root">
      {/* Hidden audio element for the room's saved custom dance song */}
      {roomSongUrl && <audio ref={danceAudioRef} src={roomSongUrl} loop preload="auto" />}

      {/* Custom Dance Song Pill when dancing (upload straight from device/gallery, saved per room!) */}
      {(mode === 'floor_dance' || mode === 'plaza_dance') && (
        <div
          style={{
            position: 'fixed',
            bottom: 84,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 900,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 999,
            background: 'var(--glass-bg)',
            border: '1px solid var(--gold-a)',
            backdropFilter: 'blur(12px)',
            fontSize: 12.5,
          }}
        >
          <span style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-main)' }}>
            {roomSongName ? `♫ ${roomSongName}` : 'No custom song yet'}
          </span>
          <label className="seg-btn active" style={{ cursor: 'pointer', padding: '5px 12px', fontSize: 12 }}>
            {roomSongName ? 'Change Song' : 'Upload Song'}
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
                  setSubtitle(`Saved "${entry.name}" for room ${roomId}!`);
                });
                e.target.value = '';
              }}
            />
          </label>
          {roomSongName && (
            <button
              className="seg-btn"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => {
                void deleteRoomSong(roomId).then(() => setRoomSong(null, null));
              }}
            >
              Remove
            </button>
          )}
        </div>
      )}
      {/* Top-Left Objectives Card (visible in explore mode) */}
      {mode === 'explore' && (
        <div className="objectives-panel">
          <ObjectiveRow icon={<ImageIcon size={14} />} label="Look back at us" done={memDone} total={3} />
          <ObjectiveRow icon={<Wind size={14} />} label="Try both rides" done={rideDone} total={2} />
          <ObjectiveRow icon={<Heart size={14} />} label="Play together" done={actDone} total={5} />
          <div className="star-chip">✨ Stars found: {foundStars.length}/5</div>
        </div>
      )}

      {/* Serif Zone Title Fade-in Banner matching video `00:30–01:48` */}
      {mode === 'explore' && zoneBanner && (
        <div className="zone-banner">{zoneBanner}</div>
      )}

      {/* Contextual poetic subtitle line (clean speaker accent when present) */}
      {subtitle && (
        <div className="world-subtitle">
          {subtitle.includes(': "') ? (
            <>
              <div className="subtitle-speaker">{subtitle.split(': "')[0]}</div>
              <div>{subtitle.split(': "')[1].replace(/"$/, '')}</div>
            </>
          ) : (
            subtitle
          )}
        </div>
      )}

      {/* Top-Right Utility Buttons + Circular Minimap */}
      <div className="top-right-cluster">
        <div className="top-utility-row">
          <button
            className="circle-glass"
            title="Multiplayer Room & Invite"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlus size={18} />
            <span className={`status-dot ${mpStatus === 'connected' ? 'on' : ''}`} />
            {remoteCount > 0 && <span className="badge-count">{remoteCount + 1}</span>}
          </button>
          <button
            className="circle-glass"
            title="Snap Polaroid Screenshot"
            onClick={() => {
              audio.playShutter();
              triggerPhotoFlash();
              window.dispatchEvent(new CustomEvent('midnight-capture'));
            }}
          >
            <Camera size={18} />
          </button>
          <button
            className="circle-glass"
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={() => {
              audio.unlock();
              toggleMute();
              audio.setMuted(!muted);
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button className="circle-glass" title="Settings & Avatars" onClick={() => setSettingsOpen(true)}>
            <SlidersHorizontal size={18} />
          </button>
          <button
            className="circle-glass"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen Game Mode'}
            onClick={() => {
              if (isFullscreen) void exitMobileGameMode();
              else void enterMobileGameMode(document.querySelector<HTMLElement>('.app-shell'));
            }}
          >
            {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>

        {mode === 'explore' && <Minimap />}
      </div>

      {/* Right-Side Vertical Social Action Stack matching references */}
      <div className="right-action-stack">
        <button
          className={`circle-glass ${micActive && !micMuted ? 'active-glow' : ''}`}
          title="Voice & Mic Status"
          onClick={() => setVoiceOpen(true)}
        >
          {micActive && !micMuted ? <Mic size={18} /> : <MicOff size={18} />}
        </button>
        <button className="circle-glass" title="Emotes & Live Chat" onClick={() => setChatOpen(true)}>
          <MessageCircleHeart size={18} />
        </button>
        <button
          className="circle-glass"
          title="Spawn &amp; New Year 2027 Celebration"
          onClick={() => {
            audio.unlock();
            setMode('explore');
            requestTeleport(-0.48, 29.2, Math.PI);
            startCountdown();
            mpClient.sendEvent('countdown');
            audio.playFirework();
            setSubtitle('Happy New Year 2027 — watch Big Ben up close!');
          }}
        >
          <Wand2 size={18} />
        </button>
      </div>

      {/* Bottom-Left Virtual Movement Joystick (responsive for touch & mouse drag!) */}
      {mode === 'explore' && <VirtualJoystick />}

      {/* Bottom-Right Golden Circular Contextual Action Button */}
      {mode === 'explore' && nearbyPrompt && (
        <div className="context-action-wrap">
          <span className="context-action-label">{nearbyPrompt.label}</span>
          <button className="context-action-btn" onClick={triggerInteraction}>
            <ActionIcon icon={nearbyPrompt.icon} />
          </button>
        </div>
      )}

      {/* Launch New Year 2027 Party button right from the Sunrise Pier bench! */}
      {mode === 'pier_bench' && !countdownActive && (
        <button
          className="btn-gold"
          style={{
            position: 'fixed',
            bottom: 84,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 920,
            padding: '12px 26px',
            fontSize: 15,
            fontWeight: 700,
            boxShadow: '0 8px 30px rgba(249, 223, 160, 0.45)',
          }}
          onClick={() => {
            audio.unlock();
            startCountdown();
            mpClient.sendEvent('countdown');
            audio.playFirework();
            setSubtitle('The New Year 2027 Launch Party has begun — watch the sky!');
          }}
        >
          Launch New Year 2027 Party
        </button>
      )}

      {/* Exit Pill for Rides / Dancing / Pier Bench / Campfire / Photo Booth */}
      {isRideOrScene && (
        <button
          className="exit-scene-pill"
          onClick={() => {
            setMode('explore');
            setSubtitle('');
          }}
        >
          {exitLabel}
        </button>
      )}

      {/* "You or me?" Couple Quiz Card matching `gameplay_053`! */}
      {mode === 'quiz' && (
        <>
          <div className="quiz-card">
            {quizComplete ? (
              <div style={{ textAlign: 'center' }}>
                <div className="quiz-step">All 5 answered!</div>
                <div className="quiz-question">Honestly, it&apos;s probably both of you together.</div>
                <button
                  className="btn-gold"
                  style={{ marginTop: 12 }}
                  onClick={() => {
                    spawnHeartBurst(WORLD_LANDMARKS.quizStage.x, 2.2, WORLD_LANDMARKS.quizStage.z, 10);
                    setMode('explore');
                  }}
                >
                  Back to island
                </button>
              </div>
            ) : (
              <>
                <div className="quiz-step">{quizIndex + 1} of {QUIZ_QUESTIONS.length}</div>
                <div className="quiz-question">
                  Who is more likely to <span>{currentQ.q}</span>
                </div>
                <div className="quiz-buttons">
                  <button
                    className="quiz-btn-blue"
                    onClick={() => {
                      answerQuiz(quizIndex, 'player');
                      spawnHeartBurst(WORLD_LANDMARKS.quizStage.x - 1.1, 2.1, WORLD_LANDMARKS.quizStage.z, 4);
                      audio.playChime(600);
                    }}
                  >
                    {playerName}
                  </button>
                  <button
                    className="quiz-btn-pink"
                    onClick={() => {
                      answerQuiz(quizIndex, 'partner');
                      spawnHeartBurst(WORLD_LANDMARKS.quizStage.x + 1.1, 2.1, WORLD_LANDMARKS.quizStage.z, 4);
                      audio.playChime(680);
                    }}
                  >
                    {partnerName}
                  </button>
                </div>
              </>
            )}
          </div>
          <button className="exit-scene-pill" onClick={() => setMode('explore')}>Stop playing</button>
        </>
      )}
    </div>
  );
}

function ObjectiveRow({ icon, label, done, total }: { icon: React.ReactNode; label: string; done: number; total: number }) {
  const pct = Math.min(100, (done / total) * 100);
  return (
    <div className="objective-row">
      <div className={`objective-icon ${done >= total ? 'complete' : ''}`}>{icon}</div>
      <div className="objective-meta">
        <div className="objective-text">
          <span>{label}</span>
          <span>{done}/{total}</span>
        </div>
        <div className="objective-bar">
          <div className="objective-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

function ActionIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'memory': return <ImageIcon size={24} />;
    case 'dance': return <Disc3 size={24} />;
    case 'balloon': return <Wind size={24} />;
    case 'boat': return <Sailboat size={24} />;
    case 'fire': return <Flame size={24} />;
    case 'quiz': return <Music size={24} />;
    case 'chai': return <Coffee size={24} />;
    case 'photo': return <Camera size={24} />;
    case 'draw': return <Pencil size={24} />;
    case 'lantern': return <Lamp size={24} />;
    case 'seat': return <Armchair size={24} />;
    case 'letter': return <Mail size={24} />;
    case 'pop': return <PartyPopper size={24} />;
    case 'firework':
    case 'countdown':
    default: return <Sparkles size={24} />;
  }
}

function VirtualJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<number | null>(null);
  const setJoystickVec = useWorldStore((s) => s.setJoystickVec);

  const updateFromClient = (cx: number, cy: number) => {
    const el = baseRef.current;
    const kn = knobRef.current;
    if (!el || !kn) return;
    const r = el.getBoundingClientRect();
    const maxR = r.width * 0.4;
    let dx = cx - (r.left + r.width / 2);
    let dy = cy - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    kn.style.transform = `translate(${dx}px, ${dy}px)`;
    setJoystickVec(dx / maxR, dy / maxR);
  };

  return (
    <div
      ref={baseRef}
      className="joystick-base"
      onPointerDown={(e) => {
        e.stopPropagation();
        activeIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeIdRef.current !== e.pointerId) return;
        activeIdRef.current = null;
        if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
        setJoystickVec(0, 0);
      }}
    >
      <div ref={knobRef} className="joystick-knob" />
    </div>
  );
}
