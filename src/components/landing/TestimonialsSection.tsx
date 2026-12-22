"use client";

import React from "react";

interface Testimonial {
  quote: string;
  name: string;
  handle: string;
  role: string;
  company: string;
  initials: string;
  tint: string;
}

const ROW_ONE: Testimonial[] = [
  {
    quote:
      "The Style Guide dock keeps every generated screen locked to our exact color and spacing tokens. It feels like a real engineering tool.",
    name: "Devon Brooks",
    handle: "@devonb",
    role: "Design Systems",
    company: "Vercel",
    initials: "DB",
    tint: "from-[#4F46E5]/40 to-[#7BD0FF]/30",
  },
  {
    quote:
      "Having low-fi wireframes sit right next to live React output makes iterating with PMs effortless. Zero translation loss.",
    name: "Tariq Patel",
    handle: "@tariqp",
    role: "Founding Engineer",
    company: "Raycast",
    initials: "TP",
    tint: "from-[#38BDF8]/35 to-[#6366F1]/35",
  },
  {
    quote:
      "Drawply eliminated the Figma-to-PR roundtrip for our billing flows. We sketch the layout and ship clean Tailwind JSX in minutes.",
    name: "Elena Rostova",
    handle: "@elena_ui",
    role: "Principal Product Designer",
    company: "Linear",
    initials: "ER",
    tint: "from-[#8B5CF6]/40 to-[#C3C0FF]/30",
  },
  {
    quote:
      "The exported code doesn't look machine-generated. Proper semantic markup, clean class tokens, and zero proprietary wrapper bloat.",
    name: "Marcus Chen",
    handle: "@marcus_dev",
    role: "Frontend Architect",
    company: "Stripe",
    initials: "MC",
    tint: "from-[#2563EB]/40 to-[#7BD0FF]/30",
  },
];

const ROW_TWO: Testimonial[] = [
  {
    quote:
      "Keyboard shortcuts plus 3.1 Pro inline prompting means I can go from an empty frame to an interactive settings modal in 90 seconds.",
    name: "Sora Takahashi",
    handle: "@sora_design",
    role: "Staff Design Engineer",
    company: "Cursor",
    initials: "ST",
    tint: "from-[#712AE2]/40 to-[#D2BBFF]/30",
  },
  {
    quote:
      "Finally a spatial canvas that understands real design tokens instead of spitting out random inline hex values.",
    name: "Jonas Lindqvist",
    handle: "@jonasl",
    role: "UI Lead",
    company: "Resend",
    initials: "JL",
    tint: "from-[#00678C]/45 to-[#7BD0FF]/30",
  },
  {
    quote:
      "Our product engineers and designers now review the exact same live artboard. Sprint prep literally got cut in half.",
    name: "Nadia Al-Mansoor",
    handle: "@nadia_am",
    role: "VP of Product",
    company: "Coinbase",
    initials: "NA",
    tint: "from-[#4F46E5]/40 to-[#A855F7]/30",
  },
  {
    quote:
      "It renders at 60fps even with dozens of high-res frames on the board, and the JSX export drops right into Next.js App Router.",
    name: "Callum Reid",
    handle: "@creid",
    role: "Senior Frontend",
    company: "Supabase",
    initials: "CR",
    tint: "from-[#38BDF8]/35 to-[#818CF8]/35",
  },
];

function MarqueeCard({ item }: { item: Testimonial }) {
  return (
    <article className="w-[300px] sm:w-[356px] shrink-0 rounded-[16px] border border-white/[0.08] bg-white/[0.025] hover:bg-white/[0.045] hover:border-[#818CF8]/35 p-5 flex flex-col justify-between gap-5 transition-colors duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <p className="font-dp-body text-[13.5px] leading-[21px] text-[#C7C4D8] text-pretty">
        &ldquo;{item.quote}&rdquo;
      </p>
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-full bg-gradient-to-br ${item.tint} border border-white/[0.15] flex items-center justify-center font-dp-code text-[11px] font-medium text-white shrink-0`}
          >
            {item.initials}
          </span>
          <div className="min-w-0">
            <p className="font-dp-label text-[13px] leading-[18px] font-medium text-white truncate">
              {item.name}
            </p>
            <p className="font-dp-code text-[11px] leading-[15px] text-[#7C7E8C] truncate">
              {item.role} · {item.company}
            </p>
          </div>
        </div>
        <span className="font-dp-code text-[10px] text-[#7C7E8C] shrink-0">{item.handle}</span>
      </div>
    </article>
  );
}

export default function TestimonialsSection() {
  return (
    <section id="reviews" className="py-16 sm:py-24 overflow-hidden">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
        <div className="hairline-divider mb-16 sm:mb-20" aria-hidden="true" />

        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] font-dp-code text-[11px] tracking-[0.08em] uppercase text-[#D2BBFF] mb-4">
            Loved by Builders
          </span>
          <h2 className="font-dp-headline text-[28px] leading-[34px] tracking-[-0.03em] sm:text-[36px] sm:leading-[42px] lg:text-[42px] lg:leading-[48px] font-semibold text-metallic text-balance">
            Trusted by teams who ship fast
          </h2>
        </div>

        {/* Featured Hero Spotlight Testimonial */}
        <article className="bento-card rounded-[20px] p-6 sm:p-10 mb-8 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#4F46E5]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 sm:gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#7BD0FF]/10 border border-[#7BD0FF]/25 font-dp-code text-[11px] text-[#7BD0FF] mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" />
                <span>50% faster sprint handoff</span>
              </div>
              <blockquote className="font-dp-headline text-[19px] leading-[28px] sm:text-[24px] sm:leading-[34px] tracking-[-0.02em] font-medium text-white text-pretty">
                &ldquo;We replaced three separate handoff tools with Drawply. Sketching a billing flow and exporting clean Tailwind JSX in the same canvas cut our sprint prep in half.&rdquo;
              </blockquote>
            </div>

            <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0 md:border-l md:border-white/[0.08] md:pl-8">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4F46E5]/60 to-[#7BD0FF]/40 border border-white/[0.2] flex items-center justify-center font-dp-code text-[12px] font-semibold text-white">
                  ML
                </span>
                <div className="md:text-right">
                  <p className="font-dp-label text-[14px] font-semibold text-white">Maya Lin</p>
                  <p className="font-dp-code text-[11px] text-[#8E92A4]">Staff Frontend · Linear</p>
                </div>
              </div>
              <span className="font-dp-code text-[11px] text-[#C3C0FF] px-2.5 py-1 rounded-[6px] bg-white/[0.04] border border-white/[0.07]">
                Verified Team
              </span>
            </div>
          </div>
        </article>
      </div>

      {/* Dual-Track Smooth Infinite Marquee Wall */}
      <div className="dp-marquee-group dp-marquee-mask max-w-[1440px] mx-auto space-y-4 py-2">
        {/* Track 1: Scrolls Left */}
        <div className="dp-marquee-track-left gap-4 px-2">
          {[...ROW_ONE, ...ROW_ONE].map((item, idx) => (
            <MarqueeCard key={`r1-${item.handle}-${idx}`} item={item} />
          ))}
        </div>

        {/* Track 2: Scrolls Right */}
        <div className="dp-marquee-track-right gap-4 px-2">
          {[...ROW_TWO, ...ROW_TWO].map((item, idx) => (
            <MarqueeCard key={`r2-${item.handle}-${idx}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
