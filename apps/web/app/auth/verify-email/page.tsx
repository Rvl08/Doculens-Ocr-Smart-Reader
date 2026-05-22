"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found. Please check your email link.");
      return;
    }

    api
      .get<{ message: string }>(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((data) => {
        setStatus("success");
        setMessage(data.message || "Email verified successfully.");
      })
      .catch((err: any) => {
        setStatus("error");
        setMessage(
          err.message ||
            "This verification link has expired or is invalid. Please request a new one."
        );
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-[400px] bg-white rounded-xl border border-slate-200 p-10 text-center shadow-sm">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="h-8 w-8 rounded-lg bg-sky-500 flex items-center justify-center">
            <span className="text-white font-serif italic font-bold text-lg">D</span>
          </div>
          <span className="font-sans font-bold text-xl tracking-tight text-slate-900">Doculens</span>
        </div>

        {status === "loading" && (
          <>
            <div className="w-14 h-14 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-7 h-7 text-slate-400 animate-spin" />
            </div>
            <h1 className="font-serif italic font-light text-2xl text-slate-900 mb-2">
              Verifying your email…
            </h1>
            <p className="text-sm text-slate-500">Please wait a moment.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-7 h-7 text-emerald-500" />
            </div>
            <h1 className="font-serif italic font-light text-2xl text-slate-900 mb-2">
              Email verified!
            </h1>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">{message}</p>
            <Link
              href="/auth/login/"
              className="inline-flex items-center justify-center w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition-colors"
            >
              Continue to login
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-7 h-7 text-red-500" />
            </div>
            <h1 className="font-serif italic font-light text-2xl text-slate-900 mb-2">
              Verification failed
            </h1>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">{message}</p>
            <Link
              href="/auth/login/"
              className="inline-flex items-center justify-center w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition-colors"
            >
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
