import React from "react";

export default function InfinityLoopSvg() {
  return (
    <svg
      viewBox="0 0 640 320"
      width="100%"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Drawply Infinite Glass Energy Loop"
      style={{ overflow: "visible" }}
      className="w-[140px] h-[90px] sm:w-[176px] mt-3 sm:h-[88px] lg:w-[200px] lg:h-[108px] select-none"
    >
      <defs>
        {/* Bloom filter for realistic hot plasma light scatter */}
        <filter id="plasmaBloom" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Tight specular micro-glow */}
        <filter id="microGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.8" result="mBlur" />
          <feMerge>
            <feMergeNode in="mBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Soft ambient occlusion shadow blur at the 3D center overlap */}
        <filter id="aoBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>

        {/* Soft radial feather gradient + directional center-bridge mask so the
            3D over-pass blends seamlessly onto the continuous loop with zero seam */}
        <radialGradient id="bridgeFeatherGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <mask id="overBridgeMask" maskUnits="userSpaceOnUse" x="220" y="60" width="200" height="200">
          {/* Smooth feathered radial zone centered at the crossing */}
          <circle cx="320" cy="160" r="96" fill="url(#bridgeFeatherGrad)" />
          {/* Carve out the Bottom-Left -> Top-Right under-pass corridor so only
              Top-Left -> Bottom-Right renders on top of the intersection */}
          <path
            d="M 244,236 C 276,204 298,182 320,160 C 342,138 364,116 396,84"
            fill="none"
            stroke="#000000"
            strokeWidth="68"
            strokeLinecap="round"
            filter="url(#aoBlur)"
          />
          {/* Reinforce the Top-Left -> Bottom-Right over-pass corridor at full opacity */}
          <path
            d="M 244,84 C 276,116 298,138 320,160 C 342,182 364,204 396,236"
            fill="none"
            stroke="#ffffff"
            strokeWidth="64"
            strokeLinecap="round"
          />
        </mask>

        {/* Glass Tube Gradients */}
        <linearGradient id="outerGlassWall" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.72" />
          <stop offset="28%" stopColor="#475569" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#94a3b8" stopOpacity="0.58" />
          <stop offset="75%" stopColor="#334155" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.76" />
        </linearGradient>

        <linearGradient id="innerGlassRefraction" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#1e1b4b" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.45" />
        </linearGradient>

        <linearGradient id="specularEdgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="25%" stopColor="#7dd3fc" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="75%" stopColor="#a5b4fc" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>

        {/* Continuous Energy Beam Gradients */}
        <linearGradient id="cobaltContinuousGrad" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="35%" stopColor="#2563eb" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="65%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>

        <linearGradient id="violetAuraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>

        <linearGradient id="cyanContinuousGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>

        <linearGradient id="hotBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.15" />
          <stop offset="25%" stopColor="#38bdf8" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="75%" stopColor="#38bdf8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.15" />
        </linearGradient>

        {/* =========================================================
             C2-SMOOTH TANGENT-MATCHED LEMNISCATE GEOMETRY (pathLength="1000")
             Collinear handle symmetry across every anchor guarantees zero
             cusps, kinks, or velocity jumps at the start/end seam (320,160).
             ========================================================= */}

        {/* Primary Centerline Infinity Ribbon (45-deg collinear tangent at 320,160) */}
        <path
          id="path-core"
          pathLength={1000}
          d="M 320,160 C 392,88 550,64 550,160 C 550,256 392,232 320,160 C 248,88 90,64 90,160 C 90,256 248,232 320,160 Z"
        />

        {/* Outer & Inner Specular Glass Wall Offsets */}
        <path
          id="path-rim-outer"
          pathLength={1000}
          d="M 320,141 C 398,63 572,44 572,160 C 572,276 398,257 320,179 C 242,101 68,44 68,160 C 68,276 242,219 320,141 Z"
        />

        <path
          id="path-rim-inner"
          pathLength={1000}
          d="M 320,179 C 386,113 528,84 528,160 C 528,236 386,207 320,141 C 254,75 112,84 112,160 C 112,236 254,245 320,179 Z"
        />

        {/* Helical Strand A */}
        <path
          id="path-helix-a"
          pathLength={1000}
          d="M 320,154 C 398,76 560,72 550,165 C 540,258 386,220 320,154 C 254,88 100,56 90,155 C 80,254 242,232 320,154 Z"
        />

        {/* Helical Strand B */}
        <path
          id="path-helix-b"
          pathLength={1000}
          d="M 320,166 C 386,100 540,60 551,156 C 562,252 398,244 320,166 C 242,88 79,68 89,164 C 99,260 254,232 320,166 Z"
        />

        {/* Helical Strand C */}
        <path
          id="path-helix-c"
          pathLength={1000}
          d="M 320,160 C 400,80 556,78 547,162 C 538,246 384,224 320,160 C 256,96 102,64 93,158 C 84,252 240,240 320,160 Z"
        />

        {/* Ambient Occlusion Shadow Path matching exact Top-Left -> Bottom-Right tangent */}
        <path id="path-bridge-ao" d="M 248,88 C 276,116 298,138 320,160 C 342,182 364,204 392,232" />
      </defs>

      {/* =========================================================
           LAYER 1: FULL CONTINUOUS GLASS SHELL (UNDERNEATH PASS)
           ========================================================= */}
      <g id="full-ribbon-base">
        {/* Outer Refractive Glass Wall & Deep Smoked Interior */}
        <use href="#path-core" className="glass-outer-rim" />
        <use href="#path-core" className="glass-dark-core" />
        <use href="#path-core" className="glass-inner-refraction" />

        {/* Continuous Base Energy Beams (Always glowing 360 degrees) */}
        <use href="#path-core" className="screen-layer continuous-cobalt-base" />
        <use href="#path-helix-c" className="screen-layer continuous-violet-aura" />

        {/* Smooth Undulating Plasma Surges */}
        <use href="#path-core" className="screen-layer wave-cobalt-surge" />
        <use href="#path-helix-c" className="screen-layer wave-violet-smoke" />

        {/* Continuous Core Cyan Filament + Overlapping Phase-Locked Hot Beams */}
        <use href="#path-core" className="screen-layer continuous-cyan-core" />
        <use href="#path-helix-a" className="screen-layer wave-cyan-beam-a" />
        <use href="#path-helix-b" className="screen-layer wave-cyan-beam-b" />

        {/* Intertwined Helical Fiber-Optic Filaments */}
        <use href="#path-helix-a" className="screen-layer fiber-filament-1" />
        <use href="#path-helix-c" className="screen-layer fiber-filament-2" />
        <use href="#path-helix-b" className="screen-layer fiber-filament-3" />

        {/* Crisp Specular Glass Edge Reflections */}
        <use href="#path-rim-outer" className="glass-specular-crisp" />
        <use href="#path-rim-inner" className="glass-specular-secondary" />
      </g>

      {/* =========================================================
           LAYER 2: SEAMLESS 3D OVER-BRIDGE AT CENTER INTERSECTION
           ========================================================= */}
      <g id="center-over-bridge" mask="url(#overBridgeMask)">
        {/* Soft Ambient Occlusion Shadow Cast on the Under-Passing Tunnel */}
        <use href="#path-bridge-ao" className="crossing-ao-shadow" />

        {/* Over-Bridge Glass Tube Body */}
        <use href="#path-core" className="glass-outer-rim" />
        <use href="#path-core" className="glass-dark-core" />
        <use href="#path-core" className="glass-inner-refraction" />

        {/* Over-Bridge Continuous & Phase-Locked Animated Energy Strands */}
        <use href="#path-core" className="screen-layer continuous-cobalt-base" />
        <use href="#path-helix-c" className="screen-layer continuous-violet-aura" />
        <use href="#path-core" className="screen-layer wave-cobalt-surge" />
        <use href="#path-helix-c" className="screen-layer wave-violet-smoke" />
        <use href="#path-core" className="screen-layer continuous-cyan-core" />
        <use href="#path-helix-a" className="screen-layer wave-cyan-beam-a" />
        <use href="#path-helix-b" className="screen-layer wave-cyan-beam-b" />
        <use href="#path-helix-a" className="screen-layer fiber-filament-1" />
        <use href="#path-helix-c" className="screen-layer fiber-filament-2" />
        <use href="#path-helix-b" className="screen-layer fiber-filament-3" />

        {/* Over-Bridge Specular Glass Rim Highlights */}
        <use href="#path-rim-outer" className="glass-specular-crisp" />
        <use href="#path-rim-inner" className="glass-specular-secondary" />
      </g>
    </svg>
  );
}

