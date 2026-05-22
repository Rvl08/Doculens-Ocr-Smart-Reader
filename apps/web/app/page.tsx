"use client";

import { useState, useEffect } from "react";

// ==========================================
// COMPLIANT ADAPTIVE ICON COMPONENT
// ==========================================
const Icon = ({ name, className = "w-5 h-5", ...props }: { name: string; className?: string; [key: string]: unknown }) => {
  switch (name) {
    case "upload-cloud":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
        </svg>
      );
    case "file-text":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      );
    case "receipt":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.656 48.656 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7C4.547 9.547 4.5 10.768 4.5 12s.047 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7C19.453 14.453 19.5 13.232 19.5 12zm-3 0a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 0c0 1.657-1.007 3-2.25 3S12 13.657 12 12m0 0c0-1.657 1.007-3 2.25-3S16 10.343 16 12z" />
        </svg>
      );
    case "scan-line":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5m10.125 1.125c0-.621-.504-1.125-1.125-1.125h-4.5m-10.125 14.25c0 .621.504 1.125 1.125 1.125h4.5m10.125-1.125c0 .621-.504 1.125-1.125 1.125h-4.5M3 12h18" />
        </svg>
      );
    case "check-circle-2":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "clock":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "sliders-horizontal":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 13.5V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m12-3V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m-6-9V3.75m0 3.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 9.75V10.5" />
        </svg>
      );
    case "download":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
      );
    case "chevron-down":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      );
    case "code":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
        </svg>
      );
    case "lock":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
      );
    case "sparkles":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l-.813-5.096L3 15l5.188-.813L9 9l.813 5.187L15 15l-5.187.904zM18 5.25L17.25 8l-.75-2.75L13.75 4.5l2.75-.75L17.25 1l.75 2.75L20.75 4.5l-2.75.75z" />
        </svg>
      );
    case "shield":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      );
    case "terminal":
      return (
        <svg fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className={className} {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5l3 2.25-3 2.25m4.5 0h6.25" />
        </svg>
      );
    default:
      return null;
  }
};

// ==========================================
// DYNAMIC DOCUMENTS DATA STRUCTURE
// ==========================================
const PREMIUM_DOCUMENTS = [
  {
    id: "stripe-invoice",
    type: "Invoice",
    fileName: "INV-2026_09A.pdf",
    vendor: "Stripe Payments UK",
    date: "2026-05-18",
    amount: "£4,120.00",
    tax: "£824.00",
    status: "Approved",
    confidence: {
      vendor: { value: "Stripe Payments UK", score: 99, level: "high", reason: "Exact cross-reference validation via registered business registration numbers." },
      date: { value: "2026-05-18", score: 97, level: "high", reason: "Parsed standard ISO notation directly from header timestamp block." },
      amount: { value: "£4,120.00", score: 99, level: "high", reason: "Line total calculation checks out with exact accuracy metrics." },
      tax: { value: "£824.00", score: 98, level: "high", reason: "Standard UK 20% VAT verified." },
    },
    rawMetadata: { merchant_id: "ST-99881A", currency: "GBP", line_items_count: 4, nlp_processing_ms: 112 },
    canvasPoints: [
      { id: "v", label: "Vendor Name Match", x: "8%", y: "12%", w: "65%", h: "10%", color: "emerald" },
      { id: "d", label: "Date Segment", x: "8%", y: "25%", w: "35%", h: "6%", color: "emerald" },
      { id: "t", label: "Calculated VAT Total", x: "60%", y: "65%", w: "32%", h: "8%", color: "emerald" },
      { id: "a", label: "Gross Balance Match", x: "60%", y: "75%", w: "32%", h: "10%", color: "emerald" },
    ],
  },
  {
    id: "nordic-statement",
    type: "Bank Statement",
    fileName: "NORD_MAY_STMT.pdf",
    vendor: "Nordic Consulting",
    date: "2026-05-01",
    amount: "$18,500.00",
    tax: "$0.00",
    status: "Needs Review",
    confidence: {
      vendor: { value: "Nordic Consulting", score: 95, level: "high", reason: "Merchant metadata matched successfully via transaction history comparison." },
      date: { value: "2026-05-01", score: 72, level: "medium", reason: "Document contained conflicting date blocks (processing date vs statement interval)." },
      amount: { value: "$18,500.00", score: 96, level: "high", reason: "Total balance matches validated transaction history block." },
      tax: { value: "$0.00", score: 48, level: "low", reason: "Field blank. Defaulted to zero but requires validation under regional VAT guidelines." },
    },
    rawMetadata: { merchant_id: "NORD-1120B", currency: "USD", line_items_count: 1, nlp_processing_ms: 185 },
    canvasPoints: [
      { id: "v", label: "Merchant Match", x: "8%", y: "12%", w: "70%", h: "10%", color: "emerald" },
      { id: "d", label: "Statement Interval", x: "8%", y: "25%", w: "40%", h: "8%", color: "amber" },
      { id: "t", label: "Tax Field", x: "60%", y: "65%", w: "32%", h: "8%", color: "rose" },
      { id: "a", label: "Closing Balance", x: "60%", y: "75%", w: "32%", h: "10%", color: "emerald" },
    ],
  },
  {
    id: "blue-bottle-coffee",
    type: "Receipt",
    fileName: "BB_08234.png",
    vendor: "Blue Bottle SF",
    date: "2026-05-19",
    amount: "$32.40",
    tax: "$2.58",
    status: "Needs Review",
    confidence: {
      vendor: { value: "Blue Bottle SF", score: 92, level: "high", reason: "Extracted brand via semantic logo recognition patterns." },
      date: { value: "2026-05-19", score: 88, level: "high", reason: "Direct extraction from timestamp line at top." },
      amount: { value: "$32.40", score: 41, level: "low", reason: "Low OCR token match density near text due to thermal printer paper smudge." },
      tax: { value: "$2.58", score: 55, level: "medium", reason: "Matched local tax guidelines but characters were slightly distorted." },
    },
    rawMetadata: { merchant_id: "BBC-88201", currency: "USD", line_items_count: 3, nlp_processing_ms: 210 },
    canvasPoints: [
      { id: "v", label: "Header Merchant", x: "15%", y: "10%", w: "70%", h: "12%", color: "emerald" },
      { id: "d", label: "Timestamp Marker", x: "15%", y: "24%", w: "50%", h: "6%", color: "emerald" },
      { id: "t", label: "Calculated Sales Tax", x: "55%", y: "65%", w: "35%", h: "8%", color: "amber" },
      { id: "a", label: "Smudged Total Line", x: "55%", y: "75%", w: "35%", h: "10%", color: "rose" },
    ],
  },
];

// ==========================================
// FAQ ACCORDION STATIC DATA
// ==========================================
const FAQ_ITEMS = [
  {
    q: "How does Doculens achieve higher accuracy than legacy OCR systems?",
    a: "Unlike traditional template-based or coordinate-based optical scanners that fail when layouts shift by even a few pixels, Doculens utilizes contextual Language-Vision Models (LVMs). It reads the document semantically, interpreting keys, balance charts, and handwritten dates much like a human accountant would, and maps them to clean formats instantly.",
  },
  {
    q: "What is the 'Human-in-the-Loop' Confidence System?",
    a: "Every transaction, invoice, or receipt analyzed is graded with real-time confidence scores. High-certainty documents are cleared automatically, while low-confidence fields (such as smudged printing or handwritten corrections) trigger precise amber or red visual cues. This draws your attention instantly to only the specific values that need attention.",
  },
  {
    q: "Can Doculens handle structured exports for our custom ERP setups?",
    a: "Absolutely. You can download your approved records in cleanly structured Excel sheets, download standardized CSV files, or pull automated schema structures directly into custom enterprise systems through our secure developer API channels.",
  },
];

