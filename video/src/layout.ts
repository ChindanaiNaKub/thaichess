import { useVideoConfig } from "remotion";

export type Format = { vertical: boolean; width: number; height: number };

export function useFormat(): Format {
  const { width, height } = useVideoConfig();
  return { vertical: height > width, width, height };
}
