interface BrandLogoProps {
  size?: number;
  className?: string;
}

export default function BrandLogo({ size = 28, className }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-hidden
      className={className}
      color="#d58d25"
      fill="currentColor"
    >
      <path d="M32 2 L36.4 16 L27.6 16 Z" />
      <rect x="23.5" y="18.2" width="17" height="2.4" />
      <rect x="19.5" y="22.6" width="25" height="2.4" />
      <path d="M22 27.2 H42 C47.2 29.6 48.6 34.6 46.8 39.4 C45.2 43.6 41 46.8 36.6 48.4 L35.8 50.2 H28.2 L27.4 48.4 C23 46.8 18.8 43.6 17.2 39.4 C15.4 34.6 16.8 29.6 22 27.2 Z" />
      <path d="M28 52.2 H36 L43 57.4 H21 Z" />
      <rect x="18" y="59.2" width="28" height="2.6" />
    </svg>
  );
}
