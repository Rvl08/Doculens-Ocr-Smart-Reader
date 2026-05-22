"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Turnstile } from "@marsidev/react-turnstile";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { User, Mail, Lock, Eye, EyeOff, CheckCircle, ArrowRight, Globe } from "lucide-react";

const RegisterFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  email: z.string().email("Invalid email address"),
  password: z.string()
    .min(8, "Password must be at least 8 characters long")
    .refine((val) => /[0-9]/.test(val), "Password must contain at least 1 number")
    .refine((val) => /[A-Z]/.test(val), "Password must contain at least 1 uppercase letter"),
  confirmPassword: z.string().min(1, "Confirm password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof RegisterFormSchema>;

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(RegisterFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const passwordVal = watch("password") || "";

  const hasChar = passwordVal.length >= 8;
  const hasNum = /[0-9]/.test(passwordVal);
  const hasUp = /[A-Z]/.test(passwordVal);

  let score = 0;
  if (passwordVal.length > 0) score++;
  if (hasChar) score++;
  if (hasNum) score++;
  if (hasUp) score++;

  const getStrengthLabel = () => {
    if (score <= 1) return { text: "Weak", color: "text-red-500" };
    if (score === 2) return { text: "Fair", color: "text-amber-500" };
    if (score === 3) return { text: "Strong", color: "text-emerald-500" };
    return { text: "Very Strong", color: "text-emerald-600" };
  };

  const strength = getStrengthLabel();

  const onSubmit = async (data: RegisterFormValues) => {
    if (!turnstileToken) {
      setFormError("Please complete the bot verification below.");
      return;
    }
    setFormError(null);
    try {
      await api.post("/auth/register", {
        name: data.name,
        email: data.email,
        password: data.password,
        turnstile_token: turnstileToken,
      });
      setIsSuccess(true);
    } catch (error: any) {
      setFormError(error.message || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 font-sans flex overflow-hidden">
      <main className="flex h-screen w-screen flex-col lg:flex-row">
        {/* Left Panel: Brand Context (40%) */}
        <section className="hidden lg:flex lg:w-2/5 flex-col bg-slate-950 relative overflow-hidden text-white p-12 justify-between">
          <div className="absolute inset-0 bg-dot-pattern opacity-[0.05]"></div>

          <div className="relative z-10 flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center shadow-md shadow-sky-200">
              <span className="text-white font-serif italic font-bold text-lg">D</span>
            </div>
            <span className="font-sans font-bold text-xl tracking-tight text-white">
              Doculens
            </span>
          </div>

          <div className="relative z-10 flex-1 flex flex-col justify-center max-w-lg mx-auto w-full">
            <h1 className="font-serif italic font-light text-4xl text-white mb-8 leading-tight">
              2,400+ businesses save 6 hours/week
            </h1>
            <ul className="space-y-4">
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-sky-500" />
                <span className="text-slate-300 text-sm">No manual data entry</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-sky-500" />
                <span className="text-slate-300 text-sm">AI reviews every field</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-sky-500" />
                <span className="text-slate-300 text-sm">Export in one click</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-sky-500" />
                <span className="text-slate-300 text-sm">Cancel anytime</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 w-full max-w-lg mx-auto mt-auto pt-8">
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
              Join businesses from 40+ countries
            </p>
            <div className="h-24 w-full bg-gradient-to-r from-white/10 to-transparent rounded-lg relative overflow-hidden flex items-center p-4 border border-white/5">
              <Globe className="w-12 h-12 text-white/20" />
            </div>
          </div>
        </section>

        {/* Right Panel: Form Content (60%) */}
        <section className="flex-1 flex flex-col bg-white relative overflow-y-auto">
          {!isSuccess && (
            <div className="absolute top-0 right-0 p-6 w-full flex justify-end">
              <a
                className="font-medium text-xs text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1 group"
                href="/auth/login/"
              >
                Already have an account? Log in
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center p-6 sm:p-12 w-full">
            <div className="w-full max-w-[440px]">
              <div className="lg:hidden mb-6 flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center">
                  <span className="text-white font-serif italic font-bold text-lg">D</span>
                </div>
                <span className="font-sans font-bold text-xl tracking-tight text-slate-900">
                  Doculens
                </span>
              </div>

              {!isSuccess ? (
                <div role="form">
                  <div className="mb-8">
                    <h2 className="font-serif italic font-light text-4xl text-slate-900 mb-2 leading-tight">
                      Create your free account
                    </h2>
                    <p className="text-sm text-slate-500">
                      Start with 10 documents per month. No credit card required.
                    </p>
                  </div>

                  {formError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-medium mb-5 animate-fadeIn">
                      {formError}
                    </div>
                  )}

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                    <Input
                      id="name"
                      type="text"
                      label="Full Name"
                      placeholder="Jane Doe"
                      error={errors.name?.message}
                      icon={<User className="w-4 h-4" />}
                      disabled={isSubmitting}
                      {...register("name")}
                    />

                    <Input
                      id="email"
                      type="email"
                      label="Work Email"
                      placeholder="jane@company.com"
                      error={errors.email?.message}
                      icon={<Mail className="w-4 h-4" />}
                      disabled={isSubmitting}
                      {...register("email")}
                    />

                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        label="Password"
                        placeholder="••••••••"
                        error={errors.password?.message}
                        icon={<Lock className="w-4 h-4" />}
                        disabled={isSubmitting}
                        rightElement={
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-slate-400 hover:text-slate-600 focus:outline-none"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        }
                        {...register("password")}
                      />

                      <div className="mt-2.5">
                        <div className="flex gap-1.5 mb-2">
                          {[1, 2, 3, 4].map((s) => (
                            <div key={s} className="h-1 flex-1 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-300"
                                style={{ width: score >= s ? "100%" : "0%" }}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between items-center flex-wrap gap-2">
                          <span className={`text-[11px] font-medium ${strength.color}`}>
                            {strength.text}
                          </span>
                          <div className="flex gap-1">
                            {[
                              { label: "8+ chars", met: hasChar },
                              { label: "1 number", met: hasNum },
                              { label: "1 uppercase", met: hasUp },
                            ].map(({ label, met }) => (
                              <span
                                key={label}
                                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold transition-colors ${
                                  met ? "bg-success/10 text-success" : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      label="Confirm Password"
                      placeholder="••••••••"
                      error={errors.confirmPassword?.message}
                      icon={<Lock className="w-4 h-4" />}
                      disabled={isSubmitting}
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="text-slate-400 hover:text-slate-600 focus:outline-none"
                          aria-label="Toggle confirm password visibility"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                      {...register("confirmPassword")}
                    />

                    {/* Turnstile bot verification */}
                    <div className="pt-1">
                      <Turnstile
                        siteKey={TURNSTILE_SITE_KEY}
                        onSuccess={(token) => setTurnstileToken(token)}
                        onError={() => { setTurnstileToken(null); setFormError("Bot verification failed. Please refresh and try again."); }}
                        onExpire={() => setTurnstileToken(null)}
                        options={{ theme: "light" }}
                      />
                    </div>

                    <div className="pt-2">
                      <Button
                        type="submit"
                        variant="primary"
                        className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg flex items-center justify-center gap-2 shadow-sm"
                        disabled={isSubmitting || !turnstileToken}
                        isLoading={isSubmitting}
                      >
                        {!isSubmitting && <span>Create account — it&apos;s free</span>}
                      </Button>
                    </div>
                  </form>

                  <div className="py-6 flex items-center gap-3">
                    <div className="h-px bg-slate-100 flex-1"></div>
                    <span className="text-xs text-slate-400 font-medium">or</span>
                    <div className="h-px bg-slate-100 flex-1"></div>
                  </div>

                  <div>
                    <button
                      type="button"
                      className="w-full h-11 bg-white border border-slate-200 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-50 transition-colors font-semibold text-sm text-slate-700 active:scale-[0.98] shadow-sm"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-8 animate-fadeIn">
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h2 className="font-serif italic font-light text-4xl text-slate-900 mb-3">
                    Account created!
                  </h2>
                  <p className="text-sm text-slate-500 mb-8 max-w-sm leading-relaxed">
                    We&apos;ve sent a verification link to your email. Please click the link to activate your account before logging in.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                    <a
                      href="https://mail.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-10 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded-lg shadow-sm hover:bg-slate-50 transition-colors flex items-center justify-center"
                    >
                      Open Gmail
                    </a>
                    <a
                      href="https://outlook.live.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-10 bg-white border border-slate-200 text-slate-700 font-semibold text-xs rounded-lg shadow-sm hover:bg-slate-50 transition-colors flex items-center justify-center"
                    >
                      Open Outlook
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="p-6 text-center mt-auto border-t border-slate-100 flex justify-center gap-6">
            <a className="text-xs text-slate-400 hover:text-slate-900 transition-colors underline" href="#">
              Terms of Service
            </a>
            <a className="text-xs text-slate-400 hover:text-slate-900 transition-colors underline" href="#">
              Privacy Policy
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
