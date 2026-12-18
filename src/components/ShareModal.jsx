import React, { useMemo, useState } from 'react';
import {
  X,
  MessageCircle,
  Link2,
  Download,
  Share2,
  Printer,
  Check,
  FileJson,
  Smartphone,
} from 'lucide-react';
import {
  buildShareableInvoiceUrl,
  buildWhatsAppShareUrl,
  downloadDirectPDF,
  exportPrintablePDF,
  shareInvoiceViaPhoneApps,
  exportInvoiceJSON,
} from '../utils/shareAndExport';
import { calculateInvoiceTotals, formatMoney } from '../utils/invoiceMath';

export default function ShareModal({
  isOpen,
  onClose,
  invoice,
  design,
  unlockedTier,
  watermarkText,
  onOpenInstallShortcut,
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const shareUrl = useMemo(
    () => (isOpen ? buildShareableInvoiceUrl(invoice, design, unlockedTier) : ''),
    [isOpen, invoice, design, unlockedTier]
  );

  if (!isOpen) return null;

  const totals = calculateInvoiceTotals(invoice);
  const totalFormatted = formatMoney(totals.grandTotal, invoice.currency || 'INR');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setStatusMsg('Shareable invoice link copied! Anyone opening it can view & download PDF.');
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setStatusMsg('Could not copy automatically. Please copy from the link box.');
    }
  };

  const handleWhatsApp = () => {
    const waUrl = buildWhatsAppShareUrl(invoice, shareUrl);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePhoneAppsShare = async () => {
    const res = await shareInvoiceViaPhoneApps({
      invoice,
      design,
      unlockedTier,
      watermarkText,
      shareUrl,
      attachPdf: true,
    });
    if (res.method === 'native-file') {
      setStatusMsg('Shared invoice PDF directly via your phone apps!');
    } else if (res.method === 'native-link') {
      setStatusMsg('Shared invoice link via your phone share sheet!');
    } else if (res.method === 'clipboard') {
      setStatusMsg('Share sheet unavailable on this browser — invoice link copied instead!');
    }
  };

  const handleDownloadPdf = () => {
    const fname = downloadDirectPDF(invoice, design, unlockedTier, watermarkText);
    setStatusMsg(`Downloaded ${fname} to your device!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1e1d]/45 backdrop-blur-md flex items-end sm:items-center justify-center p-2 sm:p-5">
      <div className="clay-canvas rounded-[34px] max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-white/70 animate-clay-emerge max-h-[92vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="clay-inset px-3 py-1 rounded-full text-[10px] font-extrabold text-[#ff572f]">
              Send & Export
            </span>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1a1e1d] mt-1">
              Share Invoice #{invoice.invoiceNumber || '001'}
            </h2>
            <p className="text-xs text-[#69736f]">
              Final Total: <strong className="text-[#1a1e1d] tabular-nums">{totalFormatted}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {statusMsg && (
          <div className="clay-inset rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#1a1e1d] flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Primary Mobile Share Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleWhatsApp}
            className="clay-coral-btn rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold">Share via WhatsApp</p>
              <p className="text-[10px] text-white/85">Bill summary + live link</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePhoneAppsShare}
            className="clay-dark-well text-white rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer hover:brightness-110 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-white/10 text-[#ff8559] flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold">Phone Apps (PDF)</p>
              <p className="text-[10px] text-white/75">WhatsApp, Mail, Telegram, Drive</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="clay-btn rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl clay-inset text-[#ff572f] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1a1e1d]">Download as PDF</p>
              <p className="text-[10px] text-[#69736f]">Instant .pdf file for mobile</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              exportPrintablePDF(design.pageSize);
            }}
            className="clay-btn rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl clay-inset text-[#1a1e1d] flex items-center justify-center shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1a1e1d]">Print / Vector PDF</p>
              <p className="text-[10px] text-[#69736f]">Full styled {design.pageSize} sheet</p>
            </div>
          </button>
        </div>

        {/* Shareable Link Box */}
        <div className="clay-card-sm rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#1a1e1d] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#ff572f]" /> Share via Link
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="clay-coral-btn px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
            >
              {copiedLink ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
              {copiedLink ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
          <input
            type="text"
            readOnly
            value={shareUrl}
            onClick={(e) => e.target.select()}
            className="clay-input w-full px-3 py-2 rounded-xl text-[11px] font-mono text-[#4e5854]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => exportInvoiceJSON(invoice)}
            className="clay-btn px-3.5 py-2 rounded-full text-[11px] font-bold text-[#4e5854] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-[#ff572f]" /> Backup JSON
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstallShortcut();
            }}
            className="clay-btn px-3.5 py-2 rounded-full text-[11px] font-bold text-[#1a1e1d] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#ff572f]" /> Save as Phone App
          </button>
        </div>
      </div>
    </div>
  );
}
