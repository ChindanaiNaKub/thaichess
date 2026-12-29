import type { OcrBoardCorners } from './makrukOcr';

const GRID_LINE_COUNT = 9;
const MIN_GRID_SPACING = 6;
const PEAK_THRESHOLD = 1;
const STRONG_PEAK_THRESHOLD = 2.5;
const STRIP_COLOR_TOLERANCE = 30;

interface CombGrid {
  spacing: number;
  intercept: number;
  firstIndex: number;
  lastIndex: number;
}

function lineProfile(luminance: Float32Array, width: number, height: number, horizontal: boolean): Float32Array {
  const length = horizontal ? height : width;
  const span = horizontal ? width : height;
  const profile = new Float32Array(length);
  const at = (index: number, across: number) => (
    horizontal ? luminance[index * width + across] : luminance[across * width + index]
  );
  for (let index = 2; index < length - 2; index += 1) {
    let total = 0;
    for (let across = 0; across < span; across += 1) {
      const neighbour = Math.min(at(index - 2, across), at(index + 2, across));
      const darkness = neighbour - at(index, across);
      if (darkness > 0) total += darkness;
    }
    profile[index] = total / span;
  }
  const smoothed = new Float32Array(length);
  for (let index = 2; index < length - 2; index += 1) {
    smoothed[index] = (
      profile[index - 2] + 2 * profile[index - 1] + 3 * profile[index] + 2 * profile[index + 1] + profile[index + 2]
    ) / 9;
  }
  return smoothed;
}

function findPeaks(profile: Float32Array): number[] {
  const peaks: number[] = [];
  for (let index = 2; index < profile.length - 2; index += 1) {
    const value = profile[index];
    if (value < PEAK_THRESHOLD) continue;
    if (value < profile[index - 1] || value < profile[index + 1]) continue;
    if (value < profile[index - 2] || value < profile[index + 2]) continue;
    peaks.push(index);
  }
  return peaks;
}

function longestEvenRun(hits: number[], spacing: number, tolerance: number): number[] {
  let run: number[] = [];
  let best: number[] = [];
  for (const hit of hits) {
    if (run.length === 0 || Math.abs(hit - run[run.length - 1] - spacing) <= tolerance) {
      run.push(hit);
    } else {
      run = [hit];
    }
    if (run.length > best.length) best = run;
  }
  return best;
}

