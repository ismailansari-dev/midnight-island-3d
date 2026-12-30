import { useWorldStore } from '../store/useWorldStore';

/**
 * Local microphone tester + honest LiveKit Open Source integration boundary.
 * Recording is NEVER enabled. No voice audio is transmitted unless a LiveKit URL + token are configured.
 */
class VoiceManager {
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private audioCtx: AudioContext | null = null;

  async enableLocalMic() {
    const store = useWorldStore.getState();
    if (!navigator.mediaDevices?.getUserMedia) {
      store.setVoiceState({ voiceError: 'Microphone API unavailable in this browser.', micActive: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.stream = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      store.setVoiceState({ micActive: true, micMuted: false, voiceError: '' });
      this.pollLevel();
    } catch (err) {
      store.setVoiceState({
        micActive: false,
        micMuted: true,
        voiceError: err instanceof Error ? err.message : 'Microphone permission denied.',
      });
    }
  }

  private pollLevel() {
    if (!this.analyser) return;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const loop = () => {
      if (!this.analyser) return;
      this.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const level = Math.min(1, sum / (data.length * 90));
      const { micMuted } = useWorldStore.getState();
      useWorldStore.getState().setVoiceState({ micLevel: micMuted ? 0 : level });
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  toggleMute() {
    const s = useWorldStore.getState();
    if (!s.micActive) {
      void this.enableLocalMic();
      return;
    }
    const nextMuted = !s.micMuted;
    this.stream?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    s.setVoiceState({ micMuted: nextMuted, micLevel: nextMuted ? 0 : s.micLevel });
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.analyser = null;
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    useWorldStore.getState().setVoiceState({ micActive: false, micMuted: true, micLevel: 0 });
  }
}

export const voiceManager = new VoiceManager();
