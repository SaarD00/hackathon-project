"use client"

import "@/app/landing.css"
import { SignUpForm } from "@/components/signup-form"
import DrawplyLogo from "@/components/landing/DrawplyLogo"
import { useAuth } from "@/hooks/use-auth"
import Link from "next/link"

export default function SignUpPage() {
  const { isLoading, handleSignUp, signUpForm } = useAuth()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = signUpForm

  return (
    <div className="drawply-landing cosmic-bg flex min-h-screen flex-col items-center justify-center gap-6 text-[#E4E1EE] p-4 sm:p-6 md:p-10 relative overflow-x-clip antialiased selection:bg-[#4F46E5] selection:text-white">
      {/* Architectural box grid matching landing page */}
      <div className="pointer-events-none fixed inset-0 iso-grid-bg" aria-hidden="true" />

      {/* Luminous cosmic portal glow behind auth card */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[340px] rounded-full portal-arc opacity-75"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full portal-ring opacity-35"
        aria-hidden="true"
      />

      <div className="flex w-full max-w-md flex-col gap-6 sm:gap-7 relative z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 self-center font-medium group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] rounded-[12px] px-2 py-1 transition-transform hover:scale-[1.02] active:scale-95"
        >
          <span className="w-9 h-9 flex items-center justify-center">
            <DrawplyLogo className="w-9 h-9" />
          </span>
          <span className="font-dp-title text-[22px] leading-[28px] tracking-[-0.3px] font-semibold text-[#E4E1EE]">
            Drawply
          </span>
        </Link>

        <SignUpForm
          handleSubmit={handleSubmit}
          handleSignUp={handleSignUp}
          register={register}
          errors={errors}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