// ==========================================
// MAIN LANDING PAGE
// ==========================================
export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [activeDocId, setActiveDocId] = useState("stripe-invoice");
  const [billingCycle, setBillingCycle] = useState("annual");
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [activePipelineStep, setActivePipelineStep] = useState(2);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="bg-[#FFFFFF] text-[#0F172A] selection:bg-blue-100 selection:text-blue-900 min-h-screen relative overflow-x-hidden antialiased">

      {/* Font Stack & Custom CSS */}
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

        .serif-font { font-family: 'Instrument Serif', serif; }
        .mono-font { font-family: 'JetBrains Mono', monospace; }
        .ui-font { font-family: 'Plus Jakarta Sans', sans-serif; }

        .premium-noise::before {
          content: "";
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0.012;
          pointer-events: none;
          z-index: 1;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
        }

        .schematic-grid {
          background-size: 40px 40px;
          background-image: linear-gradient(to right, rgba(15, 23, 42, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(15, 23, 42, 0.03) 1px, transparent 1px);
        }

        @keyframes scroll-marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .animate-scroll-marquee {
          animation: scroll-marquee 40s linear infinite;
        }

        @keyframes laser-wipe {
          0% { transform: translate3d(0, 0, 0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translate3d(0, 280px, 0); opacity: 0; }
        }
        .animate-laser-wipe {
          animation: laser-wipe 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          will-change: transform, opacity;
        }

        .card-transform-premium {
          transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.15s ease;
          will-change: transform, box-shadow;
        }
        .card-transform-premium:hover {
          transform: translateY(-4px);
        }

        @keyframes straighten-doc {
          0% { transform: rotate(-12deg) scale(0.9); }
          50% { transform: rotate(2deg) scale(1.02); }
          100% { transform: rotate(0deg) scale(1); }
        }
        .straighten-animation {
          animation: straighten-doc 1s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        @keyframes pulse-node {
          0%, 100% { transform: scale(0.9); opacity: 0.7; }
          50% { transform: scale(1.2); opacity: 1; box-shadow: 0 0 12px rgba(16, 185, 129, 0.6); }
        }
        .pulse-node-effect {
          animation: pulse-node 2s infinite ease-in-out;
        }

        @keyframes fade-in {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out forwards;
        }
      ` }} />

      {/* Background Overlays */}
      <div className="absolute inset-0 premium-noise pointer-events-none z-30" />
      <div className="absolute top-0 inset-x-0 h-[800px] schematic-grid opacity-80 pointer-events-none" />

      <a href="#content-anchor" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-[#1A56DB] text-white px-5 py-2.5 rounded font-semibold z-50">
        Skip to content
      </a>

      {/* STICKY HEADER */}
      <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-white/85 backdrop-blur-md border-b border-[#E2E8F0] py-3.5 shadow-sm"
          : "bg-transparent py-5"
      }`}>
        <div className="max-w-[1120px] mx-auto px-6 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-white font-black text-sm relative overflow-hidden">
              <span className="relative z-10 font-bold tracking-tighter">Dl</span>
              <div className="absolute inset-0 bg-gradient-to-tr from-[#1A56DB] to-[#0EA5E9] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
            <span className="font-extrabold text-lg text-[#0F172A] tracking-[-0.03em] ui-font">Doculens</span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#475569]">
            <a href="#demo" className="hover:text-[#0F172A] transition-colors duration-150">Interactive Demo</a>
            <a href="#features" className="hover:text-[#0F172A] transition-colors duration-150">Features</a>
            <a href="#workflow" className="hover:text-[#0F172A] transition-colors duration-150">How It Works</a>
            <a href="#pricing" className="hover:text-[#0F172A] transition-colors duration-150">Pricing</a>
          </nav>

          <div className="flex items-center gap-4">
            <a href="/auth/login/" className="text-sm font-semibold text-[#475569] hover:text-[#0F172A] transition-colors py-1.5">
              Sign in
            </a>
            <a
              href="/auth/register/"
              className="bg-[#1A56DB] hover:bg-[#1648C2] text-white text-xs md:text-sm font-bold px-5 py-2.5 rounded-lg shadow-md hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-150 transform active:scale-[0.98] inline-flex items-center gap-2"
            >
              <span>Start Free</span>
              <Icon name="arrow-right" className="w-4 h-4 flex-shrink-0" />
            </a>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main id="content-anchor" className="relative z-10">

        {/* HERO SECTION */}
        <section className="relative pt-36 pb-24 md:pt-48 md:pb-32 overflow-hidden">
          <div className="max-w-[1120px] mx-auto px-6 relative z-20 text-center">

            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#EFF6FF] border border-blue-200/50 rounded-full text-[#1A56DB] text-xs font-semibold tracking-wider uppercase mb-8">
              <Icon name="sparkles" className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
              <span>Next-Gen Document Intelligence</span>
            </div>

            <h1 className="serif-font text-5xl md:text-7xl lg:text-[5.5rem] text-[#0F172A] tracking-tight leading-[1.05] max-w-5xl mx-auto mb-8">
              Precision AI that turns raw <br />
              financial documents into <span className="italic text-[#1A56DB]">structured data.</span>
            </h1>

            <p className="text-[#475569] text-base md:text-lg max-w-2xl mx-auto mb-12 leading-relaxed tracking-tight">
              Say goodbye to fragile template layouts and manual data entry. Upload invoices, statements, and thermal coffee receipts to extract perfect keys validated with automatic confidence grading.
            </p>

            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-16">
              <a
                href="/auth/register/"
                className="w-full sm:w-auto bg-[#1A56DB] hover:bg-[#1648C2] text-white font-bold text-sm px-8 py-4 rounded-lg shadow-lg hover:shadow-xl hover:shadow-blue-500/15 transition-all duration-150 transform active:scale-95 text-center flex items-center justify-center gap-2"
              >
                <span>Start Free — No card required</span>
                <Icon name="arrow-right" className="w-4 h-4" />
              </a>
              <a
                href="#demo"
                className="w-full sm:w-auto bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#94A3B8] text-[#0F172A] font-bold text-sm px-8 py-4 rounded-lg shadow-xs hover:bg-[#F8FAFC] transition-all duration-150 text-center"
              >
                See how it works
              </a>
            </div>

            {/* Browser Frame */}
            <div className="max-w-5xl mx-auto relative group">
              <div className="absolute -inset-2 bg-gradient-to-r from-[#1A56DB] to-[#0EA5E9] rounded-2xl opacity-10 blur-2xl group-hover:opacity-15 transition-opacity duration-700" />

              <div className="relative bg-white rounded-xl border border-[#CBD5E1] overflow-hidden shadow-2xl">
                <div className="bg-[#F8FAFC] px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/60" />
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded py-0.5 px-10 text-[10px] text-[#94A3B8] font-mono select-none">
                    app.doculens.com/dashboard
                  </div>
                  <div className="w-10" />
                </div>

                <div className="bg-white p-5 md:p-8 text-left grid grid-cols-1 md:grid-cols-12 gap-8">
                  <div className="md:col-span-4 border-r border-[#E2E8F0] pr-6 hidden md:block">
                    <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-[#E2E8F0]">
                      <div className="w-7 h-7 rounded bg-blue-50 flex items-center justify-center text-xs text-[#1A56DB] font-extrabold">A</div>
                      <div>
                        <h4 className="text-xs font-bold text-[#0F172A]">Acme Inc.</h4>
                        <span className="text-[10px] text-[#94A3B8]">Workspace Administrator</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="bg-[#EFF6FF] text-[#1A56DB] rounded-lg px-3 py-2 text-xs font-bold flex items-center gap-2">
                        <Icon name="file-text" className="w-4 h-4" /> Documents List
                      </div>
                      <div className="hover:bg-[#F8FAFC] text-[#475569] rounded-lg px-3 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors">
                        <Icon name="sliders-horizontal" className="w-4 h-4" /> Extraction Rules
                      </div>
                      <div className="hover:bg-[#F8FAFC] text-[#475569] rounded-lg px-3 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors">
                        <Icon name="download" className="w-4 h-4" /> Export Config
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-8 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">Active AI Extract pipeline</h3>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#1A56DB] bg-[#EFF6FF] px-2 py-0.5 rounded">99.2% average accuracy</span>
                    </div>

                    <div className="space-y-3">
                      <div
                        onClick={() => setActiveDocId("stripe-invoice")}
                        className={`p-4 rounded-lg flex items-center justify-between border cursor-pointer transition-all duration-200 ${
                          activeDocId === "stripe-invoice"
                            ? "bg-blue-50/50 border-[#1A56DB] shadow-sm scale-[1.01]"
                            : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-10 bg-slate-50 border rounded flex items-center justify-center font-mono text-[9px] text-[#475569]">PDF</div>
                          <div>
                            <span className="text-xs font-bold text-[#0F172A]">INV-2026_09A.pdf</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-[#94A3B8] font-mono font-semibold">18 May 2026</span>
                              <span className="w-1 h-1 bg-slate-300 rounded-full" />
                              <span className="text-[10px] text-[#10B981] font-bold uppercase tracking-wide">99% CONFIDENT</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="mono-font text-xs font-bold text-[#0F172A]">£4,120.00</span>
                          <span className="block text-[10px] bg-[#ECFDF5] text-[#065F46] px-2 py-0.5 rounded-full font-bold mt-1 text-center">Approved</span>
                        </div>
                      </div>

                      <div
                        onClick={() => setActiveDocId("blue-bottle-coffee")}
                        className={`p-4 rounded-lg flex items-center justify-between border cursor-pointer transition-all duration-200 ${
                          activeDocId === "blue-bottle-coffee"
                            ? "bg-[#FFFBEB] border-amber-300 shadow-sm scale-[1.01]"
                            : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-10 bg-white border rounded flex items-center justify-center font-mono text-[9px] text-amber-600">PNG</div>
                          <div>
                            <span className="text-xs font-bold text-[#991B1B]">BB_08234.png</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-amber-700 font-mono font-semibold">19 May 2026</span>
                              <span className="w-1 h-1 bg-amber-300 rounded-full" />
                              <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wide">NEEDS MANUAL CONFIRMATION</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="mono-font text-xs font-bold text-amber-900">$32.40</span>
                          <span className="block text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold mt-1 text-center">Attention</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COMPANY MARQUEE */}
        <section className="bg-white py-14 border-y border-[#E2E8F0] overflow-hidden relative z-20">
          <div className="max-w-[1120px] mx-auto px-6 mb-8 text-center">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#94A3B8]">
              Trusted by scaling finance divisions at
            </h2>
          </div>

          <div className="flex w-full overflow-hidden select-none">
            <div className="flex whitespace-nowrap gap-16 py-3 animate-scroll-marquee min-w-full items-center">
              <div className="flex items-center gap-20">
                <span className="text-base font-extrabold text-[#94A3B8]/70 tracking-widest font-mono">VOLTA INTELLIGENT</span>
                <span className="text-lg font-black text-[#94A3B8]/70 tracking-tighter serif-font italic">ApexCorp Advisors</span>
                <span className="text-xs font-semibold tracking-[0.3em] text-[#94A3B8]/70 uppercase">K I N E T I C S</span>
                <span className="text-base font-bold text-[#94A3B8]/70 font-serif">Acme Logistics Corp</span>
                <span className="text-sm font-extrabold text-[#94A3B8]/70 uppercase tracking-[0.2em] font-mono">STRATOS_CORE</span>
                <span className="text-base font-semibold text-[#94A3B8]/70">bento.ai accounting</span>
              </div>
              <div className="flex items-center gap-20">
                <span className="text-base font-extrabold text-[#94A3B8]/70 tracking-widest font-mono">VOLTA INTELLIGENT</span>
                <span className="text-lg font-black text-[#94A3B8]/70 tracking-tighter serif-font italic">ApexCorp Advisors</span>
                <span className="text-xs font-semibold tracking-[0.3em] text-[#94A3B8]/70 uppercase">K I N E T I C S</span>
                <span className="text-base font-bold text-[#94A3B8]/70 font-serif">Acme Logistics Corp</span>
                <span className="text-sm font-extrabold text-[#94A3B8]/70 uppercase tracking-[0.2em] font-mono">STRATOS_CORE</span>
                <span className="text-base font-semibold text-[#94A3B8]/70">bento.ai accounting</span>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE WORKBENCH */}
        <section id="demo" className="py-24 md:py-32 bg-white relative z-20 border-b border-[#E2E8F0] scroll-mt-16">
          <div className="max-w-[1120px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-16">
              <div className="lg:col-span-7 space-y-3">
                <span className="text-[#1A56DB] text-xs font-extrabold uppercase tracking-widest">Interactive Sandbox</span>
                <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-tight font-sans">
                  The Interactive <br />Doculens Workbench
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm text-[#475569] leading-relaxed">
                  Select sample documents below to run optical scans, edit extraction fields, and watch the visual confidence indicator adjust instantly.
                </p>
              </div>
            </div>

            <InteractiveSandbox activeDocId={activeDocId} setActiveDocId={setActiveDocId} />
          </div>
        </section>

        {/* FEATURES BENTO GRID */}
        <section id="features" className="py-24 md:py-32 bg-white relative z-20 scroll-mt-16 border-b border-[#E2E8F0]">
          <div className="max-w-[1120px] mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-20">
              <span className="text-[#1A56DB] text-xs font-bold uppercase tracking-[0.2em] block mb-3">AUTOMATION ARCHITECTURE</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0F172A] leading-tight font-sans">
                Engineered for maximum transactional reliability.
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed mt-4">
                Leave fragile template bounds in the past. Doculens implements structural understanding to map layouts instantly, ensuring clean metrics.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between group hover:border-[#CBD5E1] transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded bg-[#EFF6FF] text-[#1A56DB] flex items-center justify-center">
                    <Icon name="sparkles" className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Adaptive AI Vision Parsing</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Our semantic engine processes documents contextually, recognizing currency, tax totals, and item lists regardless of printing formats, creased lines, or tilted pages.
                  </p>
                </div>
                <BentoAdaptiveVision />
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between group hover:border-[#CBD5E1] transition-all duration-300 relative card-transform-premium">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded bg-[#F0F9FF] text-[#0EA5E9] flex items-center justify-center">
                    <Icon name="scan-line" className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Human-in-the-Loop Safeguard</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Doculens tracks extraction confidence scores for every single token. Adjust flagged items live to instantly verify.
                  </p>
                </div>
                <BentoHumanInTheLoop />
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between group hover:border-[#CBD5E1] transition-all duration-300 relative card-transform-premium">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
                    <Icon name="code" className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Developer API Integration</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Forward validated parameters straight to standard databases, ERP accounting software, or enterprise APIs with highly detailed structure support.
                  </p>
                </div>
                <BentoDeveloperAPI />
              </div>

              <div className="lg:col-span-7 bg-[#0F172A] text-white p-8 rounded-xl flex flex-col justify-between group hover:border-slate-800 transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded bg-blue-500/15 text-blue-400 flex items-center justify-center">
                    <Icon name="shield" className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Bank-Grade Audit Security</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    All document scans are processed in secure, isolated sandboxes. Toggle privacy levels below to see live pipeline adjustments.
                  </p>
                </div>
                <BentoSecurity />
              </div>
            </div>
          </div>
        </section>

        {/* PIPELINE WORKFLOW */}
        <section id="workflow" className="py-24 md:py-32 bg-[#F8FAFC] relative z-20 scroll-mt-16 border-b border-[#E2E8F0]">
          <div className="max-w-[1120px] mx-auto px-6">
            <div className="text-center max-w-xl mx-auto mb-20">
              <span className="text-[#1A56DB] text-xs font-bold uppercase tracking-widest block mb-3">PIPELINE ANALYSIS</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0F172A] font-sans">
                From Raw Sheet to System Database
              </h2>
              <p className="text-sm text-[#475569] mt-3 leading-relaxed">
                Click a step to inspect the corresponding operational state of our document ingestion workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative mb-12">
              <div className="hidden lg:block absolute top-12 left-[15%] right-[15%] h-0.5 border-t border-dashed border-slate-300 z-0 pointer-events-none" />

              {[
                { step: 1, icon: "upload-cloud", title: "Ingestion & Standard Prep", desc: "Upload file arrays in PNG, JPG, or PDF. Doculens straightens rotated scans and prepares raw image contrast instantly." },
                { step: 2, icon: "scan-line", title: "Neural Extraction Map", desc: "Our LLM-powered parser evaluates keys, currencies, and line arrays contextually, adding structural confidence values." },
                { step: 3, icon: "download", title: "Instant Structured Output", desc: "Approve flagged metrics in the interactive workbench, then export to CSV formats, Excel sheets, or system database webhooks." },
              ].map(({ step, icon, title, desc }) => (
                <div
                  key={step}
                  onClick={() => setActivePipelineStep(step)}
                  className={`bg-white border p-6 rounded-xl relative z-10 cursor-pointer transition-all duration-200 ${
                    activePipelineStep === step
                      ? "border-[#1A56DB] shadow-md -translate-y-1"
                      : "border-[#E2E8F0] opacity-80 hover:opacity-100"
                  }`}
                >
                  <span className={`serif-font text-5xl font-bold block mb-4 transition-colors ${
                    activePipelineStep === step ? "text-[#1A56DB]" : "text-slate-200"
                  }`}>0{step}</span>
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-[#1A56DB] flex items-center justify-center mb-4 border">
                    <Icon name={icon} className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] mb-2 font-sans">{title}</h3>
                  <p className="text-xs text-[#475569] leading-relaxed font-normal">{desc}</p>
                </div>
              ))}
            </div>

            <PipelineGraph activeStep={activePipelineStep} />
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-24 md:py-32 bg-white relative z-20 border-b border-[#E2E8F0]">
          <div className="max-w-[1120px] mx-auto px-6">
            <div className="text-center max-w-xl mx-auto mb-20">
              <span className="text-[#1A56DB] text-xs font-bold uppercase tracking-widest block mb-3">OPERATIONAL OUTCOMES</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0F172A] font-sans">
                Validated by leading auditors.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between">
                <p className="text-sm md:text-base text-[#475569] italic leading-relaxed mb-8">
                  &ldquo;Before installing Doculens, verifying hundreds of physical invoices manually took our operations desk more than 16 hours a week. Now, everything clears automatically.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700">JS</div>
                  <div>
                    <h4 className="text-xs font-bold text-[#0F172A]">Jonathan Sinclair</h4>
                    <span className="text-[10px] text-[#94A3B8]">Head of Ops, ApexCorp</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border-2 border-[#1A56DB] p-8 rounded-xl flex flex-col justify-between relative shadow-lg transform md:-translate-y-2">
                <div className="absolute top-0 right-8 -translate-y-1/2 bg-[#1A56DB] text-white text-[9px] font-bold tracking-widest uppercase px-3 py-0.5 rounded-full">
                  Verified Audit case
                </div>
                <p className="text-sm md:text-base text-[#0F172A] font-medium leading-relaxed mb-8">
                  &ldquo;The confidence bars are incredibly intuitive. Rather than checking every line item on thousands of transactions, our auditors only look at fields that trigger low-confidence tags. Accuracy is perfect.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">MR</div>
                  <div>
                    <h4 className="text-xs font-bold text-[#0F172A]">Melissa Richards</h4>
                    <span className="text-[10px] text-[#1A56DB] font-extrabold">Finance Lead, Volta Intl</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between">
                <p className="text-sm md:text-base text-[#475569] italic leading-relaxed mb-8">
                  &ldquo;Direct data export configuration patterns match standard layouts perfectly out of the box. No manual structural translation troubleshooting required.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-800">DL</div>
                  <div>
                    <h4 className="text-xs font-bold text-[#0F172A]">Diana Lowenthal</h4>
                    <span className="text-[10px] text-[#94A3B8]">Lead Analyst, Bento Group</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="py-24 md:py-32 bg-[#F8FAFC] relative z-20 scroll-mt-16">
          <div className="max-w-[1120px] mx-auto px-6">
            <div className="text-center max-w-xl mx-auto mb-16">
              <span className="text-[#1A56DB] text-xs font-bold uppercase tracking-widest block mb-3">PLAN SELECTION</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0F172A] font-sans">
                Predictable subscription plans.
              </h2>
              <p className="text-sm text-[#475569] mt-3">
                Choose the scale fitting your corporate transaction load.
              </p>

              <div className="inline-flex items-center bg-white border border-[#E2E8F0] p-1 rounded-xl shadow-xs mt-8">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                    billingCycle === "monthly" ? "bg-[#1A56DB] text-white" : "text-[#475569]"
                  }`}
                >
                  Monthly Rates
                </button>
                <button
                  onClick={() => setBillingCycle("annual")}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    billingCycle === "annual" ? "bg-[#1A56DB] text-white" : "text-[#475569]"
                  }`}
                >
                  <span>Annual Saving 20%</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-20">
              {/* Free */}
              <div className="bg-white border border-[#E2E8F0] p-8 rounded-xl flex flex-col justify-between hover:border-[#CBD5E1] transition-all duration-300 hover:-translate-y-1">
                <div>
                  <span className="text-xs font-bold text-[#475569] uppercase tracking-wider block mb-4">Free Plan</span>
                  <div className="mb-6">
                    <span className="text-4xl font-extrabold text-[#0F172A]">$0</span>
                    <span className="text-xs text-[#94A3B8]">/ month</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed mb-8">
                    Best for individuals testing extraction engine algorithms on custom reports.
                  </p>
                  <ul className="space-y-3 text-xs font-semibold text-[#475569]">
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>50 document parses / month</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>Basic bounding boxes</span>
                    </li>
                    <li className="flex items-center gap-2 text-slate-300">
                      <svg className="w-4 h-4 text-slate-200" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      <span>Developer API keys</span>
                    </li>
                  </ul>
                </div>
                <a href="/auth/register/" className="mt-8 w-full py-3 border border-[#E2E8F0] hover:bg-[#F8FAFC] text-center rounded-lg text-xs font-bold text-[#0F172A] transition-colors block">
                  Start Free Sandbox
                </a>
              </div>

              {/* Pro */}
              <div className="bg-white border-2 border-[#1A56DB] p-8 rounded-xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 relative shadow-lg">
                <div className="absolute top-0 right-8 -translate-y-1/2 bg-[#1A56DB] text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
                <div>
                  <span className="text-xs font-bold text-[#1A56DB] uppercase tracking-wider block mb-4">Doculens Pro</span>
                  <div className="mb-6">
                    <span className="text-4xl font-extrabold text-[#0F172A]">
                      {billingCycle === "annual" ? "$79" : "$99"}
                    </span>
                    <span className="text-xs text-[#94A3B8]">/ month</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed mb-8">
                    Best for operations divisions processing hundreds of monthly PDF transactions.
                  </p>
                  <ul className="space-y-3 text-xs font-semibold text-[#475569]">
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>1,500 document parses / month</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>Confidence score markers</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>Unlimited Excel CSV exports</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-[#10B981]" />
                      <span>Priority ticketing support</span>
                    </li>
                  </ul>
                </div>
                <a href="/auth/register/" className="mt-8 w-full py-3 bg-[#1A56DB] hover:bg-[#1648C2] text-white text-center rounded-lg text-xs font-bold transition-colors block shadow-md">
                  Start Pro Trial
                </a>
              </div>

              {/* Enterprise */}
              <div className="bg-[#0F172A] text-white border border-slate-800 p-8 rounded-xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-1">
                <div>
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider block mb-4">Enterprise</span>
                  <div className="mb-6">
                    <span className="text-4xl font-extrabold text-white">$249</span>
                    <span className="text-xs text-slate-400">/ month</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-8">
                    Custom extraction limits, custom compliance frameworks, and isolated server nodes.
                  </p>
                  <ul className="space-y-3 text-xs font-semibold text-slate-300">
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-blue-500" />
                      <span>Unlimited transactional scans</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-blue-500" />
                      <span>Custom API &amp; database triggers</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-blue-500" />
                      <span>SOC2 &amp; custom data clearing</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Icon name="check-circle-2" className="w-4 h-4 text-blue-500" />
                      <span>Dedicated technical engineer</span>
                    </li>
                  </ul>
                </div>
                <a href="mailto:hello@doculens.com" className="mt-8 w-full py-3 bg-white hover:bg-slate-100 text-[#0F172A] text-center rounded-lg text-xs font-bold transition-all block">
                  Contact Sales Desk
                </a>
              </div>
            </div>

            {/* FAQ */}
            <div className="max-w-2xl mx-auto border-t border-[#E2E8F0] pt-16">
              <h3 className="text-xl font-bold text-[#0F172A] mb-8 text-center">Frequently Answered Queries</h3>
              <div className="space-y-4">
                {FAQ_ITEMS.map((faq, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div key={idx} className="bg-white rounded-lg border border-slate-200 overflow-hidden transition-all duration-250">
                      <button
                        onClick={() => setActiveFaq(isOpen ? null : idx)}
                        className="w-full p-5 text-left font-bold text-xs md:text-sm flex justify-between items-center text-[#0F172A]"
                      >
                        <span>{faq.q}</span>
                        <Icon name="chevron-down" className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 text-xs text-[#475569] leading-relaxed border-t border-slate-50 pt-3 animate-fade-in">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="py-24 md:py-32 bg-[#0F172A] text-white relative overflow-hidden text-center z-20">
          <div className="absolute inset-x-0 top-1/4 h-1.5 bg-blue-500/10 blur-2xl pointer-events-none" />
          <div className="max-w-3xl mx-auto px-6 relative z-10">
            <h2 className="serif-font text-4xl md:text-6xl tracking-tight leading-tight mb-6">
              Establish total precision <br />
              over your <span className="italic text-blue-400">transaction ledger.</span>
            </h2>
            <p className="text-slate-400 text-xs md:text-sm max-w-md mx-auto mb-10 leading-relaxed font-sans">
              Connect Doculens pipelines in under five minutes. Export clear structured values with verified confidence scoring.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 items-center">
              <a
                href="/auth/register/"
                className="w-full sm:w-auto bg-[#1A56DB] hover:bg-[#1648C2] text-white font-bold text-xs md:text-sm px-8 py-4 rounded-lg shadow-lg hover:shadow-xl transition-all"
              >
                Create Sandbox Account
              </a>
              <span className="text-[11px] text-slate-500">
                Sandbox contains 50 free monthly sheet parses.
              </span>
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#E2E8F0] pt-16 pb-12 text-[#475569] relative z-20">
        <div className="max-w-[1120px] mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-[#0F172A] flex items-center justify-center text-white font-bold text-xs">
                  Dl
                </div>
                <span className="font-extrabold text-sm text-[#0F172A] tracking-tight">Doculens</span>
              </div>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                Next-generation semantic Language-Vision modeling parsing raw merchant receipts directly to custom structured ERP files automatically.
              </p>
              <div className="flex gap-4 pt-2 text-[#94A3B8]">
                <a href="#" className="hover:text-blue-600 transition-colors">
                  <span className="sr-only">Twitter</span>
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                </a>
                <a href="#" className="hover:text-blue-600 transition-colors">
                  <span className="sr-only">LinkedIn</span>
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                </a>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-extrabold text-[#0F172A] tracking-wider uppercase">Product</h4>
              <ul className="space-y-2 text-xs font-medium">
                <li><a href="#features" className="hover:text-[#0F172A] transition-colors">Extraction Core</a></li>
                <li><a href="#demo" className="hover:text-[#0F172A] transition-colors">Workbench Simulator</a></li>
                <li><a href="#pricing" className="hover:text-[#0F172A] transition-colors">Pricing Structure</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Platform Status</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-extrabold text-[#0F172A] tracking-wider uppercase">Company</h4>
              <ul className="space-y-2 text-xs font-medium">
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Technical Blog</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Security Safeguards</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Contact Desk</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-extrabold text-[#0F172A] tracking-wider uppercase">Compliance</h4>
              <ul className="space-y-2 text-xs font-medium">
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">SLA Guarantees</a></li>
                <li><a href="#" className="hover:text-[#0F172A] transition-colors">GDPR &amp; SOC2</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-[#94A3B8] font-medium">
            <span>&copy; 2026 Doculens Technologies Inc. All rights reserved.</span>
            <span>Built with precision for enterprise accounting divisions globally.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: INTERACTIVE WORKBENCH SANDBOX
// ==========================================
interface DocumentData {
  id: string;
  type: string;
  fileName: string;
  vendor: string;
  date: string;
  amount: string;
  tax: string;
  status: string;
  confidence: {
    vendor: { value: string; score: number; level: string; reason: string };
    date: { value: string; score: number; level: string; reason: string };
    amount: { value: string; score: number; level: string; reason: string };
    tax: { value: string; score: number; level: string; reason: string };
  };
  rawMetadata: { merchant_id: string; currency: string; line_items_count: number; nlp_processing_ms: number };
  canvasPoints: { id: string; label: string; x: string; y: string; w: string; h: string; color: string }[];
}

function InteractiveSandbox({
  activeDocId,
  setActiveDocId,
}: {
  activeDocId: string;
  setActiveDocId: (id: string) => void;
}) {
  const [documents, setDocuments] = useState<DocumentData[]>(PREMIUM_DOCUMENTS);
  const [isScanning, setIsScanning] = useState(false);
  const [activeCanvasHover, setActiveCanvasHover] = useState<string | null>(null);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [dropzoneFile, setDropzoneFile] = useState<{ name: string; size: string; progress: number } | null>(null);
  const [processingStage, setProcessingStage] = useState("");

  const currentDoc = documents.find(d => d.id === activeDocId) || documents[0];

  useEffect(() => {
    setIsScanning(true);
    setTerminalLogs([
      `[SYSTEM] Initializing secure document sandbox context...`,
      `[SANDBOX] Loading file stream: ${currentDoc.fileName}`,
      `[OCR] Parsing layout layers with LayoutLMv4 neural models...`,
    ]);

    const timers = [
      setTimeout(() => {
        setTerminalLogs(prev => [
          ...prev,
          `[AI] Detected currency: ${currentDoc.rawMetadata.currency}`,
          `[AI] Extraction mapped ${currentDoc.rawMetadata.line_items_count} items in ${currentDoc.rawMetadata.nlp_processing_ms}ms.`,
        ]);
      }, 350),
      setTimeout(() => {
        setTerminalLogs(prev => [
          ...prev,
          `[CONFIDENCE] Matching: Vendor (${currentDoc.confidence.vendor.score}%), Gross (${currentDoc.confidence.amount.score}%)`,
          `[SYSTEM] Bounding maps validated. Hover coordinates to inspect.`,
        ]);
        setIsScanning(false);
      }, 800),
    ];

    return () => timers.forEach(t => clearTimeout(t));
  }, [activeDocId]);

  const handleLocalInputChange = (fieldKey: "vendor" | "amount" | "tax", value: string) => {
    setDocuments(prevDocs =>
      prevDocs.map(doc => {
        if (doc.id === activeDocId) {
          return {
            ...doc,
            [fieldKey]: value,
            confidence: {
              ...doc.confidence,
              [fieldKey]: {
                ...doc.confidence[fieldKey],
                value,
                score: 100,
                level: "high",
                reason: "Manually verified and confirmed.",
              },
            },
            status: "Approved",
          };
        }
        return doc;
      })
    );
  };

  const triggerDropzoneSimulationLocal = (fileName: string) => {
    setIsProcessingFile(true);
    setDropzoneFile({ name: fileName, size: "342 KB", progress: 5 });

    const stages = [
      { p: 25, label: "Reading image metadata..." },
      { p: 55, label: "Running optical token alignment..." },
      { p: 85, label: "Checking checksums & VAT matches..." },
      { p: 100, label: "Complete" },
    ];

    stages.forEach((s, idx) => {
      setTimeout(() => {
        setDropzoneFile(prev => prev ? { ...prev, progress: s.p } : null);
        setProcessingStage(s.label);
        if (s.p === 100) {
          setTimeout(() => {
            setIsProcessingFile(false);
            const newDoc: DocumentData = {
              id: `custom-${Date.now()}`,
              type: "Invoice",
              fileName,
              vendor: "Acme Digital Services",
              date: "2026-05-22",
              amount: "$890.00",
              tax: "$71.20",
              status: "Approved",
              confidence: {
                vendor: { value: "Acme Digital Services", score: 99, level: "high", reason: "High structural template matching metrics." },
                date: { value: "2026-05-22", score: 95, level: "high", reason: "Direct date translation verified." },
                amount: { value: "$890.00", score: 98, level: "high", reason: "Sums validation checks out successfully." },
                tax: { value: "$71.20", score: 99, level: "high", reason: "Calculation exactly equal to 8% standard platform service charge." },
              },
              rawMetadata: { merchant_id: "ACME-991", currency: "USD", line_items_count: 2, nlp_processing_ms: 140 },
              canvasPoints: [
                { id: "v", label: "Vendor match", x: "8%", y: "12%", w: "65%", h: "10%", color: "emerald" },
                { id: "d", label: "Date segment", x: "8%", y: "25%", w: "35%", h: "6%", color: "emerald" },
                { id: "t", label: "Tax total", x: "60%", y: "65%", w: "32%", h: "8%", color: "emerald" },
                { id: "a", label: "Gross sum", x: "60%", y: "75%", w: "32%", h: "10%", color: "emerald" },
              ],
            };
            setDocuments(prev => [newDoc, ...prev]);
            setActiveDocId(newDoc.id);
          }, 300);
        }
      }, (idx + 1) * 350);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2.5 mb-2 border-b border-[#E2E8F0] pb-6">
        {documents.map(doc => (
          <button
            key={doc.id}
            onClick={() => setActiveDocId(doc.id)}
            className={`px-4 py-3 rounded-lg text-xs font-bold transition-all duration-150 flex items-center gap-2 border ${
              activeDocId === doc.id
                ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
            }`}
          >
            <Icon name={doc.type === "Invoice" ? "file-text" : "receipt"} className="w-4 h-4" />
            <span>{doc.vendor}</span>
            <span className={`text-[9px] font-mono px-1.5 rounded ${
              activeDocId === doc.id ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-500"
            }`}>{doc.type}</span>
          </button>
        ))}

        <button
          disabled={isProcessingFile}
          onClick={() => triggerDropzoneSimulationLocal(`invoice_Acme_May_${Math.floor(Math.random() * 80 + 1)}.pdf`)}
          className="ml-auto px-4 py-3 rounded-lg text-xs font-bold border border-dashed border-[#1A56DB] text-[#1A56DB] bg-blue-50/50 hover:bg-blue-50 flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <Icon name="upload-cloud" className="w-4 h-4 animate-bounce" />
          <span>{isProcessingFile ? "Processing..." : "Upload Simulation File"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-4 md:p-6 overflow-hidden">

        {/* LEFT: Visual Canvas */}
        <div className="lg:col-span-5 bg-[#0F172A] rounded-lg p-6 relative overflow-hidden flex flex-col justify-between min-h-[440px] text-white font-mono text-xs shadow-inner border border-slate-800">
          {isScanning && (
            <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#0EA5E9] to-transparent shadow-[0_0_12px_rgba(14,165,233,1)] z-20 animate-laser-wipe" />
          )}

          <div className="space-y-6 relative z-10 w-full h-full">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wider">SANDBOX CANVAS</span>
              <span className="text-[9px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">LIVE CAMERA BOUNDING</span>
            </div>

            {isScanning ? (
              <div className="space-y-4 py-12 animate-pulse">
                <div className="h-4 bg-slate-800 rounded w-2/3" />
                <div className="h-4 bg-slate-800 rounded w-1/2" />
                <div className="h-4 bg-slate-800 rounded w-5/6" />
              </div>
            ) : (
              <div className="relative w-full h-[290px] bg-slate-900 rounded border border-slate-800 p-4 font-mono text-[11px] text-slate-300">
                {currentDoc.canvasPoints.map(point => {
                  const isHovered = activeCanvasHover === point.id;
                  return (
                    <div
                      key={point.id}
                      onMouseEnter={() => setActiveCanvasHover(point.id)}
                      onMouseLeave={() => setActiveCanvasHover(null)}
                      className={`absolute border transition-all duration-150 cursor-pointer rounded-md flex items-center justify-center p-1 ${
                        isHovered
                          ? "bg-blue-500/20 border-[#1A56DB] text-white shadow-[0_0_10px_rgba(26,86,219,0.5)] z-30"
                          : point.color === "rose"
                          ? "bg-rose-500/5 border-rose-500/30 text-rose-300"
                          : point.color === "amber"
                          ? "bg-amber-500/5 border-amber-500/30 text-amber-300"
                          : "bg-emerald-500/5 border-emerald-500/30 text-emerald-300"
                      }`}
                      style={{ left: point.x, top: point.y, width: point.w, height: point.h }}
                    >
                      <span className="text-[8px] scale-[0.85] uppercase font-bold tracking-tight text-center">
                        {isHovered ? point.label : point.id}
                      </span>
                    </div>
                  );
                })}

                <div className="space-y-4 opacity-30 select-none pointer-events-none w-full h-full pt-1">
                  <div className="space-y-1">
                    <div className="text-slate-500 font-bold uppercase tracking-wider text-[9px]">MERCHANT HEADER MATCH</div>
                    <div className="text-[9px] text-slate-600 font-mono">REGISTRATION: ST-99238A</div>
                  </div>
                  <div className="h-px bg-slate-800 my-4" />
                  <div className="space-y-2">
                    <div className="h-2 bg-slate-800 rounded w-1/3" />
                    <div className="h-2 bg-slate-800 rounded w-2/3" />
                    <div className="h-2 bg-slate-800 rounded w-1/2" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-900 pt-3 text-[10px] text-slate-500 flex justify-between relative z-10">
            <span className="truncate">file: {currentDoc.fileName}</span>
            <span>SSL encrypted sandbox environment</span>
          </div>
        </div>

        {/* RIGHT: Field Extraction Panel */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-[#E2E8F0] p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wider">AI EXTRACT CHANNELS</h3>
                <p className="text-[11px] text-[#475569] mt-0.5">Edit inputs or hover canvas anchors to highlight fields</p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                currentDoc.status === "Approved" ? "bg-[#ECFDF5] text-[#065F46]" : "bg-[#FFFBEB] text-[#B45309]"
              }`}>
                <Icon name={currentDoc.status === "Approved" ? "check-circle-2" : "clock"} className="w-3.5 h-3.5" />
                {currentDoc.status}
              </span>
            </div>

            {isProcessingFile && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2 animate-pulse">
                <div className="flex items-center justify-between text-xs text-blue-700 font-semibold">
                  <span>Uploading &amp; scanning: {dropzoneFile?.name}</span>
                  <span>{dropzoneFile?.progress}%</span>
                </div>
                <div className="w-full bg-blue-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#1A56DB] h-full transition-all duration-300" style={{ width: `${dropzoneFile?.progress}%` }} />
                </div>
                <span className="text-[10px] text-blue-600 block italic font-mono">{processingStage}</span>
              </div>
            )}

            {isScanning ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-10 bg-slate-100 rounded" />
                <div className="h-10 bg-slate-100 rounded" />
                <div className="h-10 bg-slate-100 rounded" />
              </div>
            ) : (
              <div className="space-y-5">
                {(["vendor", "amount", "tax"] as const).map((field) => {
                  const canvasId = field === "vendor" ? "v" : field === "amount" ? "a" : "t";
                  const label = field === "vendor" ? "Vendor Name" : field === "amount" ? "Gross Balance" : "Calculated Tax";
                  const conf = currentDoc.confidence[field];
                  return (
                    <div
                      key={field}
                      onMouseEnter={() => setActiveCanvasHover(canvasId)}
                      onMouseLeave={() => setActiveCanvasHover(null)}
                      className={`p-3 rounded-lg border transition-all duration-200 ${
                        activeCanvasHover === canvasId ? "bg-[#EFF6FF] border-[#1A56DB]" : "bg-white border-transparent"
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <label htmlFor={`${field}-input`} className="text-xs font-extrabold text-[#475569] uppercase tracking-wide">{label}</label>
                        <span className={`text-[11px] font-mono font-bold px-1.5 rounded-full ${
                          conf.score > 80 ? "bg-[#ECFDF5] text-[#10B981]" : conf.score > 60 ? "bg-[#FFFBEB] text-[#F59E0B]" : "bg-[#FEF2F2] text-[#EF4444]"
                        }`}>
                          {conf.score}% Confidence
                        </span>
                      </div>
                      <input
                        type="text"
                        id={`${field}-input`}
                        value={currentDoc[field]}
                        onChange={(e) => handleLocalInputChange(field, e.target.value)}
                        className={`w-full bg-white h-9 border border-[#E2E8F0] focus:border-[#1A56DB] rounded px-3 text-xs font-semibold text-[#0F172A] outline-none ${field !== "vendor" ? "font-mono" : ""}`}
                      />
                      <div className="w-full bg-slate-100 h-[3px] mt-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${conf.score > 80 ? "bg-[#10B981]" : conf.score > 60 ? "bg-[#F59E0B]" : "bg-[#EF4444]"}`}
                          style={{ width: `${conf.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 p-4 bg-[#0F172A] rounded-lg text-[10px] font-mono text-[#94A3B8] border border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-[#10B981] font-bold border-b border-slate-800 pb-1.5 mb-2">
              <Icon name="terminal" className="w-3.5 h-3.5" />
              <span>ENGINE PROCESS STREAM</span>
            </div>
            {terminalLogs.map((log, idx) => (
              <div key={idx} className="truncate">{log}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: BENTO ADAPTIVE VISION
// ==========================================
function BentoAdaptiveVision() {
  const [activeTab, setActiveTab] = useState("SEMANTIC_MAP");

  return (
    <div className="mt-8 bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <span className="text-[10px] font-extrabold text-[#94A3B8] tracking-widest uppercase">Live Pipeline Schema Preview</span>
        <span className="text-[10px] font-mono font-bold text-[#1A56DB] bg-[#EFF6FF] px-2 py-0.5 rounded">[V2 MODEL]</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {["OCR_RAW", "SEMANTIC_MAP", "JSON_OUTPUT"].map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`py-2 px-3 text-[10px] font-bold rounded-lg border text-center transition-all ${
              activeTab === t
                ? "bg-blue-50 text-blue-800 border-blue-300 shadow-xs font-extrabold"
                : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-100 min-h-[110px] font-mono text-[11px] leading-relaxed select-none">
        {activeTab === "OCR_RAW" && (
          <div className="text-slate-500 space-y-1">
            <span className="text-emerald-600 font-bold block">// Raw optical bounding blocks</span>
            <div>Token [x=12, y=55]: &quot;S-T-R-I-P-E&quot;</div>
            <div>Token [x=144, y=320]: &quot;L-T-D&quot;</div>
          </div>
        )}
        {activeTab === "SEMANTIC_MAP" && (
          <div className="text-slate-600 space-y-1">
            <span className="text-blue-600 font-bold block">// Semantic Neural Label Map</span>
            <div>Matched: <span className="text-blue-700 font-bold">merchant_name</span> =&gt; &quot;Stripe UK&quot; <span className="text-emerald-500 font-bold">(99%)</span></div>
            <div>Matched: <span className="text-blue-700 font-bold">gross_total</span> =&gt; &quot;£4,120.00&quot; <span className="text-emerald-500 font-bold">(99%)</span></div>
          </div>
        )}
        {activeTab === "JSON_OUTPUT" && (
          <div className="text-slate-400 font-medium">
            <span className="text-slate-500 block font-bold">// Direct structured schema output</span>
            <span className="text-purple-600">{"{"}</span>
            <div className="pl-4">&quot;merchant&quot;: <span className="text-emerald-600">&quot;Stripe UK&quot;</span>,</div>
            <div className="pl-4">&quot;amount&quot;: <span className="text-emerald-600">4120.00</span></div>
            <span className="text-purple-600">{"}"}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: BENTO HUMAN-IN-THE-LOOP
// ==========================================
function BentoHumanInTheLoop() {
  const [value, setValue] = useState("£4,120.00");
  const [isVerified, setIsVerified] = useState(true);

  return (
    <div className="mt-8 bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
        <span className="text-[10px] font-bold text-slate-400">HITL CORRECTION CONTEXT</span>
        <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
          isVerified ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
        }`}>
          {isVerified ? "100% VERIFIED" : "48% WEAK FLAG"}
        </span>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] uppercase font-extrabold text-[#475569] block">Total Amount Field</label>
        <input
          type="text"
          value={value}
          onChange={(e) => { setValue(e.target.value); setIsVerified(false); }}
          className="w-full bg-white h-9 border border-slate-200 focus:border-[#1A56DB] rounded-lg px-3 text-xs font-mono font-bold text-slate-800 outline-none"
        />
      </div>

      <button
        onClick={() => setIsVerified(true)}
        className={`w-full py-2.5 rounded-lg text-xs font-bold transition-all ${
          isVerified ? "bg-emerald-600 text-white shadow-sm" : "bg-[#1A56DB] text-white hover:bg-[#1648C2]"
        }`}
      >
        {isVerified ? "✓ Extraction Form Saved" : "Confirm Correct Value"}
      </button>

      <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-mono border-t pt-3">
        <div>Resolution: Manual</div>
        <div className="text-right">ID: HITL_PRO_921A</div>
      </div>
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: BENTO DEVELOPER API
// ==========================================
function BentoDeveloperAPI() {
  const [lang, setLang] = useState("curl");

  return (
    <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl p-4 text-left font-mono text-[10px] leading-relaxed text-slate-300">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
        <div className="flex gap-1.5">
          {["curl", "node"].map(l => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-2 py-0.5 rounded uppercase font-bold text-[9px] ${lang === l ? "bg-slate-800 text-white" : "text-slate-500"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <span className="text-[9px] text-slate-500 font-extrabold uppercase">POST REQUEST</span>
      </div>

      {lang === "curl" ? (
        <div className="text-slate-400 space-y-1 font-mono">
          <div><span className="text-indigo-400">curl</span> -X POST https://api.doculens.com/v1/extract \</div>
          <div>{"  "}-H <span className="text-emerald-400">&quot;Authorization: Bearer ds_live_...&quot;</span> \</div>
          <div>{"  "}-F <span className="text-emerald-400">file=@receipt_9921.png</span></div>
        </div>
      ) : (
        <div className="text-slate-400 space-y-1 font-mono">
          <div><span className="text-indigo-400">const</span> doculens = require(<span className="text-emerald-400">&apos;@doculens/sdk&apos;</span>);</div>
          <div><span className="text-indigo-400">const</span> data = <span className="text-indigo-400">await</span> doculens.extract(<span className="text-emerald-400">&apos;receipt_9921.png&apos;</span>);</div>
          <div>console.log(data.document.gross_total);</div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: BENTO SECURITY
// ==========================================
function BentoSecurity() {
  const [securitySSL, setSecuritySSL] = useState(true);
  const [securityPurge, setSecurityPurge] = useState(true);
  const [securitySOC2, setSecuritySOC2] = useState(false);

  return (
    <div className="mt-8 bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <span className="text-[10px] font-bold text-slate-400">SECURITY COMPLIANCE CONTROLS</span>
        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-bold">AES-256 ACTIVE</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "SSL Sandbox", desc: "Secure sandboxing active.", active: securitySSL, toggle: () => setSecuritySSL(!securitySSL) },
          { label: "Auto-Purge", desc: "Wipe sheets after 24h.", active: securityPurge, toggle: () => setSecurityPurge(!securityPurge) },
          { label: "SOC-2 Audit", desc: "Enable tracing logs.", active: securitySOC2, toggle: () => setSecuritySOC2(!securitySOC2) },
        ].map(({ label, desc, active, toggle }) => (
          <button
            key={label}
            onClick={toggle}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              active ? "border-[#1A56DB] bg-blue-950/20 text-white" : "border-slate-800 text-slate-500 bg-transparent"
            }`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`w-2 h-2 rounded-full ${active ? "bg-emerald-400" : "bg-slate-600"}`} />
              <span className="text-[9px] font-extrabold tracking-wide uppercase">{label}</span>
            </div>
            <p className="text-[9px] text-slate-500">{desc}</p>
          </button>
        ))}
      </div>

      <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-[10px] font-mono text-slate-400 space-y-1">
        <div className="text-slate-500 font-bold border-b border-slate-800 pb-1 flex justify-between">
          <span>COMPLIANCE ACTION JOURNAL</span>
          <span className="text-emerald-500 font-bold">LIVE_REPORTS</span>
        </div>
        <div className="truncate text-[9px]">&gt; {securitySSL ? "SSL_ESTABLISHED_CONNECTION: OK" : "SSL_WARNING: SANDBOX_MUTED"}</div>
        <div className="truncate text-[9px]">&gt; {securityPurge ? "SCHEDULER: PURGE_INTERVAL_SET_24H" : "SCHEDULER: SYSTEM_PURGING_DISABLE"}</div>
      </div>
    </div>
  );
}

// ==========================================
// SUB-COMPONENT: PIPELINE GRAPH
// ==========================================
function PipelineGraph({ activeStep }: { activeStep: number }) {
  const [triggerAnimation, setTriggerAnimation] = useState(false);

  useEffect(() => {
    setTriggerAnimation(true);
    const t = setTimeout(() => setTriggerAnimation(false), 1000);
    return () => clearTimeout(t);
  }, [activeStep]);

  return (
    <div className="bg-[#0F172A] text-white rounded-xl border border-slate-800 p-6 md:p-8 font-mono text-[11px] space-y-5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 pulse-node-effect" />
          <span className="text-slate-400 font-extrabold uppercase text-[10px]">PIPELINE FLOW GRAPH</span>
        </div>
        <span className="text-blue-400 text-[10px] uppercase font-bold">Active Section: Step 0{activeStep}</span>
      </div>

      <div className="relative min-h-[160px] flex items-center justify-center bg-slate-950/40 rounded-xl border border-slate-800/60 p-4 overflow-hidden">
        {activeStep === 1 && (
          <div className="flex flex-col sm:flex-row items-center gap-8 relative z-10 animate-fade-in">
            <div className={`w-28 h-36 bg-slate-900 border border-slate-800 rounded p-3 flex flex-col justify-between text-slate-500 transition-transform ${
              triggerAnimation ? "straighten-animation" : "rotate-[-6deg]"
            }`}>
              <div className="text-left font-bold text-[#EF4444] text-[9px]">SKEWED SCANNER INPUT</div>
              <div className="space-y-1.5 opacity-55">
                <div className="h-1.5 bg-slate-800 rounded w-full" />
                <div className="h-1.5 bg-slate-800 rounded w-4/5" />
                <div className="h-1.5 bg-slate-800 rounded w-2/3" />
              </div>
              <div className="text-right text-[8px] font-bold">Skew: 12deg</div>
            </div>
            <span className="text-slate-600 font-bold text-base">➔ [ Straightening Calibration Filter ] ➔</span>
            <div className="w-28 h-36 bg-slate-900 border border-emerald-500/30 rounded p-3 flex flex-col justify-between text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <div className="text-left font-bold text-[9px]">ALIGNED OUTPUT</div>
              <div className="space-y-1.5">
                <div className="h-1.5 bg-emerald-500/20 rounded w-full" />
                <div className="h-1.5 bg-emerald-500/20 rounded w-4/5" />
                <div className="h-1.5 bg-emerald-500/20 rounded w-2/3" />
              </div>
              <div className="text-right text-[8px] font-bold">Skew: 0deg</div>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="flex flex-col sm:flex-row items-center gap-12 relative z-10 w-full justify-around max-w-2xl px-6 animate-fade-in">
            <div className="border border-slate-800 bg-slate-900 p-3 rounded-lg text-center relative w-44">
              <span className="block font-bold mb-1 text-slate-400">INGESTION_CONTROLLER</span>
              <span className="text-[9px] text-slate-600 font-mono">Status: STANDBY</span>
            </div>
            <div className="flex flex-col items-center gap-1 relative">
              <span className={`text-xs font-bold transition-all ${triggerAnimation ? "text-[#1A56DB] animate-pulse" : "text-slate-700"}`}>
                ========= ➔
              </span>
              <span className="text-[8px] text-slate-500">Transmitting Token Stream</span>
            </div>
            <div className="border-2 border-[#1A56DB] bg-slate-900/80 p-4 rounded-lg text-center relative w-56 shadow-[0_0_20px_rgba(26,86,219,0.15)]">
              <span className="block font-bold mb-1 text-blue-400">NODE_SEMANTIC_PARSER_LVM</span>
              <span className="text-[9px] text-emerald-400 font-mono font-bold block mb-2">ACTIVE_PROCESSING</span>
              <div className="flex justify-center gap-1.5 mt-2 border-t border-slate-800 pt-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 pulse-node-effect" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 pulse-node-effect" style={{ animationDelay: "0.4s" }} />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 pulse-node-effect" style={{ animationDelay: "0.8s" }} />
              </div>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="flex flex-col items-center gap-4 relative z-10 w-full max-w-md animate-fade-in">
            <div className="w-full bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5 font-mono text-[10px] text-slate-400">
              <div className="flex justify-between items-center text-slate-500 font-bold border-b border-slate-800 pb-1">
                <span>DUMMY_EXPORT_SUMMARY.CSV</span>
                <span className="text-[#10B981] font-bold">READY</span>
              </div>
              <div className={`space-y-1 transition-all ${triggerAnimation ? "opacity-30" : "opacity-100"}`}>
                <div>&quot;Stripe Payments UK&quot;,&quot;£4,120.00&quot;,&quot;2026-05-18&quot;</div>
                <div>&quot;Blue Bottle Coffee&quot;,&quot;32.40&quot;,&quot;2026-05-19&quot;</div>
              </div>
            </div>
            <div className={`inline-flex items-center gap-2 bg-[#1A56DB] text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-all ${
              triggerAnimation ? "scale-105 shadow-blue-500/20" : ""
            }`}>
              <Icon name="download" className="w-4 h-4" />
              <span>Download Sheet File (CSV/Excel)</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-3.5 bg-slate-950 rounded-lg border border-slate-800/80 text-slate-300 flex items-center justify-between">
        <span>
          {activeStep === 1 && "➔ [INGESTION] Calibrating skewed angles. Source contrast aligned to clean standard..."}
          {activeStep === 2 && "➔ [NEURAL MAP] Mapped total '£4,120.00' currency fields successfully via LayoutLMv4 models..."}
          {activeStep === 3 && "➔ [OUTPUT] Compilation finished. Prepared standard data file containing verified merchant indices..."}
        </span>
        <span className="text-[10px] text-slate-600 font-mono font-bold select-none">SSL_OK</span>
      </div>
    </div>
  );
}
