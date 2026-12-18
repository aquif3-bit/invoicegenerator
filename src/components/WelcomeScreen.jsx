import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Sparkles,
  Crown,
  Play,
  Plus,
  Smartphone,
  Clock,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Share2,
  Calculator,
  Percent,
  FileText,
  Zap,
  MessageCircle,
  Mail,
  ExternalLink,
} from 'lucide-react';
import { FREE_SAMPLES } from '../data/sampleInvoices';
import { useAnimatedNumber } from '../utils/useAnimatedNumber';
import { formatMoney } from '../utils/invoiceMath';

export default function WelcomeScreen({
  onStartBlank,
  onLoadSample,
  onContinueSaved,
  hasSavedInvoice,
  savedInvoiceLabel,
  onOpenPricing,
  onOpenTemplates,
  onOpenInstallShortcut,
  unlockedTier,
  templateCount = 28,
  currentTotal = 0,
  currentCurrency = 'INR',
  taxEnabled = true,
  onToggleTaxMode,
  siteConfig = {},
}) {
  const [now, setNow] = useState(() => new Date());
  const animatedTotal = useAnimatedNumber(currentTotal, 450);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const dayStr = String(now.getDate()).padStart(2, '0');
  const monthStr = String(now.getMonth() + 1).padStart(2, '0');
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const appName = siteConfig.appName || 'BillMint';
  const tagline = siteConfig.tagline || 'Instant GST Invoice & Bill Generator • Phone-Ready';
  const heroBadge = siteConfig.heroBadge || 'Mobile-First GST & Non-GST Invoice Builder • Freshly Minted';
  const supportWhatsapp = siteConfig.supportWhatsapp || '+919742282067';
  const supportEmail = siteConfig.supportEmail || 'aquif3@gmail.com';
  const waDigits = supportWhatsapp.replace(/[^\d]/g, '');
  const waSupportUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hi ${appName} Support, I have a question about creating invoices / upgrading to Pro.`
  )}`;

  const dialRadius = 46;
  const dialCircumference = 2 * Math.PI * dialRadius;
  const dialProgress = taxEnabled ? 0.84 : 0.56;
  const dialOffset = dialCircumference - dialProgress * dialCircumference;

  const ringRadius = 21;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - 0.82 * ringCirc;

  return (
    <div className="min-h-screen clay-canvas text-[#1a1e1d] flex flex-col justify-between py-5 px-4 sm:px-6 lg:px-10">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-2 mb-5 animate-clay-emerge">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl clay-coral-btn flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <span className="block font-display font-extrabold text-base sm:text-lg tracking-tight text-[#1a1e1d] truncate">
              {appName.slice(0, 4)}
              <span className="text-[#ff572f]">{appName.slice(4)}</span>
            </span>
            <p className="hidden sm:block text-[11px] font-semibold text-[#69736f] -mt-0.5 truncate">
              {tagline}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenInstallShortcut}
            title="Save BillMint as Phone Web App"
            className="clay-btn w-8 h-8 sm:w-auto sm:px-3 sm:py-2 rounded-full text-xs font-bold text-[#1a1e1d] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#ff572f]" />
            <span className="hidden md:inline">Save Phone App</span>
          </button>
          <button
            type="button"
            onClick={() => onLoadSample(FREE_SAMPLES[0])}
            className="clay-btn px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold text-[#1a1e1d] inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-[#ff572f]" />
            <span className="hidden sm:inline">Free Sample</span>
            <span className="sm:hidden">Sample</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPricing()}
            className="clay-btn px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold text-[#1a1e1d] inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Crown className="w-3.5 h-3.5 text-[#ff572f]" />
            <span>{unlockedTier === 'free' ? 'Upgrade' : unlockedTier.toUpperCase()}</span>
          </button>
        </div>
      </header>

      {/* Mobile Hero Intro */}
      <div className="max-w-6xl w-full mx-auto mb-5 lg:hidden text-center space-y-2 clay-stagger-1">
        <span className="clay-inset inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold text-[#ff572f]">
          <Sparkles className="w-3 h-3" /> Instant Phone Invoice Maker
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1a1e1d] leading-tight">
          Mint Clean <span className="text-[#ff572f]">GST & Cash Bills</span> in Seconds
        </h1>
        <p className="text-xs text-[#5e6864] max-w-md mx-auto">
          Auto-calculates items, CGST, SGST & IGST (opt-in or opt-out). Share via WhatsApp, Link or PDF right from your phone.
        </p>
      </div>

      {/* Main Responsive Bento Stage */}
      <main className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        {/* ================= LEFT / MOBILE CORE: CLAY BENTO WIDGET STACK ================= */}
        <section className="lg:col-span-5 w-full max-w-[420px] mx-auto space-y-5">
          {/* 1. TOP HERO BENTO CARD */}
          <div className="clay-card rounded-[34px] p-5 space-y-4 clay-stagger-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-bold tracking-tight leading-none text-[#1a1e1d] tabular-nums">
                  {dayStr}/{monthStr}
                </p>
                <p className="font-display text-2xl font-semibold tracking-tight leading-tight text-[#1a1e1d] tabular-nums mt-0.5">
                  {timeStr}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPricing()}
                  title="Current Plan"
                  className="clay-inset px-2.5 h-8 rounded-full text-[10px] font-extrabold uppercase text-[#4e5854] flex items-center justify-center cursor-pointer"
                >
                  {unlockedTier === 'free' ? 'FREE' : unlockedTier}
                </button>
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  title={`${templateCount} Invoice Templates`}
                  className="clay-btn w-8 h-8 rounded-full text-[11px] font-bold text-[#1a1e1d] flex items-center justify-center cursor-pointer"
                >
                  {templateCount}
                </button>
              </div>
            </div>

            {/* Recessed Status Well */}
            <div className="clay-inset rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-medium text-[#69736f] leading-none">
                  {hasSavedInvoice ? 'Saved draft ready' : 'Billing engine'}
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-display text-lg font-extrabold text-[#1a1e1d] tracking-tight">
                    B.01
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#69736f] truncate">
                    {hasSavedInvoice ? savedInvoiceLabel || 'ACTIVE BILL' : 'GST + AUTO CALC'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onStartBlank}
                  title="Create New Blank Invoice"
                  className="clay-btn w-9 h-9 rounded-xl flex items-center justify-center text-[#1a1e1d] cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={hasSavedInvoice ? onContinueSaved : () => onLoadSample(FREE_SAMPLES[0])}
                  title={hasSavedInvoice ? 'Continue Active Bill' : 'Preview Live Sample'}
                  className="clay-btn w-9 h-9 rounded-xl flex items-center justify-center text-[#ff572f] cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>

            {/* Split Bottom: Circular Billing Dial + Dark Organic Blob Card */}
            <div className="grid grid-cols-2 gap-3.5 pt-1 items-center">
              <button
                type="button"
                onClick={hasSavedInvoice ? onContinueSaved : () => onLoadSample(FREE_SAMPLES[0])}
                className="clay-card-sm rounded-[26px] p-3 flex flex-col items-center justify-center aspect-square relative cursor-pointer group"
              >
                <div className="relative w-full h-full flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                    <circle
                      cx="56"
                      cy="56"
                      r={dialRadius}
                      fill="none"
                      stroke="#cbd3cf"
                      strokeWidth="1.5"
                      strokeDasharray="2 5"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={dialRadius}
                      fill="none"
                      stroke="url(#billCoralGrad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={dialCircumference}
                      strokeDashoffset={dialOffset}
                      className="transition-all duration-700"
                    />
                    <defs>
                      <linearGradient id="billCoralGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ff8b60" />
                        <stop offset="100%" stopColor="#ff4d26" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
                    <Calculator className="w-3.5 h-3.5 text-[#ff572f] mb-1 group-hover:scale-110 transition-transform" />
                    <span className="font-display text-sm sm:text-base font-extrabold text-[#1a1e1d] tabular-nums leading-tight truncate max-w-full">
                      {formatMoney(animatedTotal, currentCurrency).replace('.00', '')}
                    </span>
                    <span className="text-[8px] font-bold uppercase tracking-wider text-[#69736f] mt-0.5">
                      {taxEnabled ? 'gst auto-calc' : 'no-tax total'}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  className="clay-dark-well rounded-[22px] p-3 aspect-[1.25/1] relative overflow-hidden flex items-center justify-center cursor-pointer group"
                >
                  <span className="absolute top-2.5 right-2.5 w-3 h-3 rounded-full bg-gradient-to-br from-[#ff8559] to-[#ff4d26] shadow-md shadow-orange-500/40" />
                  <svg
                    viewBox="0 0 120 100"
                    className="w-24 h-20 animate-blob-float drop-shadow-[0_8px_16px_rgba(255,90,45,0.45)]"
                  >
                    <defs>
                      <radialGradient id="billBlobGrad" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#ffb396" />
                        <stop offset="50%" stopColor="#ff6b42" />
                        <stop offset="100%" stopColor="#e83f1a" />
                      </radialGradient>
                    </defs>
                    <path
                      fill="url(#billBlobGrad)"
                      d="M36.5,18.4C50.2,10.2,69.8,10.9,82.9,20.3C96,29.7,102.6,47.8,97.1,63.1C91.6,78.4,74,90.9,55.5,91.5C37,92.1,17.6,80.8,12.1,64.8C6.6,48.8,22.8,26.6,36.5,18.4Z"
                    />
                  </svg>
                </button>

                <div className="px-0.5">
                  <p className="text-[10px] font-bold text-[#1a1e1d] truncate">
                    {appName} · {templateCount} Designs
                  </p>
                </div>

                <div className="clay-btn rounded-full py-1.5 px-3 flex items-center justify-around text-[11px] font-bold text-[#1a1e1d]">
                  <button
                    type="button"
                    onClick={onOpenTemplates}
                    className="hover:text-[#ff572f] cursor-pointer"
                  >
                    Themes
                  </button>
                  <span className="text-[#b8c1bd]">|</span>
                  <button
                    type="button"
                    onClick={hasSavedInvoice ? onContinueSaved : () => onLoadSample(FREE_SAMPLES[0])}
                    className="hover:text-[#ff572f] cursor-pointer"
                  >
                    Preview
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. MIDDLE CORAL-ORANGE CTA BAR + CIRCULAR '+' BUTTON */}
          <div className="flex items-center gap-3.5 clay-stagger-2">
            <button
              type="button"
              onClick={onStartBlank}
              className="flex-1 clay-coral-btn rounded-full py-4 px-5 flex items-center justify-center gap-2.5 text-sm font-bold tracking-tight cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-white shadow-sm animate-pulse" />
              <span>create new invoice · 30 sec</span>
            </button>
            <button
              type="button"
              onClick={() => onLoadSample(FREE_SAMPLES[0])}
              title="Load Free GST Sample"
              className="clay-btn w-14 h-14 rounded-full flex items-center justify-center text-[#1a1e1d] shrink-0 cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.2]" />
            </button>
          </div>

          {/* 3. BOTTOM 3-COLUMN TACTILE BENTO WIDGETS */}
          <div className="grid grid-cols-3 gap-3.5 items-stretch clay-stagger-3">
            {/* Widget 1: Tax Bar */}
            <button
              type="button"
              onClick={() => onLoadSample(FREE_SAMPLES[0])}
              className="clay-card rounded-[30px] p-3.5 flex flex-col items-center justify-between min-h-[196px] cursor-pointer group"
            >
              <div className="text-center">
                <p className="font-display text-lg font-extrabold text-[#1a1e1d] tabular-nums leading-none">
                  {taxEnabled ? '18%' : '0%'}
                </p>
                <p className="text-[10px] font-medium text-[#69736f] mt-0.5">
                  cgst · sgst
                </p>
              </div>
              <div className="clay-inset-deep w-10 h-28 rounded-full p-1.5 flex items-end justify-center mt-2">
                <div
                  className="w-full rounded-full bg-gradient-to-t from-[#ff4f28] via-[#ff734a] to-[#ff9873] shadow-[0_0_14px_rgba(255,86,44,0.45)] transition-all duration-500"
                  style={{ height: taxEnabled ? '78%' : '22%' }}
                />
              </div>
            </button>

            {/* Widget 2: Glowing Orb - WhatsApp & Link Share */}
            <button
              type="button"
              onClick={hasSavedInvoice ? onContinueSaved : () => onLoadSample(FREE_SAMPLES[1])}
              className="clay-card rounded-[30px] p-3.5 flex flex-col items-center justify-between min-h-[196px] cursor-pointer group"
            >
              <div className="text-center">
                <p className="font-display text-xs font-bold text-[#1a1e1d]">
                  Share
                </p>
                <p className="text-[9px] font-medium text-[#69736f]">
                  wa · link · pdf
                </p>
              </div>

              <div className="clay-inset w-16 h-16 rounded-full flex items-center justify-center my-1">
                <div
                  className="w-9 h-9 rounded-full animate-orb-pulse flex items-center justify-center text-white"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 35%, #ffac8e 0%, #ff5a32 60%, #e03c14 100%)',
                  }}
                >
                  <Share2 className="w-4 h-4" />
                </div>
              </div>

              <div className="text-center">
                <p className="font-display text-xs font-bold text-[#1a1e1d] group-hover:text-[#ff572f] transition-colors">
                  1-tap send
                </p>
                <p className="text-[9px] font-medium text-[#69736f]">
                  phone apps
                </p>
              </div>
            </button>

            {/* Widget 3: GST Opt-In/Out Pill Switch + Template Ring */}
            <div className="flex flex-col gap-3.5 justify-between">
              <button
                type="button"
                onClick={onToggleTaxMode}
                className="clay-card rounded-[24px] p-3 flex flex-col justify-between flex-1 text-left cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold text-[#1a1e1d] leading-tight">
                    GST Tax
                  </p>
                  <p className="text-[9px] font-medium text-[#69736f]">
                    {taxEnabled ? 'opt-in active' : 'opted out'}
                  </p>
                </div>
                <div className="clay-inset-deep w-full h-8 rounded-full p-1 flex items-center mt-2">
                  <div
                    className={`w-8 h-6 rounded-full transition-all duration-300 ${
                      taxEnabled
                        ? 'translate-x-[calc(100%-2px)] clay-coral-btn'
                        : 'translate-x-0 clay-btn'
                    }`}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenTemplates}
                className="clay-card rounded-[24px] p-3 flex flex-col items-center justify-center flex-1 cursor-pointer group"
              >
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 52 52">
                    <circle
                      cx="26"
                      cy="26"
                      r={ringRadius}
                      fill="none"
                      stroke="#d0d7d4"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="26"
                      cy="26"
                      r={ringRadius}
                      fill="none"
                      stroke="#ff5e36"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute font-display text-xs font-extrabold text-[#1a1e1d] tabular-nums">
                    {templateCount}
                  </span>
                </div>
                <p className="text-[9px] font-semibold text-[#69736f] mt-1 group-hover:text-[#ff572f]">
                  templates
                </p>
              </button>
            </div>
          </div>
        </section>

        {/* ================= RIGHT DESKTOP / EXPANDED HUB ================= */}
        <section className="lg:col-span-7 space-y-5 clay-stagger-2">
          {hasSavedInvoice && (
            <div className="clay-card rounded-[26px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl clay-inset flex items-center justify-center text-[#ff572f] shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#ff572f]">
                    Auto-Saved Draft Ready
                  </p>
                  <p className="text-sm font-bold text-[#1a1e1d]">
                    {savedInvoiceLabel || 'Current Invoice'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onContinueSaved}
                className="clay-coral-btn px-5 py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                Continue Editing <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-2.5 text-center lg:text-left hidden lg:block">
            <span className="clay-inset inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold text-[#ff572f]">
              <Sparkles className="w-3.5 h-3.5" /> {heroBadge}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-[#1a1e1d] leading-[1.1]">
              Create & share <span className="text-[#ff572f]">GST invoices</span> from your phone.
            </h1>
            <p className="text-sm sm:text-base text-[#5e6864] max-w-xl mx-auto lg:mx-0">
              Auto-calculate line items, discounts, CGST, SGST, or IGST (opt-in or opt-out). Send bills on WhatsApp, share a live link, or download crisp PDFs in seconds.
            </p>
          </div>

          {/* 3 Tactile Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={onStartBlank}
              className="clay-card rounded-[28px] p-5 text-left flex flex-col justify-between hover:-translate-y-1 transition-transform cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-11 h-11 rounded-2xl clay-coral-btn flex items-center justify-center">
                    <Zap className="w-5 h-5" />
                  </div>
                  <span className="clay-inset px-2.5 py-1 rounded-full text-[10px] font-bold text-[#ff572f]">
                    Instant
                  </span>
                </div>
                <h2 className="font-display text-base font-extrabold text-[#1a1e1d]">
                  Blank Invoice
                </h2>
                <p className="text-xs text-[#69736f] mt-1.5 leading-relaxed">
                  Add your business info, toggle GST/CGST/SGST on or off, and auto-calculate totals.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/60 flex items-center justify-between text-xs font-bold text-[#ff572f]">
                <span>Start Billing</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenTemplates}
              className="clay-card rounded-[28px] p-5 text-left flex flex-col justify-between hover:-translate-y-1 transition-transform cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-11 h-11 rounded-2xl clay-btn flex items-center justify-center text-[#1a1e1d]">
                    <Percent className="w-5 h-5 text-[#ff572f]" />
                  </div>
                  <span className="clay-inset px-2.5 py-1 rounded-full text-[10px] font-bold text-[#4e5854]">
                    {templateCount} Styles
                  </span>
                </div>
                <h2 className="font-display text-base font-extrabold text-[#1a1e1d]">
                  Explore Designs
                </h2>
                <p className="text-xs text-[#69736f] mt-1.5 leading-relaxed">
                  Free classic bills + Pro brand logo templates, Dark Luxe & UPI QR layouts.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/60 flex items-center justify-between text-xs font-bold text-[#1a1e1d]">
                <span>Browse Themes</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenPricing('pro')}
              className="clay-card rounded-[28px] p-5 text-left flex flex-col justify-between hover:-translate-y-1 transition-transform cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-11 h-11 rounded-2xl clay-dark-well flex items-center justify-center text-white">
                    <Crown className="w-5 h-5 text-[#ff734a]" />
                  </div>
                  <span className="clay-inset px-2.5 py-1 rounded-full text-[10px] font-bold text-[#ff572f]">
                    Pro Logo
                  </span>
                </div>
                <h2 className="font-display text-base font-extrabold text-[#1a1e1d]">
                  Go Pro & White-Label
                </h2>
                <p className="text-xs text-[#69736f] mt-1.5 leading-relaxed">
                  Upload your business logo, remove watermark & embed live UPI payment QR codes.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/60 flex items-center justify-between text-xs font-bold text-[#1a1e1d]">
                <span>View Plans</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>

          {/* Creative Free Samples Strip */}
          <div className="clay-card rounded-[28px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff572f]">
                  Try Free Samples
                </span>
                <h3 className="font-display text-sm font-extrabold text-[#1a1e1d]">
                  1-Tap Sample Bills (GST, Cash Memo, Freelancer & B2B)
                </h3>
              </div>
              <span className="clay-inset px-2.5 py-1 rounded-full text-[10px] font-bold text-[#4e5854]">
                4 Presets
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FREE_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onLoadSample(sample)}
                  className="clay-btn rounded-2xl p-3 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-extrabold text-[#1a1e1d] truncate">{sample.label}</p>
                      <span className="clay-inset px-2 py-0.5 rounded-full text-[9px] font-bold text-[#ff572f] shrink-0">
                        {sample.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#69736f] truncate mt-0.5">{sample.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#ff572f] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Trust Pills + Save Web App CTA */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
            {[
              'Auto GST / CGST / SGST',
              'WhatsApp + Link + PDF Share',
              '100% Phone-Browser Friendly',
            ].map((pill) => (
              <span
                key={pill}
                className="clay-inset px-3.5 py-1.5 rounded-full text-[11px] font-semibold text-[#4e5854] inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#ff572f]" />
                {pill}
              </span>
            ))}
            <button
              type="button"
              onClick={onOpenInstallShortcut}
              className="clay-coral-btn px-4 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Save as Phone Web App
            </button>
          </div>

          {/* Contact Us via WhatsApp Chat & Email */}
          <div className="clay-card rounded-[26px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff572f]">
                Contact Support
              </p>
              <p className="text-xs font-bold text-[#1a1e1d] mt-0.5">
                Need help or custom invoice setup? Reach us directly on WhatsApp or Email.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={waSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="clay-coral-btn px-3.5 py-2 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Chat ({supportWhatsapp})
              </a>
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(`${appName} Support Inquiry`)}`}
                className="clay-btn px-3.5 py-2 rounded-full text-[11px] font-bold text-[#1a1e1d] inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-[#ff572f]" />
                {supportEmail}
              </a>
            </div>
          </div>

          {/* Sibling Project by Same Developer: ResuMint */}
          <a
            href="https://resumint-three.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="clay-inset rounded-[24px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:brightness-[1.02] transition group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="clay-coral-btn px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0">
                Same Developer
              </span>
              <p className="text-xs font-bold text-[#1a1e1d] truncate">
                Also try <span className="text-[#ff572f]">ResuMint</span> — Free ATS-Friendly Resume Builder
              </p>
            </div>
            <span className="text-[11px] font-extrabold text-[#ff572f] inline-flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
              Open resumint-three.vercel.app <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>
        </section>
      </main>
    </div>
  );
}
