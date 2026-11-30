// Original, synthesized cues; shared by live playback and offline video export.
const cues = [
  { at: 0, duration: 2.6, from: 130.81, to: 130.81, gain: 0.045, pan: 0 },
  { at: 1.3, duration: 1.4, from: 196, to: 392, gain: 0.025, pan: -0.35 },
  { at: 5.8, duration: 3.8, from: 261.63, to: 329.63, gain: 0.035, pan: -0.55 },
  { at: 5.8, duration: 3.8, from: 261.63, to: 196, gain: 0.035, pan: 0.55 },
  ...[130.81, 196, 261.63, 329.63].map((frequency) => ({
    at: 17.2,
    duration: 2.6,
    from: frequency,
    to: frequency,
    gain: 0.025,
    pan: 0,
  })),
];

export function scheduleScore(context, offset = 0) {
  const voices = [];
  const start = context.currentTime;
  for (const cue of cues) {
    if (cue.at < offset) continue;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const pan = context.createStereoPanner();
    const at = start + cue.at - offset;
    oscillator.frequency.setValueAtTime(cue.from, at);
    oscillator.frequency.exponentialRampToValueAtTime(
      cue.to,
      at + cue.duration,
    );
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(cue.gain, at + 0.18);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + cue.duration);
    pan.pan.value = cue.pan;
    oscillator.connect(envelope).connect(pan).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + cue.duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      pan.disconnect();
    };
    voices.push({ oscillator, envelope });
  }
  return () => {
    for (const { oscillator, envelope } of voices) {
      envelope.gain.cancelScheduledValues(context.currentTime);
      envelope.gain.setTargetAtTime(0, context.currentTime, 0.015);
      oscillator.stop(context.currentTime + 0.05);
    }
  };
}

export async function renderScore(duration) {
  const sampleRate = 44100;
  const context = new OfflineAudioContext(2, duration * sampleRate, sampleRate);
  scheduleScore(context);
  const buffer = await context.startRendering();
  const bytes = new ArrayBuffer(44 + buffer.length * 4);
  const view = new DataView(bytes);
  const word = (offset, text) => {
    for (let i = 0; i < text.length; i++)
      view.setUint8(offset + i, text.charCodeAt(i));
  };
  word(0, "RIFF");
  view.setUint32(4, bytes.byteLength - 8, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, bytes.byteLength - 44, true);
  for (let i = 0; i < buffer.length; i++) {
    for (let channel = 0; channel < 2; channel++) {
      const value = Math.max(
        -1,
        Math.min(1, buffer.getChannelData(channel)[i]),
      );
      view.setInt16(44 + i * 4 + channel * 2, Math.round(value * 32767), true);
    }
  }
  return new Uint8Array(bytes);
}
