import * as Tone from "tone";

export type ToneFallbackType =
  | "paper_tear"
  | "marker_scratch"
  | "sub_pulse"
  | "ui_ping"
  | "tension_riser";

/**
 * Procedural Tone.js fallback SFX recipes.
 *
 * Use ONLY when the curated sample library in `public/sfx/` (from
 * `D:\Youtube_Studio\1000+UR.FASTEDITOR SFX`) does not have a suitable sound—
 * for example, crisp paper tears, marker squeaks, or subtle synthetic UI pings.
 *
 * Note: For deterministic headless Remotion renders, prefer rendering a recipe
 * offline to a `.wav` buffer/file via `renderToneFallback()` in a browser preview
 * and referencing the saved asset with `<Audio />`.
 */
export async function renderToneFallback(
  type: ToneFallbackType,
  durationSec = 0.6
): Promise<Tone.ToneAudioBuffer> {
  return Tone.Offline(({ transport }) => {
    if (type === "paper_tear") {
      const filter = new Tone.Filter({ type: "bandpass", frequency: 2400, Q: 1.4 }).toDestination();
      const noise = new Tone.Noise("white").connect(filter);
      const env = new Tone.AmplitudeEnvelope({
        attack: 0.01,
        decay: 0.14,
        sustain: 0.18,
        release: 0.16,
      }).connect(filter);
      noise.connect(env);
      filter.frequency.setValueAtTime(1800, 0);
      filter.frequency.exponentialRampToValueAtTime(4200, Math.max(0.08, durationSec * 0.6));
      noise.start(0);
      env.triggerAttackRelease(Math.max(0.12, durationSec * 0.55), 0);
    } else if (type === "marker_scratch") {
      const filter = new Tone.Filter({ type: "bandpass", frequency: 3200, Q: 4.5 }).toDestination();
      const noise = new Tone.Noise("pink").connect(filter);
      noise.start(0).stop(durationSec);
    } else if (type === "sub_pulse") {
      const synth = new Tone.MembraneSynth({
        pitchDecay: 0.08,
        octaves: 5,
        envelope: { attack: 0.005, decay: 0.35, sustain: 0, release: 0.2 },
      }).toDestination();
      synth.triggerAttackRelease("C1", "8n", 0);
    } else if (type === "ui_ping") {
      const synth = new Tone.Synth({
        oscillator: { type: "sine" },
        envelope: { attack: 0.005, decay: 0.12, sustain: 0, release: 0.08 },
      }).toDestination();
      synth.triggerAttackRelease("A5", "32n", 0);
    } else {
      const synth = new Tone.Oscillator({ type: "sawtooth", frequency: 80 }).toDestination();
      const filter = new Tone.Filter({ type: "lowpass", frequency: 240 }).toDestination();
      synth.disconnect();
      synth.connect(filter);
      synth.frequency.exponentialRampToValueAtTime(420, durationSec);
      filter.frequency.exponentialRampToValueAtTime(2800, durationSec);
      synth.start(0).stop(durationSec);
    }

    transport.start(0);
  }, durationSec);
}
