/**
 * Lightweight procedural Web Audio API synthesizer untuk nuansa langit malam.
 * Tanpa file MP3 dan tanpa request jaringan tambahan.
 */

const CHIME_FREQUENCIES = [523.25, 587.33, 659.25, 783.99, 987.77, 1046.5, 1174.66];
const DRONE_NOTES = [130.81, 196.0, 246.94, 293.66]; // C3, G3, B3, D4 (Cmaj9 lembut)

export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private droneOscillators: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  private chimeTimer: number | null = null;
  private pendingTimers = new Set<number>();
  private playing = false;

  private scheduleOneShot(fn: () => void, delayMs: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      fn();
    }, delayMs);
    this.pendingTimers.add(id);
  }

  private clearPendingTimers(): void {
    this.pendingTimers.forEach((id) => window.clearTimeout(id));
    this.pendingTimers.clear();
  }

  public get isPlaying(): boolean {
    return this.playing;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    return this.ctx;
  }

  private buildGraph(ctx: AudioContext): void {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);
    filter.connect(masterGain);

    // LFO lambat agar atmosfer terasa bernapas seperti angin malam
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
    lfoGain.gain.setValueAtTime(180, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const oscList: OscillatorNode[] = [];

    DRONE_NOTES.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 4.5, ctx.currentTime);

      // Volume sangat lembut agar menenangkan
      const targetLevel = idx === 0 ? 0.09 : idx === 1 ? 0.055 : 0.032;
      oscGain.gain.setValueAtTime(targetLevel, ctx.currentTime);

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      oscList.push(osc);
    });

    this.masterGain = masterGain;
    this.filterNode = filter;
    this.lfoOsc = lfo;
    this.droneOscillators = oscList;
  }

  private scheduleChime(): void {
    if (!this.playing) return;

    const delayMs = 3400 + Math.random() * 4800;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.playing) return;
      const freq = CHIME_FREQUENCIES[Math.floor(Math.random() * CHIME_FREQUENCIES.length)];
      this.playTone(freq, 0.032, 3.6);
      this.scheduleChime();
    }, delayMs);
  }

  private playTone(frequency: number, volume: number, durationSec: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(volume, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  public async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (!this.masterGain) {
      this.buildGraph(ctx);
    }

    this.playing = true;

    if (this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.45, now + 1.4);
    }

    if (this.chimeTimer === null) {
      this.scheduleChime();
    }

    return true;
  }

  public stop(): void {
    this.playing = false;

    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }

    this.clearPendingTimers();

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    }
  }

  public async toggle(): Promise<boolean> {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public playLaunchChime(): void {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.scheduleOneShot(() => this.playTone(freq, 0.06, 2.1), i * 110);
    });
  }

  public playAamiinChime(): void {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    this.playTone(659.25, 0.055, 1.8);
    this.scheduleOneShot(() => this.playTone(987.77, 0.05, 2.2), 120);
  }

  public dispose(): void {
    this.stop();
    this.droneOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    });
    this.droneOscillators = [];

    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {
        // Already stopped
      }
      this.lfoOsc = null;
    }

    this.filterNode?.disconnect();
    this.filterNode = null;
    this.masterGain?.disconnect();
    this.masterGain = null;

    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
