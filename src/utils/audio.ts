// Web Audio procedural synthesizer for quadcopter FPV drone motors and prop wash wind
class DroneAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Oscillators for quad motors (4 motors with slight frequency spread for realistic phasing)
  private motorOscs: OscillatorNode[] = [];
  private motorGains: GainNode[] = [];
  private motorFilter: BiquadFilterNode | null = null;
  
  // Wind / prop wash noise generator
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  
  private isInitialized = false;
  private isPlaying = false;

  private init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Low pass filter to simulate acoustic body resonance and distance attenuation
      this.motorFilter = this.ctx.createBiquadFilter();
      this.motorFilter.type = 'lowpass';
      this.motorFilter.frequency.setValueAtTime(1800, this.ctx.currentTime);
      this.motorFilter.Q.setValueAtTime(3.5, this.ctx.currentTime);
      this.motorFilter.connect(this.masterGain);

      // Create 4 distinct motor frequencies (gives that distinctive quadcopter "growl" and flutter)
      const baseFreq = 160;
      const detunes = [-12, -4, 5, 14]; // Cents spread

      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
        osc.detune.setValueAtTime(detunes[i], this.ctx.currentTime);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.08, this.ctx.currentTime);

        osc.connect(g);
        g.connect(this.motorFilter);
        osc.start();

        this.motorOscs.push(osc);
        this.motorGains.push(g);
      }

      // Procedural wind/prop wash buffer (pink/brown noise)
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.11;
        b6 = white * 0.115926;
      }

      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = noiseBuffer;
      this.windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.setValueAtTime(650, this.ctx.currentTime);
      this.windFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.05, this.ctx.currentTime);

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      this.windSource.start();

      this.isInitialized = true;
    } catch {
      // Audio context might fail on non-interactive load
    }
  }

  public setEnabled(enabled: boolean, volume = 0.6) {
    if (!this.isInitialized && enabled) {
      this.init();
    }
    if (!this.ctx || !this.masterGain) return;

    if (this.ctx.state === 'suspended' && enabled) {
      this.ctx.resume();
    }

    const t = this.ctx.currentTime;
    if (enabled) {
      this.masterGain.gain.cancelScheduledValues(t);
      this.masterGain.gain.linearRampToValueAtTime(volume * 0.45, t + 0.1);
      this.isPlaying = true;
    } else {
      this.masterGain.gain.cancelScheduledValues(t);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, t + 0.1);
      this.isPlaying = false;
    }
  }

  public update(throttle: number, speedKmh: number) {
    if (!this.isPlaying || !this.ctx) return;
    const t = this.ctx.currentTime;

    // RPM frequency scaling: from idle (140 Hz) to full punch-out (540 Hz)
    const normalizedThrottle = Math.max(0.05, Math.min(1.0, throttle));
    const targetFreq = 150 + normalizedThrottle * 360 + (speedKmh / 160) * 80;

    for (let i = 0; i < this.motorOscs.length; i++) {
      this.motorOscs[i].frequency.setTargetAtTime(targetFreq, t, 0.04);
    }

    if (this.motorFilter) {
      const filterFreq = 1200 + normalizedThrottle * 2800;
      this.motorFilter.frequency.setTargetAtTime(filterFreq, t, 0.05);
    }

    // Wind rush scales strongly with ground speed
    if (this.windFilter && this.windGain) {
      const windFreq = 300 + (speedKmh / 150) * 1100;
      const windVol = 0.04 + (speedKmh / 150) * 0.22;
      this.windFilter.frequency.setTargetAtTime(windFreq, t, 0.05);
      this.windGain.gain.setTargetAtTime(windVol, t, 0.05);
    }
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
      this.isInitialized = false;
    }
  }
}

export const droneAudio = new DroneAudioEngine();
