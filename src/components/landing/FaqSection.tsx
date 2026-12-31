import React from "react";
import { DRAWPLY_FAQS } from "@/lib/seo";

export default function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-16 sm:py-24"
    >
      <div className="hairline-divider mb-16 sm:mb-20" aria-hidden="true" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] font-dp-code text-[11px] tracking-[0.08em] uppercase text-[#A5B4FC] mb-4">
            FAQ
          </span>
          <h2
            id="faq-heading"
            className="font-dp-headline text-[28px] leading-[34px] tracking-[-0.03em] sm:text-[34px] sm:leading-[40px] font-semibold text-metallic text-balance"
          >
            Common questions about Drawply
          </h2>
          <p className="font-dp-body text-[14.5px] leading-[23px] text-[#8E92A4] mt-3.5 text-pretty">
            Everything you need to know about sketching on the infinite AI canvas, locking design tokens, and exporting production React code.
          </p>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-3">
          {DRAWPLY_FAQS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group rounded-[16px] border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.035] open:bg-white/[0.04] open:border-white/[0.14] transition-colors duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
            >
              <summary className="list-none cursor-pointer px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] rounded-[16px]">
                <h3 className="font-dp-title text-[15px] sm:text-[16px] leading-[22px] tracking-[-0.015em] font-medium text-white">
                  {item.question}
                </h3>
                <span
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/[0.09] flex items-center justify-center text-[#A5B4FC] shrink-0 transition-transform duration-200 group-open:rotate-45"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                    add
                  </span>
                </span>
              </summary>
              <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-0">
                <p className="font-dp-body text-[14px] leading-[22px] text-[#9A9EB0] text-pretty border-t border-white/[0.06] pt-3.5">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
