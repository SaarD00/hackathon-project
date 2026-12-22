import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister } from "react-hook-form"
import Google from "./buttons/oauth/google"

interface SignUpValues {
  firstName: string
  lastName: string
  email: string
  password: string
}

interface SignUpFormProps extends React.ComponentProps<"div"> {
  handleSubmit: UseFormHandleSubmit<SignUpValues>
  handleSignUp: (data: SignUpValues) => Promise<void> | void
  register: UseFormRegister<SignUpValues>
  isLoading: boolean
  errors: FieldErrors<SignUpValues>
}

export function SignUpForm({
  className,
  handleSubmit,
  handleSignUp,
  register,
  isLoading,
  errors,
  ...props
}: SignUpFormProps) {
  return (
    <div className={cn("flex flex-col gap-5", className)} {...props}>
      <div className="rim-border-glow rounded-[24px] shadow-[0_32px_96px_-20px_rgba(3,3,8,0.95),0_0_56px_-14px_rgba(79,70,229,0.28)]">
        <Card className="bg-[#0B0C16]/95 border-0 shadow-none rounded-[23px] backdrop-blur-xl overflow-hidden">
          <CardHeader className="text-center pb-6 pt-7 px-6 sm:px-8">
            <CardTitle className="font-dp-headline text-[24px] leading-[30px] tracking-[-0.6px] font-semibold text-[#E4E1EE]">
              Create your account
            </CardTitle>
            <CardDescription className="font-dp-body text-[14px] leading-[22px] text-[#C7C4D8] mt-1">
              Start building on the Drawply canvas in seconds
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 sm:px-8 pb-7">
            <form onSubmit={handleSubmit(handleSignUp)}>
              <FieldGroup>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="firstName" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                      First Name
                    </FieldLabel>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="John"
                      {...register("firstName")}
                      required
                      className={cn(
                        "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                        errors.firstName ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                      )}
                    />
                    {errors.firstName && (
                      <p className="text-xs text-[#FFB4AB]">{errors.firstName.message}</p>
                    )}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="lastName" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                      Last Name
                    </FieldLabel>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Doe"
                      {...register("lastName")}
                      required
                      className={cn(
                        "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                        errors.lastName ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                      )}
                    />
                    {errors.lastName && (
                      <p className="text-xs text-[#FFB4AB]">{errors.lastName.message}</p>
                    )}
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="email" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                    Email
                  </FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    {...register("email")}
                    required
                    className={cn(
                      "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                      errors.email ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                    )}
                  />
                  {errors.email && (
                    <p className="text-xs text-[#FFB4AB]">{errors.email.message}</p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="password" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                    Password
                  </FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    {...register("password")}
                    required
                    className={cn(
                      "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                      errors.password ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                    )}
                  />
                  {errors.password && (
                    <p className="text-xs text-[#FFB4AB]">{errors.password.message}</p>
                  )}
                  {!errors.password && (
                    <FieldDescription className="font-dp-code text-[11px] text-[#918FA1]">
                      Must be at least 8 characters long.
                    </FieldDescription>
                  )}
                </Field>

                {errors.root && (
                  <p className="text-xs text-[#FFB4AB] text-center">{errors.root.message}</p>
                )}

                <Field className="pt-2">
                  <button
                    disabled={isLoading}
                    type="submit"
                    className="dp-grad-pill w-full cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF]"
                  >
                    <span className="w-full inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-[#090A18] hover:bg-[#11132A] text-white font-dp-label text-[14px] font-medium transition-colors duration-[120ms]">
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-[#C3C0FF]" />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account</span>
                          <span className="material-symbols-outlined text-[#C3C0FF]" style={{ fontSize: 18 }} aria-hidden="true">
                            arrow_forward
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                </Field>

                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-[#0B0C16] text-[#918FA1] py-2 font-dp-code text-[11px] uppercase tracking-[0.6px]">
                  Or continue with
                </FieldSeparator>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full bg-[#11111A]/90 hover:bg-[#1C1C2B] border border-[#3D3D4E]/80 hover:border-[#C3C0FF]/45 text-[#E4E1EE] transition-colors duration-[120ms] h-11 rounded-[12px] font-dp-label text-[14px] font-medium"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="mr-2 h-4 w-4">
                      <path
                        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
                        fill="currentColor"
                      />
                    </svg>
                    Apple
                  </Button>
                  <Google
                    label="Google"
                    className="w-full bg-[#11111A]/90 hover:bg-[#1C1C2B] border border-[#3D3D4E]/80 hover:border-[#C3C0FF]/45 text-[#E4E1EE] transition-colors duration-[120ms] h-11 rounded-[12px] font-dp-label text-[14px] font-medium gap-2"
                  />
                </div>

                <FieldDescription className="text-center font-dp-body text-[13px] text-[#918FA1] pt-4">
                  Already have an account?{" "}
                  <Link href="/auth/sign-in" className="text-[#C3C0FF] hover:text-[#7BD0FF] font-medium transition-colors">
                    Sign in
                  </Link>
                </FieldDescription>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>

      <FieldDescription className="px-6 text-center font-dp-body text-[12px] text-[#918FA1]">
        By clicking continue, you agree to our{" "}
        <a href="#" className="text-[#C7C4D8] hover:text-[#7BD0FF] transition-colors">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="#" className="text-[#C7C4D8] hover:text-[#7BD0FF] transition-colors">
          Privacy Policy
        </a>
        .
      </FieldDescription>
    </div>
  )
}
