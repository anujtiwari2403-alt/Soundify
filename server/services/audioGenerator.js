const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;

// Convert MIDI note number to Hz
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Soft envelope helper
function envADSR(t, dur, a = 0.02, d = 0.12, s = 0.55, r = 0.15) {
  if (t < 0 || t > dur) return 0;
  if (t < a) return t / a;
  if (t < a + d) return 1 - ((t - a) / d) * (1 - s);
  if (t < dur - r) return s;
  return Math.max(0, s * ((dur - t) / r));
}

// Warm harmonic synth voice (avoids harsh aliasing)
function warmVoice(phase, style = 'pad') {
  if (style === 'bass') {
    return 0.72 * Math.sin(phase) + 0.22 * Math.sin(2 * phase) + 0.06 * Math.sin(3 * phase);
  }
  if (style === 'bell') {
    return 0.65 * Math.sin(phase) + 0.25 * Math.sin(2 * phase) + 0.1 * Math.sin(4 * phase);
  }
  if (style === 'lead') {
    return 0.6 * Math.sin(phase) + 0.25 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase) + 0.03 * Math.sin(5 * phase);
  }
  return 0.75 * Math.sin(phase) + 0.18 * Math.sin(2 * phase) + 0.07 * Math.sin(3 * phase);
}

