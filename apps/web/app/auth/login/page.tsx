"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoginSchema } from "@doculens/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Mail, Lock, Eye, EyeOff, Sparkles, ShieldCheck, Download, ArrowRight } from "lucide-react";
import { ApiError } from "@/lib/api";

const slides = [
  {
    icon: <Sparkles className="w-6 h-6 text-white" />,
    title: "AI extracts in under 15 seconds.",
    description: "Accelerate your workflow with precision data extraction that processes complex documents instantly.",
    colorClass: "bg-primary",
  },
  {
    icon: <ShieldCheck className="w-6 h-6 text-white" />,
    title: "99.9% extraction accuracy.",
    description: "Enterprise-grade reliability powered by advanced neural networks designed for structured data.",
    colorClass: "bg-success",
  },
  {
    icon: <Download className="w-6 h-6 text-white" />,
    title: "Export to any format.",
    description: "Seamlessly integrate extracted data into your existing systems via JSON, CSV, or custom API endpoints.",
    colorClass: "bg-accent",
  },
];

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUnverified, setIsUnverified] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [activeSlide, setActiveSlide] = useState(0);

  // Carousel auto-slide
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(LoginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setFormError(null);
    setIsUnverified(false);
    try {
      const response = await api.post<{ token: string; user: any }>("/auth/login", data);
      login(response.token, response.user);
      router.push("/dashboard/");
    } catch (error: any) {
      if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED") {
        setIsUnverified(true);
        setUnverifiedEmail(data.email);
      } else {
        setFormError(error.message || "Invalid email or password");
      }
    }
  };

  const handleResendVerification = async () => {
    setResendStatus("sending");
    try {
      await api.post("/auth/resend-verification", { email: unverifiedEmail });
    } catch {
      // Always show sent — avoid email enumeration
    }
    setResendStatus("sent");
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 font-sans flex overflow-hidden">
      <main className="flex h-screen w-screen flex-col lg:flex-row">
        {/* Left Panel: Brand & Carousel (40%) */}
        <section className="hidden lg:flex lg:w-2/5 flex-col bg-slate-950 relative overflow-hidden text-white p-12">
          {/* Dot mesh background */}
          <div className="absolute inset-0 bg-dot-pattern opacity-[0.05]"></div>
          
          {/* Wordmark */}
          <div className="relative z-10 flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center shadow-md shadow-sky-200">
              <span className="text-white font-serif italic font-bold text-lg">D</span>
            </div>
            <span className="font-sans font-bold text-xl tracking-tight text-white">
              Doculens
            </span>
          </div>

          {/* Carousel */}
          <div className="flex-1 flex flex-col justify-center relative z-10 w-full max-w-lg mx-auto">
            <div className="relative min-h-[180px]">
              {slides.map((slide, idx) => (
                <div
                  key={idx}
                  className={`transition-all duration-500 absolute inset-0 flex flex-col items-start ${
                    idx === activeSlide ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl ${slide.colorClass} flex items-center justify-center mb-6 shadow-sm`}>
                    {slide.icon}
                  </div>
                  <h2 className="font-serif italic font-light text-3xl text-white mb-4 leading-tight">
                    {slide.title}
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                    {slide.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Carousel Indicators */}
            <div className="flex gap-2 mt-8">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveSlide(idx)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    idx === activeSlide ? "bg-sky-500 w-4" : "bg-slate-700"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                ></button>
              ))}
            </div>
          </div>

          {/* Testimonial */}
          <div className="relative z-10 w-full max-w-lg mx-auto mt-auto border-t border-slate-800/80 pt-6">
            <p className="text-sm italic text-slate-400 mb-4 leading-relaxed">
              &ldquo;Doculens transformed our back-office operations. What used to take hours of manual entry now happens flawlessly in seconds.&rdquo;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-sky-400 border border-slate-700">
                SJ
              </div>
              <div>
                <div className="font-semibold text-xs text-white">Sarah Jenkins</div>
                <div className="text-[11px] text-slate-500">VP of Operations, Nexus Financial</div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Panel: Login Form (60%) */}
        <section className="flex-1 flex flex-col bg-white relative overflow-y-auto">
          {/* Top Right Navigation Action */}
          <div className="absolute top-0 right-0 p-6 w-full flex justify-end">
            <a
              className="font-medium text-xs text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1 group"
              href="/auth/register/"
            >
              Don&rsquo;t have an account? Sign up
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>

          {/* Form Container */}
          <div className="flex-1 flex items-center justify-center p-6 sm:p-12 w-full">
            <div className="w-full max-w-[400px]">
              {/* Header */}
              <div className="mb-8">
                {/* Mobile Brand Logo */}
                <div className="lg:hidden mb-6 flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center">
                    <span className="text-white font-serif italic font-bold text-lg">D</span>
                  </div>
                  <span className="font-sans font-bold text-xl tracking-tight text-slate-900">Doculens</span>
                </div>
                <h1 className="font-serif italic font-light text-4xl text-slate-900 mb-2 leading-tight">
                  Welcome back
                </h1>
                <p className="text-sm text-slate-500">Sign in to your Doculens account</p>
              </div>

              {/* Error Banner */}
              {formError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-medium mb-5 animate-fadeIn">
                  {formError}
                </div>
              )}

              {/* Email Not Verified Banner */}
              {isUnverified && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs mb-5 animate-fadeIn">
                  <p className="font-semibold text-amber-800 mb-1">Email not verified</p>
                  <p className="text-amber-700 mb-2">
                    Please check your inbox and click the verification link before logging in.
                  </p>
                  {resendStatus === "sent" ? (
                    <p className="font-medium text-emerald-600">Verification email sent! Check your inbox.</p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resendStatus === "sending"}
                      className="font-semibold text-amber-800 underline hover:text-amber-900 disabled:opacity-60"
                    >
                      {resendStatus === "sending" ? "Sending..." : "Resend verification email"}
                    </button>
                  )}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {/* Email Field */}
                <Input
                  id="email"
                  type="email"
                  label="Email Address"
                  placeholder="name@company.com"
                  error={errors.email?.message}
                  icon={<Mail className="w-4 h-4" />}
                  disabled={isSubmitting}
                  {...register("email")}
                />

                {/* Password Field */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label
                      htmlFor="password"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-400 cursor-pointer"
                    >
                      Password
                    </label>
                    <a
                      className="text-xs font-medium text-sky-500 hover:text-sky-600 hover:underline transition-colors"
                      href="#"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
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
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full h-11 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-sky-100"
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
                  >
                    {!isSubmitting && (
                      <>
                        <span>Sign in</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {/* Divider */}
              <div className="py-6 flex items-center gap-3">
                <div className="h-px bg-slate-100 flex-1"></div>
                <span className="text-xs text-slate-400 font-medium">or continue with</span>
                <div className="h-px bg-slate-100 flex-1"></div>
              </div>

              {/* SSO */}
              <div>
                <button
                  type="button"
                  className="w-full h-11 bg-white border border-slate-200 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-50 transition-colors font-semibold text-sm text-slate-700 active:scale-[0.98] shadow-sm"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    ></path>
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    ></path>
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    ></path>
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    ></path>
                  </svg>
                  <span>Google</span>
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 text-center mt-auto border-t border-slate-100">
            <p className="text-xs text-slate-400 leading-relaxed">
              By signing in, you agree to our{" "}
              <a className="text-slate-500 hover:text-slate-900 transition-colors underline" href="#">
                Terms of Service
              </a>{" "}
              and{" "}
              <a className="text-slate-500 hover:text-slate-900 transition-colors underline" href="#">
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
