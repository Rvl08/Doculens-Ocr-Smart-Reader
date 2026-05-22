"use client";

import React from "react";
import Link from "next/link";
import { FileQuestion, ChevronLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-24 sm:py-32 lg:px-8">
      <div className="text-center">
        {/* Large Decorative 404 in Instrument Serif */}
        <p className="font-serif text-9xl font-semibold text-blue-600 animate-pulse tracking-widest">
          404
        </p>
        
        {/* Decorative Icon */}
        <div className="mt-6 flex justify-center text-blue-500">
          <FileQuestion className="h-16 w-16 animate-bounce" />
        </div>

        {/* Heading & Description */}
        <h1 className="mt-4 font-sans text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Page Not Found
        </h1>
        <p className="mt-6 font-sans text-base leading-7 text-slate-600 max-w-md mx-auto">
          Sorry, we couldn&apos;t find the page you&apos;re looking for. It might have been moved, deleted, or never existed in the first place.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Link
            href="/dashboard/"
            className="flex items-center gap-2 rounded-md bg-blue-600 px-5 py-3 font-sans text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-all duration-200 hover:-translate-y-0.5"
          >
            <Home className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1 font-sans text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors duration-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Go to Landing Page
          </Link>
        </div>
      </div>
    </div>
  );
}
