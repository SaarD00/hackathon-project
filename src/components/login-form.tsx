import { cn } from "@/lib/utils"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister } from "react-hook-form"
import Google from "./buttons/oauth/google"

interface SignInValues {
  email: string
  password: string
}

interface LoginFormProps extends React.ComponentProps<"div"> {
  handleSubmit: UseFormHandleSubmit<SignInValues>
  handleSignIn: (data: SignInValues) => Promise<void> | void
  register: UseFormRegister<SignInValues>
  isLoading: boolean
  errors: FieldErrors<SignInValues>
}

export function LoginForm({
  className,
  handleSubmit,
  handleSignIn,
  register,
  isLoading,
  errors,
  ...props
}: LoginFormProps) {
  return (
    <div className={cn("flex flex-col gap-5", className)} {...props}>
      <div className=" rounded-[24px] shadow-[0_32px_96px_-20px_rgba(3,3,8,0.95),0_0_56px_-14px_rgba(79,70,229,0.28)]">
        <Card className="bg-[#0B0C16]/95 border-0 shadow-none rounded-[23px] backdrop-blur-xl overflow-hidden">
          <CardHeader className="text-center pb-6 pt-7 px-6 sm:px-8">
            <CardTitle className="font-dp-headline text-[24px] leading-[30px] tracking-[-0.6px] font-semibold text-[#E4E1EE]">
              Welcome back
            </CardTitle>
            <CardDescription className="font-dp-body text-[14px] leading-[22px] text-[#C7C4D8] mt-1">
              Log in to your Drawply workspace
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 sm:px-8 pb-7">
            <form onSubmit={handleSubmit(handleSignIn)}>
              <FieldGroup>
                <Field className="gap-3">

                  <Google
                    label="Login with Google"
                    className="w-full bg-[#11111A]/90 hover:bg-[#1C1C2B] border border-[#3D3D4E]/80 hover:border-[#C3C0FF]/45 text-[#E4E1EE] transition-colors duration-[120ms] h-11 rounded-[12px] font-dp-label text-[14px] font-medium gap-2"
                  />
                </Field>

                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-[#0B0C16] text-[#918FA1] py-2  text-[11px]  tracking-[0.6px]">
                  Or continue with email
                </FieldSeparator>

                <Field>
                  <FieldLabel htmlFor="email" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                    Email
                  </FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    {...register("email")}
                    className={cn(
                      "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                      errors.email ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                    )}
                    required
                  />
                  {errors.email && (
                    <p className="text-xs text-[#FFB4AB]">{errors.email.message}</p>
                  )}
                </Field>

                <Field>
                  <div className="flex items-center">
                    <FieldLabel htmlFor="password" className="font-dp-label text-[#C7C4D8] font-medium text-[12px]">
                      Password
                    </FieldLabel>
                    <a
                      href="#"
                      className="ml-auto font-dp-label text-[12px] text-[#918FA1] hover:text-[#7BD0FF] transition-colors"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    {...register("password")}
                    className={cn(
                      "bg-[#050508]/90 border-[#3D3D4E]/80 text-[#E4E1EE] placeholder:text-[#918FA1]/60 focus-visible:border-[#7BD0FF]/70 focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 h-11 rounded-[12px] transition-colors",
                      errors.password ? "border-[#FFB4AB]/60 focus-visible:ring-[#FFB4AB]/40" : ""
                    )}
                    required
                  />
                  {errors.password && (
                    <p className="text-xs text-[#FFB4AB]">{errors.password.message}</p>
                  )}
                </Field>

                {errors.root && (
                  <p className="text-xs text-[#FFB4AB] text-center">{errors.root.message}</p>
                )}

                <Field className="pt-3">
                  <button
                    disabled={isLoading}
                    type="submit"
                    className="dp-grad-pill w-full cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF]"
                  >
                    <span className="w-full inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-[#090A18] hover:bg-[#11132A] text-white font-dp-label text-[14px] font-medium transition-colors duration-[120ms]">
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-[#C3C0FF]" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Log In</span>
                          <span className="material-symbols-outlined text-[#C3C0FF]" style={{ fontSize: 18 }} aria-hidden="true">
                            arrow_forward
                          </span>
                        </>
                      )}
                    </span>
                  </button>

                  <FieldDescription className="text-center font-dp-body text-[13px] text-[#918FA1] pt-4">
                    Don&apos;t have an account?{" "}
                    <Link href="/auth/sign-up" className="text-[#C3C0FF] hover:text-[#7BD0FF] font-medium transition-colors">
                      Sign up
                    </Link>
                  </FieldDescription>
                </Field>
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
