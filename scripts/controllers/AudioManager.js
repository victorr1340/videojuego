export class AudioManager {
  constructor() {
    this.context = null;
    this.isMuted = false;
  }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }
      this.context = new AudioContextClass();
    }
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  playTone({ frequency, endFrequency = frequency, duration, type = 'sine', volume = 0.2, delay = 0 }) {
    if (!this.context || this.isMuted) {
      return;
    }

    const startTime = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  playKick(strength) {
    this.playTone({
      frequency: 160 + 200 * strength,
      endFrequency: 60,
      duration: 0.1,
      type: 'triangle',
      volume: 0.25 + 0.2 * strength,
    });
  }

  playGoal() {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      this.playTone({ frequency, duration: 0.25, type: 'square', volume: 0.08, delay: index * 0.12 });
    });
  }

  playWhistle() {
    this.playTone({ frequency: 2100, endFrequency: 1900, duration: 0.35, type: 'square', volume: 0.05 });
  }
}
