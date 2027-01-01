"""Cut the recorded board cues out of CC0 field recordings.

The six recorded cues (move, capture, check, start, end, lowtime) come from the
Freesound recordings listed in SOURCES below (all CC0 1.0 — see
client/public/sounds/CREDITS.md). Download each one into SOURCE_DIR and decode
it to 44.1 kHz mono WAV (macOS: afconvert, Linux: ffmpeg), then run:

    python3 scripts/build-recorded-sounds.py

Set SOURCE_DIR=/path/to/raw-wavs to point at the decoded recordings. promote
and illegal are synthesized separately by scripts/generate-sounds.py.
"""

from __future__ import annotations

import os
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt

SR = 44100
SOURCE_DIR = os.environ.get("SOURCE_DIR", os.path.expanduser("~/.capy/work/sfx-sources"))
OUT_DIR = Path(__file__).resolve().parent.parent / "client" / "public" / "sounds"

SOURCES = {
    "close": {
        "file": "733927.wav",
        "title": "Chess Pieces Move (Close)",
        "author": "JJTaynos",
        "url": "https://freesound.org/people/JJTaynos/sounds/733927/",
    },
    "far": {
        "file": "733932.wav",
        "title": "Chess Pieces Move (Far)",
        "author": "JJTaynos",
        "url": "https://freesound.org/people/JJTaynos/sounds/733932/",
    },
    "knockover": {
        "file": "707342.wav",
        "title": "Forcefully knocking over chess piece, with roll",
        "author": "mht23SD",
        "url": "https://freesound.org/people/mht23SD/sounds/707342/",
    },
    "boardstart": {
        "file": "546121.wav",
        "title": "Board Start",
        "author": "el_boss",
        "url": "https://freesound.org/people/el_boss/sounds/546121/",
    },
}

_cache: dict[str, np.ndarray] = {}


def load(source: str) -> np.ndarray:
    if source not in _cache:
        path = os.path.join(SOURCE_DIR, SOURCES[source]["file"])
        handle = wave.open(path)
        assert handle.getframerate() == SR, f"{path} must be decoded to 44.1 kHz"
        raw = handle.readframes(handle.getnframes())
        _cache[source] = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    return _cache[source]


def trim_lead(clip: np.ndarray, *, pre_roll: float = 0.001, floor_db: float = -34.0) -> np.ndarray:
    """Start the clip on the knock itself so playback carries no dead air."""
    peak = np.max(np.abs(clip)) or 1.0
    threshold = peak * 10.0 ** (floor_db / 20.0)
    audible = np.flatnonzero(np.abs(clip) >= threshold)
    if audible.size == 0:
        return clip
    onset = max(0, int(audible[0]) - int(pre_roll * SR))
    return clip[onset:]


def hit(
    source: str,
    start: float,
    length: float,
    *,
    pitch: float = 1.0,
    fade: float = 0.06,
    lowpass_hz: float = 13000.0,
    attack: float = 0.0015,
) -> np.ndarray:
    """One recorded knock: a slice of the source, optionally re-pitched."""
    clip = load(source)[int(start * SR) : int((start + length) * SR)].copy()
    if pitch != 1.0:
        # Re-sampling by a ratio is how a tape speed change sounds: shorter and
        # higher when pitch > 1, longer and lower when pitch < 1.
        up, down = 100, int(round(100 / pitch))
        clip = resample_poly(clip, up, down)
    highpass = butter(2, 110.0, btype="high", fs=SR, output="sos")
    lowpass = butter(2, lowpass_hz, btype="low", fs=SR, output="sos")
    clip = sosfilt(lowpass, sosfilt(highpass, clip))
    clip = trim_lead(clip)
    head = max(1, int(attack * SR))
    clip[:head] *= np.linspace(0.0, 1.0, head)
    tail = min(len(clip), max(1, int(fade * SR)))
    clip[-tail:] *= np.linspace(1.0, 0.0, tail) ** 2
    return clip


def sequence(total: float, events: list[tuple[float, np.ndarray]]) -> np.ndarray:
    out = np.zeros(int(total * SR))
    for offset, clip in events:
        start = int(round(offset * SR))
        end = min(len(out), start + len(clip))
        out[start:end] += clip[: end - start]
    return out


def write_wav(name: str, signal: np.ndarray, target_rms: float = 0.075) -> None:
    """Level-match by loudness, then keep the peak short of clipping."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rms = np.sqrt(np.mean(signal**2)) or 1.0
    peak = np.max(np.abs(signal)) or 1.0
    signal = signal * min(target_rms / rms, 0.96 / peak)
    path = OUT_DIR / name
    with wave.open(str(path), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes((signal * 32767.0).astype("<i2").tobytes())
    print(f"{name:16s} {len(signal) / SR * 1000:5.0f} ms")


def main() -> None:
    # Single piece set down on the wooden board.
    write_wav("move.wav", hit("close", 24.375, 0.20), target_rms=0.06)

    # Pawn takes pawn: one wooden piece knocks into another and lifts off the
    # board — two knocks 56 ms apart, both short, no ring or rattle.
    write_wav(
        "capture.wav",
        sequence(
            0.22,
            [
                (0.0, hit("close", 40.950, 0.14, fade=0.03)),
                (0.056, hit("close", 30.130, 0.15, pitch=0.94, fade=0.05)),
            ],
        ),
    )

    # Two firm knocks — a piece put down, then a second one right after it.
    write_wav(
        "check.wav",
        sequence(
            0.42,
            [
                (0.0, hit("close", 38.405, 0.20)),
                (0.125, hit("far", 14.345, 0.18, pitch=1.06)),
            ],
        ),
    )

    # Three placements falling in pitch, the last one a knocked-over piece.
    write_wav(
        "end.wav",
        sequence(
            0.80,
            [
                (0.0, hit("close", 38.405, 0.20)),
                (0.17, hit("close", 24.375, 0.22, pitch=0.94)),
                (0.36, hit("knockover", 0.205, 0.48, pitch=0.92, fade=0.14)),
            ],
        ),
    )

    # Pieces being set out at the start of a game.
    write_wav("start.wav", hit("boardstart", 0.02, 0.50, fade=0.10))

    # Quiet, distant knock with a short decay for the last-ten-seconds tick.
    write_wav(
        "lowtime.wav",
        hit("far", 14.345, 0.17, pitch=1.08, fade=0.09),
        target_rms=0.03,
    )


if __name__ == "__main__":
    main()
