import React from "react";

interface DrawplyLogoProps {
  className?: string;
}

export default function DrawplyLogo({ className = "w-8 h-8" }: DrawplyLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width="120"
      height="120"
      fill="none"
      role="img"
      aria-label="Drawply Logo"
      className={className}
    >
      <defs>
        {/* Drawply Indigo-Periwinkle Satin Gradient */}
        <linearGradient id="dp-satin" x1="16" y1="104" x2="106" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3730A3" />
          <stop offset="40%" stopColor="#6366F1" />
          <stop offset="78%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>

        {/* Diagonal Fold Depth */}
        <linearGradient id="dp-fold" x1="34" y1="86" x2="88" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#312E81" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
        </linearGradient>

        {/* Specular Rim */}
        <linearGradient id="dp-rim" x1="18" y1="18" x2="104" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#A5B4FC" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.5" />
        </linearGradient>

        {/* Ambient Light Glide */}
        <linearGradient id="dp-sheen" x1="-60" y1="0" x2="40" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          <animateTransform
            attributeName="gradientTransform"
            type="translate"
            from="-120 0"
            to="220 0"
            dur="5.5s"
            repeatCount="indefinite"
          />
        </linearGradient>

        {/* D-Silhouette + Double Infinity Counters + Pen Nib Silhouette */}
        <path
          id="dp-mark"
          fillRule="evenodd"
          d="
            M 24 22
            C 24 18.7 26.7 16 30 16
            L 54 16
            C 63 16 71.5 18.2 78.5 22.2
            L 106 14
            L 97.8 41.5
            C 101.8 48.5 104 56 104 64
            C 104 89.4 83.4 106 54 106
            L 30 106
            C 26.7 106 24 103.3 24 100
            Z

            M 42 36
            L 42 74
            C 42 75.5 43.8 76.2 44.8 75.1
            L 72 47.5
            C 74.5 44.8 73.2 40.2 69.6 39.2
            C 64.8 37.8 59.5 36 53 36
            Z

            M 84 48
            L 53 79.5
            C 50.5 82.2 51.8 86.8 55.4 87.8
            C 60.2 89.2 65.5 90 71 90
            C 81.5 90 88 81.5 88 68
            C 88 60.5 86.6 53.8 84 48
            Z
          "
        />

        {/* True Negative-Space Pen Nib Breather Hole & Slit */}
        <mask id="dp-nib-mask">
          <rect width="120" height="120" fill="white" />
          <circle cx="88.5" cy="31.5" r="2.6" fill="black" />
          <line
            x1="88.5"
            y1="31.5"
            x2="106"
            y2="14"
            stroke="black"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </mask>
      </defs>

      <g mask="url(#dp-nib-mask)">
        <use href="#dp-mark" fill="url(#dp-satin)" />
        <use href="#dp-mark" fill="url(#dp-fold)" />
        <use href="#dp-mark" fill="url(#dp-sheen)" />
        <use href="#dp-mark" stroke="url(#dp-rim)" strokeWidth="1.1" />
      </g>
    </svg>
  );
}