function findCombCandidates(profile: Float32Array, peaks: number[]): CombGrid[] {
  const strong = peaks.filter(position => profile[position] >= STRONG_PEAK_THRESHOLD);
  if (strong.length < 2) return [];
  const candidates: Array<CombGrid & { score: number }> = [];
  for (let i = 0; i < strong.length; i += 1) {
    for (let j = i + 1; j < strong.length; j += 1) {
      const distance = strong[j] - strong[i];
      for (const divisor of [1, 2]) {
        const spacing = distance / divisor;
        if (spacing < MIN_GRID_SPACING) continue;
        const tolerance = Math.max(1.5, spacing * 0.12);
        const hitSet = new Set<number>();
        for (let multiple = -GRID_LINE_COUNT; multiple <= GRID_LINE_COUNT; multiple += 1) {
          const expected = strong[i] + multiple * spacing;
          if (expected < 1 || expected > profile.length - 2) continue;
          let match = -1;
          let matchDistance = Infinity;
          for (const candidate of strong) {
            const delta = Math.abs(candidate - expected);
            if (delta <= tolerance && delta < matchDistance) {
              match = candidate;
              matchDistance = delta;
            }
          }
          if (match >= 0) hitSet.add(match);
        }
        const hits = [...hitSet].sort((left, right) => left - right);
        const run = longestEvenRun(hits, spacing, tolerance);
        if (run.length < 4) continue;
        const base = run[0];
        const indices = run.map(position => Math.round((position - base) / spacing));
        let indexMean = 0;
        let positionMean = 0;
        for (let k = 0; k < run.length; k += 1) {
          indexMean += indices[k];
          positionMean += run[k];
        }
        indexMean /= run.length;
        positionMean /= run.length;
        let covariance = 0;
        let variance = 0;
        for (let k = 0; k < run.length; k += 1) {
          covariance += (indices[k] - indexMean) * (run[k] - positionMean);
          variance += (indices[k] - indexMean) ** 2;
        }
        const fittedSpacing = variance === 0 ? spacing : covariance / variance;
        const fittedIntercept = positionMean - fittedSpacing * indexMean;
        let residual = 0;
        for (let k = 0; k < run.length; k += 1) {
          residual += Math.abs(run[k] - (fittedSpacing * indices[k] + fittedIntercept));
        }
        residual /= run.length;
        const score = run.length * 3 - residual * 4 + fittedSpacing * 0.1;
        candidates.push({
          score,
          spacing: fittedSpacing,
          intercept: fittedIntercept,
          firstIndex: Math.min(...indices),
          lastIndex: Math.max(...indices),
        });
      }
    }
  }
  candidates.sort((left, right) => right.score - left.score);
  const seen = new Set<string>();
  const unique: CombGrid[] = [];
  for (const candidate of candidates) {
    const key = `${Math.round(candidate.spacing)}:${Math.round(candidate.intercept % candidate.spacing)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(candidate);
    if (unique.length >= 6) break;
  }
  return unique;
}

function stripMedian(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  horizontal: boolean,
  a: number,
  b: number,
  lower: number,
  upper: number,
): [number, number, number] | null {
  const start = Math.round(a);
  const end = Math.round(b);
  const margin = Math.max(1, Math.floor((end - start) / 4));
  const innerStart = start + margin;
  const innerEnd = end - margin;
  if (innerEnd <= innerStart) return null;
  const low = Math.max(0, Math.round(lower));
  const high = Math.min((horizontal ? width : height) - 1, Math.round(upper));
  if (high < low) return null;
  const channels: [number[], number[], number[]] = [[], [], []];
  for (let along = Math.max(0, innerStart); along < Math.min(horizontal ? height : width, innerEnd); along += 1) {
    for (let across = low; across <= high; across += 1) {
      const pixel = horizontal ? (along * width + across) * 4 : (across * width + along) * 4;
      channels[0].push(pixels[pixel]);
      channels[1].push(pixels[pixel + 1]);
      channels[2].push(pixels[pixel + 2]);
    }
  }
  if (channels[0].length === 0) return null;
  return channels.map(values => {
    values.sort((left, right) => left - right);
    return values[Math.floor(values.length / 2)];
  }) as [number, number, number];
}

function colorDistance(left: [number, number, number], right: [number, number, number]): number {
  return (Math.abs(left[0] - right[0]) + Math.abs(left[1] - right[1]) + Math.abs(left[2] - right[2])) / 3;
}

function extendAxis(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  horizontal: boolean,
  start: number,
  end: number,
  spacing: number,
  otherLow: number,
  otherHigh: number,
): [number, number] {
  let low = start;
  let high = end;
  const axisLength = horizontal ? height : width;
  for (;;) {
    const candidate = low - spacing;
    if (candidate < 1) break;
    const reference = stripMedian(pixels, width, height, horizontal, low, low + spacing, otherLow, otherHigh);
    const strip = stripMedian(pixels, width, height, horizontal, candidate, low, otherLow, otherHigh);
    if (!reference || !strip || colorDistance(reference, strip) > STRIP_COLOR_TOLERANCE) break;
    low = candidate;
  }
  for (;;) {
    const candidate = high + spacing;
    if (candidate > axisLength - 2) break;
    const reference = stripMedian(pixels, width, height, horizontal, high - spacing, high, otherLow, otherHigh);
    const strip = stripMedian(pixels, width, height, horizontal, high, candidate, otherLow, otherHigh);
    if (!reference || !strip || colorDistance(reference, strip) > STRIP_COLOR_TOLERANCE) break;
    high = candidate;
  }
  return [low, high];
}

function evenlySpacedLines(start: number, end: number, cells: number): number[] {
  return Array.from({ length: GRID_LINE_COUNT }, (_, index) => start + ((end - start) * index) / cells);
}

/**
 * Locates the 8x8 board grid in a downscaled RGBA image by finding the comb of
 * evenly spaced grid lines. Returns normalised board corners, or null when no
 * regular grid is found.
 */
export function detectOcrBoardGrid(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): OcrBoardCorners | null {
  if (width < 80 || height < 80) return null;
  const luminance = new Float32Array(width * height);
  for (let index = 0; index < width * height; index += 1) {
    const pixel = index * 4;
    luminance[index] = 0.299 * pixels[pixel] + 0.587 * pixels[pixel + 1] + 0.114 * pixels[pixel + 2];
  }
  const horizontalProfile = lineProfile(luminance, width, height, true);
  const verticalProfile = lineProfile(luminance, width, height, false);
  const horizontalCandidates = findCombCandidates(horizontalProfile, findPeaks(horizontalProfile));
  const verticalCandidates = findCombCandidates(verticalProfile, findPeaks(verticalProfile));
  for (const horizontalComb of horizontalCandidates) {
    for (const verticalComb of verticalCandidates) {
      const corners = tryGrid(pixels, width, height, horizontalComb, verticalComb);
      if (corners) return corners;
    }
  }
  return null;
}

function tryGrid(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  horizontalComb: CombGrid,
  verticalComb: CombGrid,
): OcrBoardCorners | null {
  const horizontalStart = horizontalComb.intercept + horizontalComb.spacing * horizontalComb.firstIndex;
  const horizontalEnd = horizontalComb.intercept + horizontalComb.spacing * horizontalComb.lastIndex;
  const verticalStart = verticalComb.intercept + verticalComb.spacing * verticalComb.firstIndex;
  const verticalEnd = verticalComb.intercept + verticalComb.spacing * verticalComb.lastIndex;

  const [rowLow, rowHigh] = extendAxis(
    pixels,
    width,
    height,
    true,
    horizontalStart,
    horizontalEnd,
    horizontalComb.spacing,
    verticalStart,
    verticalEnd,
  );
  const [colLow, colHigh] = extendAxis(
    pixels,
    width,
    height,
    false,
    verticalStart,
    verticalEnd,
    verticalComb.spacing,
    rowLow,
    rowHigh,
  );

  const rowCells = (rowHigh - rowLow) / horizontalComb.spacing;
  const colCells = (colHigh - colLow) / verticalComb.spacing;
  if (Math.abs(rowCells - 8) > 0.5 || Math.abs(colCells - 8) > 0.5) return null;

  const rows = evenlySpacedLines(rowLow, rowHigh, 8);
  const cols = evenlySpacedLines(colLow, colHigh, 8);
  const left = cols[0] / width;
  const right = cols[GRID_LINE_COUNT - 1] / width;
  const top = rows[0] / height;
  const bottom = rows[GRID_LINE_COUNT - 1] / height;
  if (!(left >= 0 && right <= 1 && top >= 0 && bottom <= 1 && right > left && bottom > top)) return null;
  return {
    topLeft: { x: left, y: top },
    topRight: { x: right, y: top },
    bottomRight: { x: right, y: bottom },
    bottomLeft: { x: left, y: bottom },
  };
}
