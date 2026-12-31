import { Easing } from "remotion";

// Matches the homepage hero entrance (cubic-bezier(0.16, 1, 0.3, 1)).
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
// Matches the homepage demo piece glide (cubic-bezier(0.22, 0.61, 0.36, 1)).
export const EASE_GLIDE = Easing.bezier(0.22, 0.61, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);

export const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
