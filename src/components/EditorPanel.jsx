import React, { useRef, useState } from 'react';
import {
  Building2,
  Upload,
  Lock,
  Crown,
  Trash2,
  Plus,
  Copy,
  User,
  Receipt,
  Percent,
  Wallet,
  FileText,
  Sparkles,
  Check,
  BookmarkCheck,
  RefreshCw,
  Image as ImageIcon,
  MessageCircle,
  Mail,
  ExternalLink,
} from 'lucide-react';
import { CURRENCIES, calculateInvoiceTotals, formatMoney } from '../utils/invoiceMath';
import { FREE_SAMPLES } from '../data/sampleInvoices';
import { TIER_LEVEL } from '../data/templates';

function resizeImageFile(file, maxDim = 400) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png', 0.92));
      };
      img.onerror = reject;
      img.src = String(reader.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function EditorPanel({
  invoice,
  onChange,
  unlockedTier,
  onOpenPricing,
  onLoadSample,
  onSaveBusinessDefault,
  savedClients = [],
  onSaveClient,
  onDeleteClient,
  savedInvoices = [],
  onSaveToLedger,
  onLoadFromLedger,
  onDeleteFromLedger,
  siteConfig = {},
}) {
  const logoInputRef = useRef(null);
  const sigInputRef = useRef(null);
  const [bizSavedToast, setBizSavedToast] = useState(false);
  const [ledgerSavedToast, setLedgerSavedToast] = useState(false);
  const [showLedger, setShowLedger] = useState(false);

  const userLevel = TIER_LEVEL[unlockedTier] ?? 0;
  const canUploadLogo = userLevel >= 1; // Pro+
  const canUseBusinessFeatures = userLevel >= 2; // Business+

  const totals = calculateInvoiceTotals(invoice);
  const currency = invoice.currency || 'INR';

  const updateBusiness = (field, value) => {
    onChange({
      ...invoice,
      business: { ...(invoice.business || {}), [field]: value },
    });
  };

  const updateClient = (field, value) => {
    onChange({
      ...invoice,
      client: { ...(invoice.client || {}), [field]: value },
    });
  };

  const updateTax = (patch) => {
    onChange({
      ...invoice,
      tax: { ...(invoice.tax || {}), ...patch },
    });
  };

  const updatePaymentDetails = (patch) => {
    onChange({
      ...invoice,
      paymentDetails: { ...(invoice.paymentDetails || {}), ...patch },
    });
  };

  const handleLogoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!canUploadLogo) {
      onOpenPricing('pro');
      return;
    }
    try {
      const dataUrl = await resizeImageFile(file, 360);
      updateBusiness('logo', dataUrl);
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleSignatureFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!canUseBusinessFeatures) {
      onOpenPricing('business');
      return;
    }
    try {
      const dataUrl = await resizeImageFile(file, 360);
      onChange({ ...invoice, signatureImage: dataUrl });
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const updateItem = (idx, patch) => {
    const next = (invoice.items || []).map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChange({ ...invoice, items: next });
  };

  const addItem = () => {
    onChange({
      ...invoice,
      items: [
        ...(invoice.items || []),
        {
          id: `item-${Date.now()}`,
          name: '',
          description: '',
          hsn: '',
          qty: 1,
          unit: 'pcs',
          rate: 0,
          discountPct: 0,
        },
      ],
    });
  };

  const duplicateItem = (idx) => {
    const src = invoice.items?.[idx];
    if (!src) return;
    const copy = { ...src, id: `item-${Date.now()}` };
    const next = [...invoice.items];
    next.splice(idx + 1, 0, copy);
    onChange({ ...invoice, items: next });
  };

  const removeItem = (idx) => {
    if ((invoice.items || []).length <= 1) return;
    onChange({
      ...invoice,
      items: invoice.items.filter((_, i) => i !== idx),
    });
  };

  const bumpInvoiceNumber = () => {
    const cur = invoice.invoiceNumber || 'INV-2026-001';
    const match = cur.match(/^(.*?)(\d+)$/);
    if (match) {
      const prefix = match[1];
      const numStr = match[2];
      const nextNum = String(Number(numStr) + 1).padStart(numStr.length, '0');
      onChange({ ...invoice, invoiceNumber: `${prefix}${nextNum}` });
    } else {
      onChange({ ...invoice, invoiceNumber: `${cur}-1` });
    }
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* QUICK SAMPLES & LEDGER BAR */}
      <div className="clay-card rounded-[28px] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1a1e1d]">
            <Sparkles className="w-3.5 h-3.5 text-[#ff572f]" />
            <span>Quick Samples & Ledger</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onSaveToLedger();
                setLedgerSavedToast(true);
                setTimeout(() => setLedgerSavedToast(false), 1800);
              }}
              className="clay-btn px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {ledgerSavedToast ? <Check className="w-3 h-3 text-emerald-600" /> : <BookmarkCheck className="w-3 h-3 text-[#ff572f]" />}
              {ledgerSavedToast ? 'Saved!' : 'Save Bill'}
            </button>
            <button
              type="button"
              onClick={() => setShowLedger((s) => !s)}
              className="clay-inset px-3 py-1 rounded-full text-[11px] font-bold text-[#4e5854] cursor-pointer"
            >
              History ({savedInvoices.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FREE_SAMPLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onLoadSample(s)}
              className="clay-inset hover:bg-white/70 px-2.5 py-1 rounded-full text-[11px] font-bold text-[#1a1e1d] cursor-pointer transition"
            >
              {s.label}
            </button>
          ))}
        </div>

        {showLedger && (
          <div className="pt-2 border-t border-white/60 space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar">
            {savedInvoices.length === 0 ? (
              <p className="text-[11px] text-[#69736f] py-1">No saved bills in ledger yet. Tap &ldquo;Save Bill&rdquo; anytime.</p>
            ) : (
              savedInvoices.map((rec) => (
                <div key={rec.id} className="clay-inset rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadFromLedger(rec)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="text-xs font-extrabold text-[#1a1e1d] truncate">
                      #{rec.invoiceNumber} • {rec.client?.name || rec.client?.company || 'Client'}
                    </p>
                    <p className="text-[10px] text-[#69736f]">
                      {rec.issueDate} • {formatMoney(rec.grandTotal || 0, rec.currency || 'INR')}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFromLedger(rec.id)}
                    className="text-[#69736f] hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 1. YOUR BUSINESS INFO + PAID LOGO UPLOAD (ON TOP) */}
      <div className="clay-card rounded-[28px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#ff572f]" /> Business Profile & Logo
          </h2>
          <button
            type="button"
            onClick={() => {
              onSaveBusinessDefault();
              setBizSavedToast(true);
              setTimeout(() => setBizSavedToast(false), 1800);
            }}
            className="clay-btn px-2.5 py-1 rounded-full text-[10px] font-bold text-[#1a1e1d] inline-flex items-center gap-1 cursor-pointer"
          >
            {bizSavedToast ? <Check className="w-3 h-3 text-emerald-600" /> : <BookmarkCheck className="w-3 h-3 text-[#ff572f]" />}
            {bizSavedToast ? 'Saved Default' : 'Save Default'}
          </button>
        </div>

        {/* PAID-ONLY BUSINESS LOGO UPLOAD */}
        <input
          ref={logoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={handleLogoFile}
          className="hidden"
        />

        {canUploadLogo ? (
          <div className="clay-inset rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {invoice.business?.logo ? (
                <img
                  src={invoice.business.logo}
                  alt="Business Logo"
                  className="w-12 h-12 rounded-xl object-contain bg-white p-1 border border-white/80 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white/70 flex items-center justify-center text-[#ff572f] shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1a1e1d]">Business Logo</p>
                <p className="text-[11px] text-[#69736f] truncate">
                  {invoice.business?.logo ? 'Custom logo active on your invoice' : 'Upload PNG, JPG or SVG logo'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="clay-coral-btn px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3 h-3" /> {invoice.business?.logo ? 'Change' : 'Upload'}
              </button>
              {invoice.business?.logo && (
                <button
                  type="button"
                  onClick={() => updateBusiness('logo', '')}
                  className="clay-btn w-8 h-8 rounded-full flex items-center justify-center text-rose-600 cursor-pointer"
                  title="Remove Logo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenPricing('pro')}
            className="w-full clay-dark-well rounded-2xl p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-[#ff8559] shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  Upload Business Logo
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-[#ff572f] text-white">
                    PAID ONLY
                  </span>
                </p>
                <p className="text-[11px] text-white/70 truncate mt-0.5">
                  Unlock Mint Pro to add your custom brand logo & remove watermark
                </p>
              </div>
            </div>
            <span className="clay-coral-btn px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
              <Crown className="w-3 h-3" /> Unlock
            </span>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Business / Shop Name *
            </label>
            <input
              type="text"
              value={invoice.business?.name || ''}
              onChange={(e) => updateBusiness('name', e.target.value)}
              placeholder="e.g., NovaCraft Digital Studio"
              className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Business Description / Tagline
            </label>
            <input
              type="text"
              value={invoice.business?.description || ''}
              onChange={(e) => updateBusiness('description', e.target.value)}
              placeholder="e.g., Brand Design, Electronics & Repairs"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={invoice.business?.phone || ''}
              onChange={(e) => updateBusiness('phone', e.target.value)}
              placeholder="+91 98765 43210"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={invoice.business?.email || ''}
              onChange={(e) => updateBusiness('email', e.target.value)}
              placeholder="billing@yourbusiness.in"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Business Address
            </label>
            <input
              type="text"
              value={invoice.business?.address || ''}
              onChange={(e) => updateBusiness('address', e.target.value)}
              placeholder="Shop/Office No., Street, City, State & PIN"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              GSTIN / Tax ID (Optional)
            </label>
            <input
              type="text"
              value={invoice.business?.gstin || ''}
              onChange={(e) => updateBusiness('gstin', e.target.value.toUpperCase())}
              placeholder="29AABCN4821K1Z5"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Website (Optional)
            </label>
            <input
              type="text"
              value={invoice.business?.website || ''}
              onChange={(e) => updateBusiness('website', e.target.value)}
              placeholder="yourwebsite.in"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
        </div>
      </div>

      {/* 2. INVOICE NUMBER, DATES, CURRENCY & STATUS */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
          <Receipt className="w-4 h-4 text-[#ff572f]" /> Invoice Details & Currency
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Document Title
            </label>
            <select
              value={invoice.invoiceTitle || 'TAX INVOICE'}
              onChange={(e) => onChange({ ...invoice, invoiceTitle: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-2xl text-xs font-bold"
            >
              <option value="TAX INVOICE">TAX INVOICE</option>
              <option value="INVOICE">INVOICE</option>
              <option value="CASH MEMO / BILL">CASH MEMO / BILL</option>
              <option value="PROFORMA INVOICE">PROFORMA INVOICE</option>
              <option value="PAYMENT RECEIPT">PAYMENT RECEIPT</option>
              <option value="ESTIMATE / QUOTE">ESTIMATE / QUOTE</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => onChange({ ...invoice, currency: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-2xl text-xs font-bold"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Invoice #
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={invoice.invoiceNumber || ''}
                onChange={(e) => onChange({ ...invoice, invoiceNumber: e.target.value })}
                className="clay-input w-full px-3 py-2 rounded-2xl text-xs font-mono font-bold"
              />
              <button
                type="button"
                onClick={bumpInvoiceNumber}
                title="Increment Invoice Number"
                className="clay-btn px-2.5 rounded-2xl flex items-center justify-center text-[#ff572f] cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Payment Status
            </label>
            <select
              value={invoice.paymentStatus || 'unpaid'}
              onChange={(e) => onChange({ ...invoice, paymentStatus: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-2xl text-xs font-bold"
            >
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial Paid</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Issue Date
            </label>
            <input
              type="date"
              value={invoice.issueDate || ''}
              onChange={(e) => onChange({ ...invoice, issueDate: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={invoice.dueDate || ''}
              onChange={(e) => onChange({ ...invoice, dueDate: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-2xl text-xs"
            />
          </div>
        </div>
      </div>

      {/* 3. BILL TO (CLIENT DETAILS) */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
            <User className="w-4 h-4 text-[#ff572f]" /> Bill To (Client)
          </h2>
          <button
            type="button"
            onClick={() => onSaveClient(invoice.client)}
            className="clay-btn px-2.5 py-1 rounded-full text-[10px] font-bold text-[#1a1e1d] cursor-pointer"
          >
            + Save Client
          </button>
        </div>

        {savedClients.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {savedClients.map((c) => (
              <div key={c.id} className="clay-inset pl-2.5 pr-1.5 py-1 rounded-full inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ ...invoice, client: { ...c } })}
                  className="text-[10px] font-bold text-[#1a1e1d] hover:text-[#ff572f] cursor-pointer"
                >
                  {c.name || c.company}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClient(c.id)}
                  className="text-[#69736f] hover:text-rose-600 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client Name *
            </label>
            <input
              type="text"
              value={invoice.client?.name || ''}
              onChange={(e) => updateClient('name', e.target.value)}
              placeholder="e.g., Rohan Malhotra"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client Company
            </label>
            <input
              type="text"
              value={invoice.client?.company || ''}
              onChange={(e) => updateClient('company', e.target.value)}
              placeholder="e.g., Veridian Foods Pvt. Ltd."
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client Phone (for WhatsApp)
            </label>
            <input
              type="tel"
              value={invoice.client?.phone || ''}
              onChange={(e) => updateClient('phone', e.target.value)}
              placeholder="+91 99102 33445"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client Email
            </label>
            <input
              type="email"
              value={invoice.client?.email || ''}
              onChange={(e) => updateClient('email', e.target.value)}
              placeholder="accounts@client.in"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client Address
            </label>
            <input
              type="text"
              value={invoice.client?.address || ''}
              onChange={(e) => updateClient('address', e.target.value)}
              placeholder="City, State & Address"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Client GSTIN (Optional)
            </label>
            <input
              type="text"
              value={invoice.client?.gstin || ''}
              onChange={(e) => updateClient('gstin', e.target.value.toUpperCase())}
              placeholder="29AAACV9912M1Z8"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#69736f] mb-1">
              Place of Supply
            </label>
            <input
              type="text"
              value={invoice.client?.placeOfSupply || ''}
              onChange={(e) => updateClient('placeOfSupply', e.target.value)}
              placeholder="e.g., Karnataka (29)"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
        </div>
      </div>

      {/* 4. LINE ITEMS (AUTO-CALCULATED) */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d]">
            Items & Services ({(invoice.items || []).length})
          </h2>
          <button
            type="button"
            onClick={addItem}
            className="clay-coral-btn px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <div className="space-y-3">
          {(invoice.items || []).map((item, idx) => {
            const comp = totals.computedItems[idx] || { lineTotal: 0 };
            return (
              <div key={item.id || idx} className="clay-inset rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#ff572f]">Item #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <span className="clay-card-sm px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-[#1a1e1d] tabular-nums">
                      {formatMoney(comp.lineTotal, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => duplicateItem(idx)}
                      title="Duplicate Item"
                      className="text-[#69736f] hover:text-[#1a1e1d] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {(invoice.items || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        title="Delete Item"
                        className="text-[#69736f] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={item.name || ''}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="Item or service name *"
                  className="clay-input w-full px-3 py-2 rounded-xl text-xs font-semibold"
                />

                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={item.description || ''}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    placeholder="Short description (optional)"
                    className="clay-input col-span-8 px-3 py-1.5 rounded-xl text-[11px]"
                  />
                  <input
                    type="text"
                    value={item.hsn || ''}
                    onChange={(e) => updateItem(idx, { hsn: e.target.value })}
                    placeholder="HSN/SAC"
                    className="clay-input col-span-4 px-2.5 py-1.5 rounded-xl text-[11px] font-mono"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#69736f] mb-0.5">Qty</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.qty}
                      onChange={(e) => updateItem(idx, { qty: e.target.value })}
                      className="clay-input w-full px-2.5 py-1.5 rounded-xl text-xs font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#69736f] mb-0.5">Unit</label>
                    <input
                      type="text"
                      value={item.unit || ''}
                      onChange={(e) => updateItem(idx, { unit: e.target.value })}
                      placeholder="pcs"
                      className="clay-input w-full px-2.5 py-1.5 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#69736f] mb-0.5">Rate</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.rate}
                      onChange={(e) => updateItem(idx, { rate: e.target.value })}
                      className="clay-input w-full px-2.5 py-1.5 rounded-xl text-xs font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#69736f] mb-0.5">Disc %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={item.discountPct || 0}
                      onChange={(e) => updateItem(idx, { discountPct: e.target.value })}
                      className="clay-input w-full px-2.5 py-1.5 rounded-xl text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. GST / CGST / SGST OPT-IN / OPT-OUT & AUTO-TOTALS */}
      <div className="clay-card rounded-[28px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
              <Percent className="w-4 h-4 text-[#ff572f]" /> GST / CGST / SGST Tax
            </h2>
            <p className="text-[11px] text-[#69736f]">
              {totals.taxEnabled ? 'Tax included in final amount' : 'Opted out — Non-GST / Cash Memo'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => updateTax({ enabled: !totals.taxEnabled })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition ${
              totals.taxEnabled ? 'clay-coral-btn' : 'clay-inset text-[#4e5854]'
            }`}
          >
            {totals.taxEnabled ? 'GST: ON (Opt-In)' : 'GST: OFF (Opt-Out)'}
          </button>
        </div>

        {totals.taxEnabled && (
          <div className="clay-inset rounded-2xl p-3 space-y-3">
            {/* Tax Type Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'cgst_sgst', label: 'CGST + SGST' },
                { id: 'igst', label: 'IGST' },
                { id: 'custom', label: 'Custom Tax' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateTax({ mode: m.id })}
                  className={`py-1.5 px-2 rounded-full text-[11px] font-bold cursor-pointer ${
                    totals.taxMode === m.id ? 'clay-coral-btn' : 'clay-btn text-[#4e5854]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Quick GST Slabs */}
            <div>
              <p className="text-[10px] font-bold uppercase text-[#69736f] mb-1.5">Quick GST Slab</p>
              <div className="flex flex-wrap gap-1.5">
                {[0, 5, 12, 18, 28].map((slab) => (
                  <button
                    key={slab}
                    type="button"
                    onClick={() =>
                      updateTax({
                        rate: slab,
                        cgstRate: slab / 2,
                        sgstRate: slab / 2,
                      })
                    }
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer tabular-nums ${
                      Number(invoice.tax?.rate) === slab ? 'clay-coral-btn' : 'clay-btn text-[#1a1e1d]'
                    }`}
                  >
                    {slab}%
                  </button>
                ))}
              </div>
            </div>

            {totals.taxMode === 'cgst_sgst' ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
                    CGST Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={invoice.tax?.cgstRate ?? totals.cgstRate}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      const sg = Number(invoice.tax?.sgstRate ?? v) || 0;
                      updateTax({ cgstRate: e.target.value, rate: v + sg });
                    }}
                    className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
                    SGST Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={invoice.tax?.sgstRate ?? totals.sgstRate}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      const cg = Number(invoice.tax?.cgstRate ?? v) || 0;
                      updateTax({ sgstRate: e.target.value, rate: cg + v });
                    }}
                    className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {totals.taxMode === 'custom' && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
                      Tax Label
                    </label>
                    <input
                      type="text"
                      value={invoice.tax?.customLabel || ''}
                      onChange={(e) => updateTax({ customLabel: e.target.value })}
                      placeholder="e.g., VAT / Service Tax"
                      className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold"
                    />
                  </div>
                )}
                <div className={totals.taxMode === 'igst' ? 'col-span-2' : ''}>
                  <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
                    {totals.taxMode === 'igst' ? 'IGST Rate (%)' : 'Tax Rate (%)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={invoice.tax?.rate ?? 18}
                    onChange={(e) =>
                      updateTax({
                        rate: e.target.value,
                        cgstRate: (Number(e.target.value) || 0) / 2,
                        sgstRate: (Number(e.target.value) || 0) / 2,
                      })
                    }
                    className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Discount, Shipping, Advance Paid, Round-off */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
              Extra Discount ({invoice.discountType === 'flat' ? currency : '%'})
            </label>
            <div className="flex gap-1">
              <input
                type="number"
                min="0"
                step="any"
                value={invoice.discountValue || 0}
                onChange={(e) => onChange({ ...invoice, discountValue: e.target.value })}
                className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...invoice,
                    discountType: invoice.discountType === 'flat' ? 'percent' : 'flat',
                  })
                }
                className="clay-btn px-2.5 rounded-xl text-[11px] font-extrabold text-[#ff572f] cursor-pointer shrink-0"
              >
                {invoice.discountType === 'flat' ? 'Flat' : '%'}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
              Shipping / Packaging
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={invoice.shipping || 0}
              onChange={(e) => onChange({ ...invoice, shipping: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
              Advance / Amount Paid
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={invoice.amountPaid || 0}
              onChange={(e) => onChange({ ...invoice, amountPaid: e.target.value })}
              className="clay-input w-full px-3 py-2 rounded-xl text-xs font-bold tabular-nums"
            />
          </div>
          <div className="flex items-end">
            <label className="clay-inset w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold text-[#1a1e1d] cursor-pointer">
              <span>Round Off Total</span>
              <input
                type="checkbox"
                checked={Boolean(invoice.roundOffEnabled)}
                onChange={(e) => onChange({ ...invoice, roundOffEnabled: e.target.checked })}
                className="accent-[#ff572f] w-4 h-4"
              />
            </label>
          </div>
        </div>

        {/* Live Calculated Totals Well */}
        <div className="clay-dark-well rounded-2xl p-3.5 text-white space-y-1.5 text-xs">
          <div className="flex justify-between text-white/75">
            <span>Subtotal</span>
            <span className="tabular-nums font-semibold">{formatMoney(totals.subtotalAfterItemDiscounts, currency)}</span>
          </div>
          {totals.invoiceDiscount > 0 && (
            <div className="flex justify-between text-emerald-300">
              <span>Discount</span>
              <span className="tabular-nums">- {formatMoney(totals.invoiceDiscount, currency)}</span>
            </div>
          )}
          {totals.taxEnabled && totals.taxMode === 'cgst_sgst' && (
            <>
              <div className="flex justify-between text-white/75">
                <span>CGST ({totals.cgstRate}%)</span>
                <span className="tabular-nums">{formatMoney(totals.cgstAmount, currency)}</span>
              </div>
              <div className="flex justify-between text-white/75">
                <span>SGST ({totals.sgstRate}%)</span>
                <span className="tabular-nums">{formatMoney(totals.sgstAmount, currency)}</span>
              </div>
            </>
          )}
          {totals.taxEnabled && totals.taxMode === 'igst' && (
            <div className="flex justify-between text-white/75">
              <span>IGST ({totals.igstRate}%)</span>
              <span className="tabular-nums">{formatMoney(totals.igstAmount, currency)}</span>
            </div>
          )}
          <div className="pt-1.5 border-t border-white/15 flex justify-between items-baseline">
            <span className="font-extrabold text-[#ff8559] uppercase tracking-wider">Final Amount</span>
            <span className="font-display text-lg font-black tabular-nums">
              {formatMoney(totals.grandTotal, currency)}
            </span>
          </div>
          {totals.amountPaid > 0 && (
            <div className="flex justify-between text-[11px] text-white/80">
              <span>Balance Due</span>
              <span className="font-bold tabular-nums">{formatMoney(totals.balanceDue, currency)}</span>
            </div>
          )}
        </div>
      </div>

      {/* 6. BANK / UPI PAYMENT QR & NOTES */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-[#ff572f]" /> Payment Details & UPI QR
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">
              Your UPI ID (for Client Payment)
            </label>
            <input
              type="text"
              value={invoice.paymentDetails?.upiId || ''}
              onChange={(e) => updatePaymentDetails({ upiId: e.target.value })}
              placeholder="yourshop@ybl"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                if (!canUseBusinessFeatures) {
                  onOpenPricing('business');
                  return;
                }
                updatePaymentDetails({ showUpiQrOnInvoice: !invoice.paymentDetails?.showUpiQrOnInvoice });
              }}
              className={`w-full py-2 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                canUseBusinessFeatures && invoice.paymentDetails?.showUpiQrOnInvoice
                  ? 'clay-coral-btn'
                  : 'clay-btn text-[#1a1e1d]'
              }`}
            >
              {!canUseBusinessFeatures && <Lock className="w-3.5 h-3.5 text-[#ff572f]" />}
              {canUseBusinessFeatures && invoice.paymentDetails?.showUpiQrOnInvoice
                ? 'Live UPI QR: ON'
                : 'Show UPI QR on Bill'}
            </button>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">Bank Name</label>
            <input
              type="text"
              value={invoice.paymentDetails?.bankName || ''}
              onChange={(e) => updatePaymentDetails({ bankName: e.target.value })}
              placeholder="HDFC / SBI / ICICI"
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#69736f] mb-1">Account & IFSC</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={invoice.paymentDetails?.accountNo || ''}
                onChange={(e) => updatePaymentDetails({ accountNo: e.target.value })}
                placeholder="A/C No."
                className="clay-input w-full px-2.5 py-2 rounded-2xl text-xs font-mono"
              />
              <input
                type="text"
                value={invoice.paymentDetails?.ifsc || ''}
                onChange={(e) => updatePaymentDetails({ ifsc: e.target.value.toUpperCase() })}
                placeholder="IFSC"
                className="clay-input w-full px-2.5 py-2 rounded-2xl text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 7. NOTES, TERMS & SIGNATORY */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-[#ff572f]" /> Notes, Terms & Signature
        </h2>

        <textarea
          rows={2}
          value={invoice.notes || ''}
          onChange={(e) => onChange({ ...invoice, notes: e.target.value })}
          placeholder="Notes to customer..."
          className="clay-input w-full p-3 rounded-2xl text-xs"
        />
        <textarea
          rows={2}
          value={invoice.terms || ''}
          onChange={(e) => onChange({ ...invoice, terms: e.target.value })}
          placeholder="Terms & conditions..."
          className="clay-input w-full p-3 rounded-2xl text-xs"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          <input
            type="text"
            value={invoice.signatoryName || ''}
            onChange={(e) => onChange({ ...invoice, signatoryName: e.target.value })}
            placeholder="Authorized Signatory Name"
            className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
          />
          <div>
            <input
              ref={sigInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleSignatureFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                if (!canUseBusinessFeatures) {
                  onOpenPricing('business');
                  return;
                }
                sigInputRef.current?.click();
              }}
              className="clay-btn w-full py-2 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {!canUseBusinessFeatures && <Lock className="w-3.5 h-3.5 text-[#ff572f]" />}
              <Upload className="w-3.5 h-3.5 text-[#ff572f]" />
              {invoice.signatureImage ? 'Change Signature / Stamp' : 'Upload Stamp / Signature'}
            </button>
          </div>
        </div>
      </div>

      {/* 8. CONTACT US VIA WHATSAPP & EMAIL */}
      <div className="clay-card rounded-[28px] p-4 space-y-2.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff572f]">
          Need Help? Contact Us
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/${(siteConfig.supportWhatsapp || '+919742282067').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
              'Hi BillMint Support, I need assistance with my invoice.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="clay-coral-btn px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Chat
          </a>
          <a
            href={`mailto:${siteConfig.supportEmail || 'aquif3@gmail.com'}?subject=${encodeURIComponent('BillMint Support')}`}
            className="clay-btn px-3.5 py-2 rounded-full text-xs font-bold text-[#1a1e1d] inline-flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-[#ff572f]" /> {siteConfig.supportEmail || 'aquif3@gmail.com'}
          </a>
        </div>
        <a
          href="https://resumint-three.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="clay-inset rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold text-[#4e5854] hover:text-[#1a1e1d]"
        >
          <span>More from same developer: <strong className="text-[#ff572f]">ResuMint Resume Builder</strong></span>
          <ExternalLink className="w-3.5 h-3.5 text-[#ff572f] shrink-0" />
        </a>
      </div>
    </div>
  );
}