// Deterministic pseudo-random noise for hi-hat / snare
function noiseAt(idx) {
  const x = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Generates a polyphonic 16-bit PCM WAV buffer with chords, bass, arpeggio/melody, and drums.
 */
function synthesizeTrack({
  bpm = 100,
  bars = 12,
  chords = [
    [53, 57, 60, 64],
    [52, 55, 59, 62],
    [50, 53, 57, 60],
    [48, 52, 55, 59],
  ],
  leadPattern = [0, 2, 3, 1, 2, 3, 1, 0],
  style = 'lofi',
  drumIntensity = 0.7,
}) {
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const totalSec = Math.round(bars * barSec);
  const totalSamples = totalSec * SAMPLE_RATE;
  const mix = new Float32Array(totalSamples);

  const eighthSec = beatSec / 2;
  const totalBars = Math.ceil(totalSec / barSec);

  // 1. Pad chords (one chord per bar)
  for (let b = 0; b < totalBars; b += 1) {
    const chord = chords[b % chords.length];
    const startSample = Math.floor(b * barSec * SAMPLE_RATE);
    const barSamples = Math.floor(barSec * SAMPLE_RATE);

    for (let i = 0; i < barSamples && startSample + i < totalSamples; i += 1) {
      const t = i / SAMPLE_RATE;
      const env = envADSR(t, barSec, 0.12, 0.35, 0.65, 0.25);
      let chordSum = 0;
      for (let n = 0; n < chord.length; n += 1) {
        const freq = midiToFreq(chord[n]);
        const detune = 1 + (n % 2 === 0 ? 0.0018 : -0.0018);
        chordSum += warmVoice(2 * Math.PI * freq * detune * t, 'pad');
      }
      mix[startSample + i] += (chordSum / chord.length) * env * 0.34;
    }

    // 2. Bassline (roots on beats 1 and 3, or driving 8ths for synthwave)
    const bassSteps = style === 'synthwave' || style === 'dance' ? 8 : 4;
    const bassStepSec = barSec / bassSteps;
    const rootMidi = chord[0] - 12;
    for (let s = 0; s < bassSteps; s += 1) {
      const noteMidi = s % 2 === 1 && style === 'synthwave' ? rootMidi + 12 : rootMidi;
      const freq = midiToFreq(noteMidi);
      const sStart = startSample + Math.floor(s * bassStepSec * SAMPLE_RATE);
      const sSamples = Math.floor(bassStepSec * 0.88 * SAMPLE_RATE);
      for (let i = 0; i < sSamples && sStart + i < totalSamples; i += 1) {
        const t = i / SAMPLE_RATE;
        const env = envADSR(t, bassStepSec * 0.88, 0.015, 0.1, 0.55, 0.08);
        mix[sStart + i] += warmVoice(2 * Math.PI * freq * t, 'bass') * env * 0.32;
      }
    }

    // 3. Melodic lead / arpeggio on eighth notes
    for (let e = 0; e < 8; e += 1) {
      const patternVal = leadPattern[(b * 8 + e) % leadPattern.length];
      if (patternVal === -1) continue; // rest
      const chordTone = chord[patternVal % chord.length] + 12;
      const freq = midiToFreq(chordTone);
      const eStart = startSample + Math.floor(e * eighthSec * SAMPLE_RATE);
      const noteDur = eighthSec * (style === 'ambient' ? 1.8 : 0.9);
      const eSamples = Math.floor(noteDur * SAMPLE_RATE);
      const voiceType = style === 'lofi' || style === 'jazz' ? 'bell' : 'lead';
      for (let i = 0; i < eSamples && eStart + i < totalSamples; i += 1) {
        const t = i / SAMPLE_RATE;
        const env = envADSR(t, noteDur, 0.01, 0.12, 0.35, 0.1);
        mix[eStart + i] += warmVoice(2 * Math.PI * freq * t, voiceType) * env * 0.24;
      }
    }

    // 4. Drum groove (kick, snare, closed hat)
    if (drumIntensity > 0) {
      for (let e = 0; e < 8; e += 1) {
        const eStart = startSample + Math.floor(e * eighthSec * SAMPLE_RATE);
        // Kick on 0, 4 (and syncopated 3 for lofi/dance)
        const hasKick = e === 0 || e === 4 || (style !== 'ambient' && e === 3 && b % 2 === 1);
        if (hasKick) {
          const kickLen = Math.floor(0.18 * SAMPLE_RATE);
          for (let i = 0; i < kickLen && eStart + i < totalSamples; i += 1) {
            const t = i / SAMPLE_RATE;
            const pitch = 48 + 95 * Math.exp(-t * 28);
            const kEnv = Math.exp(-t * 16);
            mix[eStart + i] += Math.sin(2 * Math.PI * pitch * t) * kEnv * 0.42 * drumIntensity;
          }
        }
        // Snare on 2 and 6
        if (e === 2 || e === 6) {
          const snareLen = Math.floor(0.14 * SAMPLE_RATE);
          for (let i = 0; i < snareLen && eStart + i < totalSamples; i += 1) {
            const t = i / SAMPLE_RATE;
            const sEnv = Math.exp(-t * 22);
            const body = Math.sin(2 * Math.PI * 185 * t) * 0.35;
            const snap = noiseAt(eStart + i) * 0.65;
            mix[eStart + i] += (body + snap) * sEnv * 0.24 * drumIntensity;
          }
        }
        // Hi-hat on all 8ths
        const hatLen = Math.floor(0.045 * SAMPLE_RATE);
        for (let i = 0; i < hatLen && eStart + i < totalSamples; i += 1) {
          const t = i / SAMPLE_RATE;
          const hEnv = Math.exp(-t * 65);
          const accent = e % 2 === 0 ? 1.0 : 0.55;
          mix[eStart + i] += noiseAt(eStart + i * 3) * hEnv * 0.08 * accent * drumIntensity;
        }
      }
    }
  }

  // Smooth master fade-in (0.4s) & fade-out (1.2s) + soft limiting
  const fadeInSamples = Math.floor(0.4 * SAMPLE_RATE);
  const fadeOutSamples = Math.floor(1.2 * SAMPLE_RATE);
  for (let i = 0; i < totalSamples; i += 1) {
    let sample = mix[i];
    if (i < fadeInSamples) {
      sample *= i / fadeInSamples;
    } else if (i > totalSamples - fadeOutSamples) {
      sample *= (totalSamples - i) / fadeOutSamples;
    }
    // Soft clip with tanh
    mix[i] = Math.tanh(sample * 0.95);
  }

  // Encode 16-bit mono PCM WAV
  const dataSize = totalSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < totalSamples; i += 1) {
    const intVal = Math.max(-32767, Math.min(32767, Math.round(mix[i] * 32767)));
    buffer.writeInt16LE(intVal, 44 + i * 2);
  }

  return { buffer, duration: totalSec };
}

function ensureGeneratedAudio(filename, options) {
  const audioDir = path.join(__dirname, '..', 'uploads', 'audio');
  fs.mkdirSync(audioDir, { recursive: true });
  const filePath = path.join(audioDir, filename);

  if (fs.existsSync(filePath)) {
    const stat = fs.statSync(filePath);
    // Calculate exact duration from WAV size (44 byte header, 2 bytes/sample @ SAMPLE_RATE)
    const duration = Math.max(1, Math.round((stat.size - 44) / (SAMPLE_RATE * 2)));
    return { url: `/uploads/audio/${filename}`, duration };
  }

  const { buffer, duration } = synthesizeTrack(options);
  fs.writeFileSync(filePath, buffer);
  return { url: `/uploads/audio/${filename}`, duration };
}

module.exports = { ensureGeneratedAudio, synthesizeTrack };
