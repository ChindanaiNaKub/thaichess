#!/usr/bin/env python3
"""Generate the ThaiChess board sound set from scratch.

All eight cues are original procedural synthesis (no recorded samples): wooden
modal taps, damped thumps, and warm ranat/khim/khong-like mallet tones. Every
cue is low-passed, soft-saturated, and loudness-matched so the palette stays
warm and comfortable under rapid repetition.

Deterministic and reproducible with numpy, scipy, and ffmpeg:

    python3 scripts/generate-sounds.py
    python3 scripts/generate-sounds.py --measure client/public/sounds/*.mp3
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy import signal

SR = 44100
PEAK_LIMIT_DB = -1.5
PEAK_LIMIT = 10.0 ** (PEAK_LIMIT_DB / 20.0)
LOUDNESS_TARGET_DB = -21.0
LOUDNESS_WINDOW_S = 0.30
ORDER = ["move", "capture", "check", "promote", "start", "end", "lowtime", "illegal"]


# ---------------------------------------------------------------------------
# Synthesis helpers
# ---------------------------------------------------------------------------


def tvec(dur: float) -> np.ndarray:
    return np.arange(int(round(SR * dur)), dtype=np.float64) / SR


def smoothstep(x: np.ndarray) -> np.ndarray:
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def attack_gate(t: np.ndarray, attack: float) -> np.ndarray:
    if attack <= 0.0:
        return np.ones_like(t)
    return smoothstep(t / attack)


def modal(
    t: np.ndarray,
    specs: list[tuple[float, float, float]],
    attack: float = 0.002,
) -> np.ndarray:
    """Sum of exponentially damped sines: (frequency, amplitude, decay tau)."""
    y = np.zeros_like(t)
    for i, (freq, amp, tau) in enumerate(specs):
        phase = 0.35 * i
        y += amp * np.sin(2.0 * np.pi * freq * t + phase) * np.exp(-t / tau)
    return y * attack_gate(t, attack)


def thump(
    t: np.ndarray,
    f_start: float,
    f_end: float,
    tau: float,
    glide: float,
    attack: float = 0.0012,
) -> np.ndarray:
    """Low body hit with an exponential pitch fall."""
    freq = f_end + (f_start - f_end) * np.exp(-t / glide)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t / tau) * attack_gate(t, attack)


def band_noise(
    n: int,
    lo: float,
    hi: float,
    seed: int,
    tau: float,
    attack: float = 0.0008,
) -> np.ndarray:
    """Band-limited noise burst, normalised to unit peak."""
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    nyq = SR / 2.0
    hi = min(hi, nyq * 0.9)
    sos = signal.butter(2, [lo / nyq, hi / nyq], btype="bandpass", output="sos")
    y = signal.sosfilt(sos, x)
    y /= np.max(np.abs(y)) + 1e-12
    t = np.arange(n, dtype=np.float64) / SR
    return y * np.exp(-t / tau) * attack_gate(t, attack)


def lowpass(y: np.ndarray, cutoff: float, order: int = 4) -> np.ndarray:
    sos = signal.butter(order, cutoff / (SR / 2.0), btype="low", output="sos")
    return signal.sosfilt(sos, y)


def highpass(y: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff / (SR / 2.0), btype="high", output="sos")
    return signal.sosfilt(sos, y)


def warm_saturate(y: np.ndarray, drive: float = 1.5, bias: float = 0.06) -> np.ndarray:
    """Soft tanh saturation with a touch of asymmetry for even-harmonic warmth."""
    y = y / (np.max(np.abs(y)) + 1e-12)
    shaped = np.tanh(drive * (y + bias)) - math.tanh(drive * bias)
    shaped = shaped / (np.max(np.abs(shaped)) + 1e-12)
    return shaped - np.mean(shaped)


def finish(
    y: np.ndarray,
    dur: float,
    lowpass_hz: float,
    fade_out: float = 0.02,
    drive: float = 1.5,
    bias: float = 0.06,
) -> np.ndarray:
    n = int(round(SR * dur))
    if len(y) < n:
        y = np.pad(y, (0, n - len(y)))
    else:
        y = y[:n].copy()
    y = highpass(y, 32.0)
    y = lowpass(y, lowpass_hz)
    y = warm_saturate(y, drive=drive, bias=bias)
    y = lowpass(y, lowpass_hz)
    fade_n = min(int(round(fade_out * SR)), n)
    if fade_n > 1:
        y[-fade_n:] *= 0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, fade_n)))
    fade_in_n = min(int(round(0.0004 * SR)), n)
    if fade_in_n > 1:
        y[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n)
    return y - np.mean(y)


# ---------------------------------------------------------------------------
# Warm Thai-flavoured mallet voice (ranat / khim hybrid)
# ---------------------------------------------------------------------------


def warm_mallet_note(
    dur: float,
    freq: float,
    seed: int,
    tau_scale: float = 1.0,
    mallet: float = 0.18,
    bright: float = 1.0,
) -> np.ndarray:
    t = tvec(dur)
    y = modal(
        t,
        [
            (freq, 1.0, 0.17 * tau_scale),
            (freq * 2.0, 0.28 * bright, 0.085 * tau_scale),
            (freq * 3.01, 0.11 * bright, 0.048 * tau_scale),
            (freq * 4.02, 0.045 * bright, 0.026 * tau_scale),
            (freq * 0.5, 0.22, 0.06 * tau_scale),
        ],
        attack=0.0016,
    )
    y += mallet * band_noise(len(t), 420, 1500, seed=seed, tau=0.0045, attack=0.0008)
    y += 0.14 * thump(t, freq * 0.7, freq * 0.5, 0.018, 0.008, attack=0.0012)
    return y


def place(dst: np.ndarray, src: np.ndarray, at_s: float, gain: float = 1.0) -> None:
    start = int(round(at_s * SR))
    end = min(len(dst), start + len(src))
    if end > start:
        dst[start:end] += gain * src[: end - start]


# ---------------------------------------------------------------------------
# The eight cues
# ---------------------------------------------------------------------------


def make_move() -> np.ndarray:
    """Soft wooden tap: light piece set down on a wooden board."""
    dur = 0.14
    t = tvec(dur)
    y = 0.92 * thump(t, 178, 110, 0.028, 0.018, attack=0.0012)
    y += modal(
        t,
        [(332, 0.62, 0.036), (566, 0.27, 0.025), (905, 0.13, 0.017), (1280, 0.055, 0.012)],
        attack=0.0012,
    )
    y += 0.46 * band_noise(len(t), 240, 1350, seed=11, tau=0.010, attack=0.0008)
    return finish(y, dur, lowpass_hz=2600, fade_out=0.02, drive=1.5)


def make_capture() -> np.ndarray:
    """Heavier, deeper double knock: captured piece lifted, then stacked off-board."""
    dur = 0.32
    t = tvec(dur)
    y = 0.88 * thump(t, 148, 84, 0.050, 0.022, attack=0.0015)
    y += modal(
        t,
        [(198, 0.86, 0.055), (336, 0.44, 0.036), (520, 0.23, 0.024), (795, 0.085, 0.015)],
        attack=0.0015,
    )
    y += 0.52 * band_noise(len(t), 170, 900, seed=23, tau=0.016, attack=0.001)

    off = int(round(0.028 * SR))
    t2 = t[: len(t) - off]
    knock = 0.38 * thump(t2, 150, 92, 0.032, 0.018, attack=0.0015)
    knock += modal(t2, [(228, 0.24, 0.032), (390, 0.11, 0.021)], attack=0.0015)
    knock += 0.16 * band_noise(len(t2), 180, 700, seed=29, tau=0.009, attack=0.0008)
    y[off:] += knock
    return finish(y, dur, lowpass_hz=1800, fade_out=0.03, drive=1.6)


def make_check() -> np.ndarray:
    """Alert but warm: rising fifth (D4 -> A4) on a soft ranat/khim mallet."""
    dur = 0.46
    y = np.zeros(int(round(SR * dur)))
    place(y, warm_mallet_note(0.40, 293.66, seed=31, tau_scale=0.9, mallet=0.16), 0.0, 0.9)
    place(y, warm_mallet_note(0.34, 440.00, seed=37, tau_scale=1.05, mallet=0.18), 0.105, 1.0)
    return finish(y, dur, lowpass_hz=2800, fade_out=0.035, drive=1.35)


def make_promote() -> np.ndarray:
    """Gentle rising warm arpeggio (C4-E4-G4-C5)."""
    dur = 0.66
    y = np.zeros(int(round(SR * dur)))
    notes = [
        (261.63, 0.000, 0.80, 0.85),
        (329.63, 0.092, 0.80, 0.88),
        (392.00, 0.184, 0.85, 0.92),
        (523.25, 0.276, 1.15, 1.00),
    ]
    for i, (freq, at, tau_scale, gain) in enumerate(notes):
        note = warm_mallet_note(0.38, freq, seed=41 + i, tau_scale=tau_scale, mallet=0.16)
        place(y, note, at, gain)
    return finish(y, dur, lowpass_hz=2800, fade_out=0.045, drive=1.35)


def make_start() -> np.ndarray:
    """Soft low gong/knock: wooden knock followed by a warm khong-like bloom."""
    dur = 0.76
    t = tvec(dur)
    y = np.zeros_like(t)

    knock_t = tvec(0.16)
    knock = 0.55 * thump(knock_t, 165, 104, 0.036, 0.02, attack=0.002)
    knock += modal(knock_t, [(214, 0.34, 0.04), (344, 0.18, 0.028), (528, 0.08, 0.018)], attack=0.002)
    knock += 0.22 * band_noise(len(knock_t), 180, 800, seed=53, tau=0.012, attack=0.001)
    place(y, knock, 0.0, 1.0)

    gong = modal(
        t,
        [
            (130.81, 0.72, 0.34),
            (196.20, 0.52, 0.29),
            (261.60, 0.62, 0.24),
            (392.00, 0.30, 0.17),
            (523.25, 0.14, 0.11),
            (659.30, 0.06, 0.075),
        ],
        attack=0.010,
    )
    gong += 0.16 * band_noise(len(t), 200, 760, seed=59, tau=0.022, attack=0.006)
    place(y, gong, 0.018, 0.85)
    return finish(y, dur, lowpass_hz=2000, fade_out=0.06, drive=1.4)


def make_end() -> np.ndarray:
    """Warm resolving cadence: G4-E4-C4 over a soft low C3 bloom."""
    dur = 0.78
    y = np.zeros(int(round(SR * dur)))
    place(y, warm_mallet_note(0.40, 392.00, seed=61, tau_scale=0.85, mallet=0.15), 0.000, 0.82)
    place(y, warm_mallet_note(0.42, 329.63, seed=67, tau_scale=0.95, mallet=0.15), 0.115, 0.88)
    place(y, warm_mallet_note(0.50, 261.63, seed=71, tau_scale=1.25, mallet=0.15), 0.235, 0.96)

    t = tvec(dur - 0.235)
    bloom = modal(
        t,
        [
            (130.81, 0.58, 0.30),
            (196.00, 0.24, 0.24),
            (261.63, 0.34, 0.22),
            (392.00, 0.10, 0.14),
        ],
        attack=0.012,
    )
    place(y, bloom, 0.235, 0.9)
    return finish(y, dur, lowpass_hz=2400, fade_out=0.07, drive=1.35)


def make_lowtime() -> np.ndarray:
    """Muted low woodblock tick: audible under pressure, never piercing."""
    dur = 0.095
    t = tvec(dur)
    y = 0.32 * thump(t, 265, 190, 0.012, 0.006, attack=0.001)
    y += modal(
        t,
        [(640, 1.0, 0.019), (985, 0.30, 0.011), (1420, 0.10, 0.007)],
        attack=0.001,
    )
    y += 0.36 * band_noise(len(t), 450, 1600, seed=79, tau=0.004, attack=0.0008)
    return finish(y, dur, lowpass_hz=2200, fade_out=0.014, drive=1.5)


def make_illegal() -> np.ndarray:
    """Dull low double knock: a quiet, rounded 'no' with no error beep."""
    dur = 0.20
    y = np.zeros(int(round(SR * dur)))

    def pulse(freq: float, seed: int) -> np.ndarray:
        t = tvec(0.11)
        body = modal(
            t,
            [
                (freq, 0.85, 0.040),
                (freq * 2.0, 0.46, 0.031),
                (freq * 3.0, 0.23, 0.023),
                (freq * 4.0, 0.10, 0.016),
            ],
            attack=0.004,
        )
        body += 0.42 * thump(t, freq * 1.15, freq * 0.82, 0.036, 0.016, attack=0.003)
        body += 0.20 * band_noise(len(t), 180, 560, seed=seed, tau=0.008, attack=0.0015)
        return body

    place(y, pulse(186.0, seed=83), 0.0, 1.0)
    place(y, pulse(157.0, seed=89), 0.078, 0.82)
    return finish(y, dur, lowpass_hz=900, fade_out=0.03, drive=1.5)


BUILDERS = {
    "move": make_move,
    "capture": make_capture,
    "check": make_check,
    "promote": make_promote,
    "start": make_start,
    "end": make_end,
    "lowtime": make_lowtime,
    "illegal": make_illegal,
}


# ---------------------------------------------------------------------------
# Loudness, encoding, and analysis
# ---------------------------------------------------------------------------


def a_weight_gain(freq: np.ndarray) -> np.ndarray:
    f = np.maximum(freq, 1e-6)
    f2 = f * f
    num = (12194.0**2) * (f2 * f2)
    den = (
        (f2 + 20.6**2)
        * np.sqrt((f2 + 107.7**2) * (f2 + 737.9**2))
        * (f2 + 12194.0**2)
    )
    return (num / den) * (10.0 ** (2.0 / 20.0))


def a_weighted_rms_db(y: np.ndarray, window: float = LOUDNESS_WINDOW_S) -> float:
    n = int(round(window * SR))
    seg = y[:n].astype(np.float64)
    if len(seg) < n:
        seg = np.pad(seg, (0, n - len(seg)))
    spec = np.fft.rfft(seg)
    freq = np.fft.rfftfreq(n, 1.0 / SR)
    weighted = np.fft.irfft(spec * a_weight_gain(freq), n)
    rms = float(np.sqrt(np.mean(weighted**2)))
    return 20.0 * math.log10(rms + 1e-12)


def master(y: np.ndarray) -> np.ndarray:
    y = y / (np.max(np.abs(y)) + 1e-12)
    for _ in range(12):
        y = y / (np.max(np.abs(y)) + 1e-12)
        gain_db = LOUDNESS_TARGET_DB - a_weighted_rms_db(y)
        y = y * (10.0 ** (gain_db / 20.0))
        peak = float(np.max(np.abs(y)))
        if peak > PEAK_LIMIT:
            y = PEAK_LIMIT * np.tanh(y / PEAK_LIMIT)
        else:
            break
    peak = float(np.max(np.abs(y)))
    if peak > PEAK_LIMIT:
        y *= PEAK_LIMIT / peak
    return y


def encode_mp3(pcm: np.ndarray, out_path: Path) -> None:
    pcm16 = np.clip(np.round(pcm * 32767.0), -32768, 32767).astype("<i2")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "s16le",
        "-ar",
        str(SR),
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "64k",
        "-map_metadata",
        "-1",
        "-id3v2_version",
        "0",
        str(out_path),
    ]
    proc = subprocess.run(cmd, input=pcm16.tobytes(), capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {out_path}: {proc.stderr.decode()}")


def decode_audio(path: Path) -> np.ndarray:
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(path),
        "-f",
        "f32le",
        "-ac",
        "1",
        "-ar",
        str(SR),
        "pipe:1",
    ]
    proc = subprocess.run(cmd, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg decode failed for {path}: {proc.stderr.decode()}")
    return np.frombuffer(proc.stdout, dtype="<f4").astype(np.float64)


def analyze(path: Path) -> dict:
    y = decode_audio(path)
    if len(y) == 0:
        raise ValueError(f"empty audio: {path}")
    n = len(y)
    dur = n / SR
    rms = float(np.sqrt(np.mean(y**2)))
    peak = float(np.max(np.abs(y)))
    window = np.hanning(n)
    mag = np.abs(np.fft.rfft(y * window))
    power = mag**2
    freq = np.fft.rfftfreq(n, 1.0 / SR)
    audible = freq >= 20.0
    f_aud = freq[audible]
    mag_aud = mag[audible]
    pow_aud = power[audible]
    dominant_hz = float(f_aud[int(np.argmax(mag_aud))])
    centroid_hz = float(np.sum(f_aud * mag_aud) / (np.sum(mag_aud) + 1e-12))
    energy_total = float(np.sum(pow_aud)) + 1e-12
    above_4k = float(np.sum(pow_aud[f_aud > 4000.0]) / energy_total)
    above_2k = float(np.sum(pow_aud[f_aud > 2000.0]) / energy_total)
    return {
        "file": path.name,
        "duration_s": round(dur, 3),
        "peak_dbfs": round(20.0 * math.log10(peak + 1e-12), 2),
        "rms": round(rms, 4),
        "loudness_db": round(a_weighted_rms_db(y), 2),
        "dominant_hz": round(dominant_hz, 1),
        "centroid_hz": round(centroid_hz, 1),
        "above_4k": round(above_4k, 4),
        "above_2k": round(above_2k, 4),
        "kb": round(path.stat().st_size / 1024.0, 1),
    }


def format_table(rows: list[dict]) -> str:
    header = (
        f"{'file':<12} {'dur(s)':>6} {'peak':>7} {'loud':>7} {'dom(Hz)':>8} "
        f"{'cent(Hz)':>8} {'>4k%':>6} {'>2k%':>6} {'KB':>5}"
    )
    lines = [header, "-" * len(header)]
    for r in rows:
        lines.append(
            f"{r['file']:<12} {r['duration_s']:>6.3f} {r['peak_dbfs']:>7.2f} "
            f"{r['loudness_db']:>7.2f} {r['dominant_hz']:>8.1f} {r['centroid_hz']:>8.1f} "
            f"{r['above_4k'] * 100:>5.2f}% {r['above_2k'] * 100:>5.2f}% {r['kb']:>5.1f}"
        )
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out-dir",
        default=str(Path(__file__).resolve().parent.parent / "client" / "public" / "sounds"),
        help="directory for generated mp3 files",
    )
    parser.add_argument(
        "--measure",
        nargs="+",
        metavar="MP3",
        help="only measure existing files and print metrics",
    )
    parser.add_argument("--json", action="store_true", help="print metrics as JSON")
    parser.add_argument(
        "--wav-dir",
        help="also write pre-encode 16-bit wav copies (for analysis/audition)",
    )
    args = parser.parse_args()

    if args.measure:
        rows = [analyze(Path(p)) for p in args.measure]
        if args.json:
            print(json.dumps(rows, indent=2))
        else:
            print(format_table(rows))
        return 0

    out_dir = Path(args.out_dir)
    rows = []
    for name in ORDER:
        raw = BUILDERS[name]()
        mastered = master(raw)
        if args.wav_dir:
            wav_dir = Path(args.wav_dir)
            wav_dir.mkdir(parents=True, exist_ok=True)
            pcm16 = np.clip(np.round(mastered * 32767.0), -32768, 32767).astype("<i2")
            with wave.open(str(wav_dir / f"{name}.wav"), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(SR)
                wf.writeframes(pcm16.tobytes())
        out_path = out_dir / f"{name}.mp3"
        encode_mp3(mastered, out_path)
        rows.append(analyze(out_path))

    if args.json:
        print(json.dumps(rows, indent=2))
    else:
        print(format_table(rows))
    return 0


if __name__ == "__main__":
    sys.exit(main())
