// Artwork and bounce motion adapted from madeofjelly (MIT License, see ./LICENSE)
// https://madeofjelly.com

type JellyIconProps = {
  size?: number;
  color?: string;
  className?: string;
};

export function JellyStar({ size = 24, color = '#FFC544', className = '' }: JellyIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      className={`jelly-icon overflow-visible ${className}`.trim()}
      aria-hidden="true"
    >
      <g transform="rotate(11)">
        <path
          fill={color}
          d="M-3.41-6.13C-2.04-12.45 1.2-13.05 3.51-6.92C4.01-5.59 4.68-5.03 6.15-5.01C12.9-4.91 12.94-1.59 8.23 2.03Q7.02 2.95 7.63 4.86C9.55 11.24 6.34 12.19 1.58 8.98Q.17 8.03-1.83 9.16C-7.46 12.31-9.36 9.94-7.53 4.14Q-7.16 2.86-8.66 1.64C-13.64-2.44-11.43-5.37-5.56-4.85Q-3.74-4.7-3.41-6.13Z"
        />
        <path
          fill="#361141"
          opacity=".15"
          d="M-7.53 4.14C-7.83 7.8-5.2 7.39-1.76 5.73Q0 4.82 1.96 5.81C5.44 7.72 8.05 7.91 7.63 4.86C9.55 11.24 6.34 12.19 1.58 8.98Q.17 8.03-1.83 9.16C-7.46 12.31-9.36 9.94-7.53 4.14Z"
        />
      </g>
    </svg>
  );
}

const SPARKLE_PATH =
  'M-2.3-5.4C-1.54-11.03 1.43-11.03 2.31-5.4Q2.72-2.69 5.65-2.25C11.11-1.39 11.11 1.38 5.65 2.25Q2.72 2.69 2.31 5.4C1.43 11.03-1.54 11.03-2.3 5.4Q-2.74 2.66-5.63 2.25C-11.1 1.38-11.1-1.39-5.63-2.25Q-2.74-2.66-2.3-5.4Z';

export function JellySparkles({ size = 24, color = '#FFC544', className = '' }: JellyIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      className={`jelly-icon overflow-visible ${className}`.trim()}
      aria-hidden="true"
    >
      <g transform="translate(-2.1 1.7) scale(0.92)">
        <path fill={color} d={SPARKLE_PATH} />
      </g>
      <g transform="translate(6.4 -6.45) scale(0.413)">
        <path fill={color} d={SPARKLE_PATH} />
      </g>
      <g transform="translate(7.9 6.35) scale(0.265)">
        <path fill={color} d="M0-8.5A8.5 8.5 0 1 1-.01-8.5Z" />
      </g>
    </svg>
  );
}
