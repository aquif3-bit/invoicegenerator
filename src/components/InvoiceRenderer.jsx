import React, { useEffect, useState, useMemo } from 'react';
import QRCode from 'qrcode';
import { FONT_OPTIONS, MARGIN_PRESETS, TIER_LEVEL } from '../data/templates';
import { calculateInvoiceTotals, formatMoney, amountInWords } from '../utils/invoiceMath';
import { buildUpiIntentUrl } from '../utils/paymentService';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function InvoiceRenderer({
  invoice,
  template,
  design = {},
  unlockedTier = 'free',
  watermarkText = 'Minted with BillMint • billmint.app',
  isThumbnail = false,
}) {
  const totals = useMemo(() => calculateInvoiceTotals(invoice), [invoice]);
  const currency = invoice.currency || 'INR';
  const userLevel = TIER_LEVEL[unlockedTier] ?? 0;
  const isPaidLogoAllowed = userLevel >= 1;
  const isUpiQrAllowed = userLevel >= 2;
  const showWatermark = userLevel === 0;

  const accent = design.accentColor || template.defaultAccent || '#ff572f';
  const secondary = template.secondaryAccent || accent;
  const fontId = design.fontFamily || template.defaultFont || 'Inter';
  const fontObj = FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];
  const margin = MARGIN_PRESETS[design.marginPreset || 'standard'] || MARGIN_PRESETS.standard;
  const baseFontSize = design.fontSize || 10.5;
  const lineSpacing = design.lineSpacing || 1.45;
  const pageClass = design.pageSize === 'Letter' ? 'invoice-sheet-letter' : 'invoice-sheet-a4';

  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');

  const shouldRenderUpiQr =
    !isThumbnail &&
    isUpiQrAllowed &&
    Boolean(invoice.paymentDetails?.showUpiQrOnInvoice) &&
    Boolean(invoice.paymentDetails?.upiId) &&
    totals.grandTotal > 0;

  useEffect(() => {
    let active = true;
    if (!shouldRenderUpiQr) {
      setUpiQrDataUrl('');
      return () => {
        active = false;
      };
    }
    const payAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.grandTotal;
    const intent = buildUpiIntentUrl({
      upiId: invoice.paymentDetails.upiId,
      payeeName: invoice.business?.name || 'BillMint Seller',
      amountINR: payAmount,
      note: `Invoice ${invoice.invoiceNumber || ''}`.trim(),
    });
    QRCode.toDataURL(intent, { width: 150, margin: 1, color: { dark: '#1a1e1d', light: '#ffffff' } })
      .then((url) => {
        if (active) setUpiQrDataUrl(url);
      })
      .catch(() => {
        if (active) setUpiQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [
    shouldRenderUpiQr,
    invoice.paymentDetails?.upiId,
    invoice.business?.name,
    invoice.invoiceNumber,
    totals.balanceDue,
    totals.grandTotal,
  ]);

  const biz = invoice.business || {};
  const client = invoice.client || {};
  const hasLogo = isPaidLogoAllowed && Boolean(biz.logo);

  const statusColors = {
    paid: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0', label: 'PAID' },
    partial: { bg: '#fffbeb', text: '#b45309', border: '#fde68a', label: 'PARTIAL' },
    unpaid: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3', label: 'UNPAID' },
  };
  const statusBadge = statusColors[totals.derivedStatus] || statusColors.unpaid;

  const isHeroDarkOrSolid =
    template.headerStyle === 'dark-hero' ||
    template.headerStyle === 'solid-hero' ||
    template.headerStyle === 'gradient-hero';

  const heroBgStyle =
    template.headerStyle === 'dark-hero'
      ? { background: `linear-gradient(135deg, #171a19 0%, ${secondary === accent ? '#262b29' : secondary} 100%)` }
      : template.headerStyle === 'gradient-hero'
      ? { background: `linear-gradient(135deg, ${accent} 0%, ${secondary} 100%)` }
      : template.headerStyle === 'solid-hero'
      ? { backgroundColor: accent }
      : {};

  const renderBrandIdentity = (lightText = false) => (
    <div className="flex items-start gap-3.5">
      {hasLogo ? (
        <img
          src={biz.logo}
          alt={biz.name || 'Business Logo'}
          className="w-14 h-14 object-contain rounded-xl bg-white/95 p-1 border border-slate-200/70 shrink-0"
        />
      ) : (
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-[1.15em] shrink-0"
          style={{
            backgroundColor: lightText ? 'rgba(255,255,255,0.18)' : `${accent}18`,
            color: lightText ? '#ffffff' : accent,
            border: lightText ? '1px solid rgba(255,255,255,0.28)' : `1px solid ${accent}33`,
          }}
        >
          {getInitials(biz.name || 'BM')}
        </div>
      )}
      <div className="min-w-0">
        <h1
          className="text-[1.45em] font-extrabold tracking-tight leading-tight"
          style={{ color: lightText ? '#ffffff' : '#0f172a' }}
        >
          {biz.name || 'Your Business Name'}
        </h1>
        {biz.description && (
          <p
            className="text-[0.92em] font-medium mt-0.5"
            style={{ color: lightText ? 'rgba(255,255,255,0.84)' : '#475569' }}
          >
            {biz.description}
          </p>
        )}
        <div
          className="text-[0.84em] mt-1.5 space-y-0.5 leading-snug"
          style={{ color: lightText ? 'rgba(255,255,255,0.78)' : '#64748b' }}
        >
          {biz.address && <p>{biz.address}</p>}
          {(biz.phone || biz.email || biz.website) && (
            <p>{[biz.phone, biz.email, biz.website].filter(Boolean).join('  •  ')}</p>
          )}
          {biz.gstin && (
            <p className="font-semibold" style={{ color: lightText ? '#ffffff' : '#334155' }}>
              GSTIN: {biz.gstin}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderInvoiceMeta = (lightText = false, alignRight = true) => (
    <div className={alignRight ? 'text-right' : 'text-left'}>
      <div className={`inline-flex items-center gap-2 ${alignRight ? 'justify-end' : 'justify-start'}`}>
        <span
          className="text-[1.65em] font-black tracking-tight uppercase leading-none"
          style={{ color: lightText ? '#ffffff' : accent }}
        >
          {invoice.invoiceTitle || 'TAX INVOICE'}
        </span>
      </div>
      <p
        className="text-[1.02em] font-bold mt-1.5 tabular-nums"
        style={{ color: lightText ? 'rgba(255,255,255,0.95)' : '#0f172a' }}
      >
        # {invoice.invoiceNumber || 'INV-2026-001'}
      </p>
      <div
        className="text-[0.86em] mt-1.5 space-y-0.5 tabular-nums"
        style={{ color: lightText ? 'rgba(255,255,255,0.82)' : '#475569' }}
      >
        <p>
          Issue Date: <strong style={{ color: lightText ? '#ffffff' : '#0f172a' }}>{invoice.issueDate || '-'}</strong>
        </p>
        <p>
          Due Date: <strong style={{ color: lightText ? '#ffffff' : '#0f172a' }}>{invoice.dueDate || '-'}</strong>
        </p>
        {invoice.paymentTerms && <p>Terms: {invoice.paymentTerms}</p>}
      </div>
      <div className={`mt-2 ${alignRight ? 'flex justify-end' : 'flex justify-start'}`}>
        <span
          className="px-2.5 py-0.5 rounded-full text-[0.75em] font-extrabold tracking-wider border"
          style={{
            backgroundColor: lightText ? 'rgba(255,255,255,0.16)' : statusBadge.bg,
            color: lightText ? '#ffffff' : statusBadge.text,
            borderColor: lightText ? 'rgba(255,255,255,0.35)' : statusBadge.border,
          }}
        >
          {statusBadge.label}
        </span>
      </div>
    </div>
  );

  const renderHeader = () => {
    if (isHeroDarkOrSolid) {
      return (
        <div
          className="text-white"
          style={{
            ...heroBgStyle,
            padding: `${margin.padY} ${margin.padX}`,
          }}
        >
          <div className="flex justify-between items-start gap-6">
            <div className="flex-1">{renderBrandIdentity(true)}</div>
            <div className="shrink-0">{renderInvoiceMeta(true, true)}</div>
          </div>
        </div>
      );
    }

    if (template.headerStyle === 'top-ribbon') {
      return (
        <div>
          <div className="h-3 w-full" style={{ backgroundColor: accent }} />
          <div
            className="flex justify-between items-start gap-6 border-b border-slate-200"
            style={{ padding: `${margin.padY} ${margin.padX} 22px` }}
          >
            <div className="flex-1">{renderBrandIdentity(false)}</div>
            <div className="shrink-0">{renderInvoiceMeta(false, true)}</div>
          </div>
        </div>
      );
    }

    if (template.headerStyle === 'soft-band') {
      return (
        <div
          className="border-b border-slate-200"
          style={{
            backgroundColor: `${accent}10`,
            padding: `${margin.padY} ${margin.padX} 22px`,
          }}
        >
          <div className="flex justify-between items-start gap-6">
            <div className="flex-1">{renderBrandIdentity(false)}</div>
            <div className="shrink-0">{renderInvoiceMeta(false, true)}</div>
          </div>
        </div>
      );
    }

    if (template.headerStyle === 'left-accent-bar') {
      return (
        <div style={{ padding: `${margin.padY} ${margin.padX} 18px` }}>
          <div
            className="pl-4 border-l-4 flex justify-between items-start gap-6"
            style={{ borderColor: accent }}
          >
            <div className="flex-1">{renderBrandIdentity(false)}</div>
            <div className="shrink-0">{renderInvoiceMeta(false, true)}</div>
          </div>
        </div>
      );
    }

    if (template.headerStyle === 'centered-classic') {
      return (
        <div
          className="text-center border-b-2"
          style={{ borderColor: accent, padding: `${margin.padY} ${margin.padX} 20px` }}
        >
          {hasLogo && (
            <img
              src={biz.logo}
              alt={biz.name}
              className="w-16 h-16 object-contain mx-auto mb-2 rounded-xl border border-slate-200 p-1"
            />
          )}
          <h1 className="text-[1.6em] font-extrabold text-slate-900">{biz.name || 'Your Business Name'}</h1>
          {biz.description && <p className="text-[0.92em] text-slate-600 mt-0.5">{biz.description}</p>}
          <p className="text-[0.84em] text-slate-500 mt-1">
            {[biz.address, biz.phone, biz.email, biz.gstin ? `GSTIN: ${biz.gstin}` : '']
              .filter(Boolean)
              .join('  •  ')}
          </p>
          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-left">
            <div>
              <span className="text-[1.25em] font-black uppercase tracking-wider" style={{ color: accent }}>
                {invoice.invoiceTitle || 'TAX INVOICE'}
              </span>
              <span className="ml-2 text-[0.95em] font-bold text-slate-800">#{invoice.invoiceNumber}</span>
            </div>
            <div className="text-[0.85em] text-slate-600 flex items-center gap-3 tabular-nums">
              <span>Date: <strong>{invoice.issueDate}</strong></span>
              <span>Due: <strong>{invoice.dueDate}</strong></span>
              <span
                className="px-2 py-0.5 rounded-full text-[0.78em] font-bold border"
                style={{ backgroundColor: statusBadge.bg, color: statusBadge.text, borderColor: statusBadge.border }}
              >
                {statusBadge.label}
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (template.headerStyle === 'bordered-box') {
      return (
        <div style={{ padding: `${margin.padY} ${margin.padX} 12px` }}>
          <div className="border-2 rounded-lg p-4 flex justify-between items-start gap-6" style={{ borderColor: accent }}>
            <div className="flex-1">{renderBrandIdentity(false)}</div>
            <div className="shrink-0">{renderInvoiceMeta(false, true)}</div>
          </div>
        </div>
      );
    }

    return (
      <div
        className="flex justify-between items-start gap-6 border-b border-slate-200"
        style={{ padding: `${margin.padY} ${margin.padX} 20px` }}
      >
        <div className="flex-1">{renderBrandIdentity(false)}</div>
        <div className="shrink-0">{renderInvoiceMeta(false, true)}</div>
      </div>
    );
  };

  const hasHsn = totals.computedItems.some((it) => Boolean(it.hsn));
  const hasItemDiscount = totals.computedItems.some((it) => Number(it.discountPct) > 0);
  const isGridTable = template.tableStyle === 'grid';
  const isStripedTable = template.tableStyle === 'striped';
  const isRoundedTable = template.tableStyle === 'rounded-card';

  return (
    <div
      className={`${pageClass} bg-white text-slate-900 relative flex flex-col justify-between overflow-hidden`}
      style={{
        fontFamily: fontObj.stack,
        fontSize: `${baseFontSize}pt`,
        lineHeight: lineSpacing,
      }}
    >
      <div>
        {renderHeader()}

        <div style={{ padding: `20px ${margin.padX} ${margin.padY}` }} className="space-y-5">
          {/* BILL TO + SUMMARY CARDS */}
          <div className="grid grid-cols-12 gap-4 items-stretch avoid-break">
            <div
              className="col-span-7 rounded-xl p-3.5"
              style={{
                backgroundColor: template.headerStyle === 'card-split' ? `${accent}0d` : '#f8fafc',
                border: isGridTable ? '1px solid #cbd5e1' : '1px solid #e2e8f0',
              }}
            >
              <p className="text-[0.76em] font-extrabold uppercase tracking-wider mb-1" style={{ color: accent }}>
                Bill To
              </p>
              <p className="text-[1.08em] font-bold text-slate-900 leading-snug">
                {client.name || client.company || 'Client / Customer Name'}
              </p>
              {client.name && client.company && (
                <p className="text-[0.9em] font-semibold text-slate-700">{client.company}</p>
              )}
              <div className="text-[0.84em] text-slate-600 mt-1 space-y-0.5 leading-snug">
                {client.address && <p>{client.address}</p>}
                {(client.phone || client.email) && (
                  <p>{[client.phone, client.email].filter(Boolean).join('  •  ')}</p>
                )}
                {(client.gstin || client.placeOfSupply) && (
                  <p className="font-medium text-slate-700">
                    {[
                      client.gstin ? `GSTIN: ${client.gstin}` : '',
                      client.placeOfSupply ? `Supply: ${client.placeOfSupply}` : '',
                    ]
                      .filter(Boolean)
                      .join('  •  ')}
                  </p>
                )}
              </div>
            </div>

            <div
              className="col-span-5 rounded-xl p-3.5 flex flex-col justify-between"
              style={{
                backgroundColor: isRoundedTable ? `${accent}10` : '#f8fafc',
                border: `1px solid ${isRoundedTable ? `${accent}35` : '#e2e8f0'}`,
              }}
            >
              <div className="flex items-center justify-between text-[0.78em] font-bold uppercase tracking-wider text-slate-500">
                <span>{totals.balanceDue > 0 ? 'Amount Due' : 'Invoice Total'}</span>
                {totals.taxEnabled ? (
                  <span
                    className="px-2 py-0.5 rounded-full text-[0.85em] font-bold"
                    style={{ backgroundColor: `${accent}18`, color: accent }}
                  >
                    {totals.taxMode === 'cgst_sgst'
                      ? `GST ${totals.effectiveTaxRate}%`
                      : totals.taxMode === 'igst'
                      ? `IGST ${totals.igstRate}%`
                      : `Tax ${totals.customTaxRate}%`}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[0.85em] font-bold bg-slate-200 text-slate-700">
                    Non-GST
                  </span>
                )}
              </div>
              <p
                className="text-[1.75em] font-black tabular-nums tracking-tight my-1"
                style={{ color: accent }}
              >
                {formatMoney(totals.balanceDue > 0 && totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal, currency)}
              </p>
              <p className="text-[0.8em] text-slate-600">
                Grand Total: <strong className="text-slate-900 tabular-nums">{formatMoney(totals.grandTotal, currency)}</strong>
              </p>
            </div>
          </div>

          {/* LINE ITEMS TABLE */}
          <div
            className={isRoundedTable ? 'rounded-xl overflow-hidden border border-slate-200' : ''}
          >
            <table className={`w-full border-collapse text-left ${isGridTable ? 'border border-slate-300' : ''}`}>
              <thead>
                <tr
                  style={{
                    backgroundColor: isHeroDarkOrSolid || isRoundedTable ? accent : isGridTable ? '#f1f5f9' : '#0f172a',
                    color: isGridTable ? '#0f172a' : '#ffffff',
                  }}
                >
                  <th className={`py-2.5 px-2.5 text-[0.78em] font-bold uppercase tracking-wider w-8 ${isGridTable ? 'border border-slate-300' : ''}`}>
                    #
                  </th>
                  <th className={`py-2.5 px-2.5 text-[0.78em] font-bold uppercase tracking-wider ${isGridTable ? 'border border-slate-300' : ''}`}>
                    Item & Description
                  </th>
                  {hasHsn && (
                    <th className={`py-2.5 px-2 text-[0.78em] font-bold uppercase tracking-wider text-center ${isGridTable ? 'border border-slate-300' : ''}`}>
                      HSN/SAC
                    </th>
                  )}
                  <th className={`py-2.5 px-2.5 text-[0.78em] font-bold uppercase tracking-wider text-right ${isGridTable ? 'border border-slate-300' : ''}`}>
                    Qty
                  </th>
                  <th className={`py-2.5 px-2.5 text-[0.78em] font-bold uppercase tracking-wider text-right ${isGridTable ? 'border border-slate-300' : ''}`}>
                    Rate
                  </th>
                  {hasItemDiscount && (
                    <th className={`py-2.5 px-2 text-[0.78em] font-bold uppercase tracking-wider text-right ${isGridTable ? 'border border-slate-300' : ''}`}>
                      Disc
                    </th>
                  )}
                  <th className={`py-2.5 px-2.5 text-[0.78em] font-bold uppercase tracking-wider text-right ${isGridTable ? 'border border-slate-300' : ''}`}>
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {totals.computedItems.map((item, idx) => (
                  <tr
                    key={item.id || idx}
                    className="avoid-break"
                    style={{
                      backgroundColor: isStripedTable && idx % 2 === 1 ? '#f8fafc' : '#ffffff',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <td className={`py-2.5 px-2.5 text-[0.86em] text-slate-500 align-top tabular-nums ${isGridTable ? 'border border-slate-300' : ''}`}>
                      {idx + 1}
                    </td>
                    <td className={`py-2.5 px-2.5 align-top ${isGridTable ? 'border border-slate-300' : ''}`}>
                      <p className="font-bold text-slate-900 text-[0.94em] leading-snug">
                        {item.name || 'Item / Service'}
                      </p>
                      {item.description && (
                        <p className="text-[0.82em] text-slate-500 mt-0.5 leading-snug">{item.description}</p>
                      )}
                    </td>
                    {hasHsn && (
                      <td className={`py-2.5 px-2 text-[0.82em] text-slate-600 text-center align-top tabular-nums ${isGridTable ? 'border border-slate-300' : ''}`}>
                        {item.hsn || '—'}
                      </td>
                    )}
                    <td className={`py-2.5 px-2.5 text-[0.88em] text-slate-700 text-right align-top tabular-nums whitespace-nowrap ${isGridTable ? 'border border-slate-300' : ''}`}>
                      {item.qty} <span className="text-[0.82em] text-slate-500">{item.unit || ''}</span>
                    </td>
                    <td className={`py-2.5 px-2.5 text-[0.88em] text-slate-700 text-right align-top tabular-nums whitespace-nowrap ${isGridTable ? 'border border-slate-300' : ''}`}>
                      {formatMoney(item.rate, currency)}
                    </td>
                    {hasItemDiscount && (
                      <td className={`py-2.5 px-2 text-[0.84em] text-slate-600 text-right align-top tabular-nums ${isGridTable ? 'border border-slate-300' : ''}`}>
                        {item.discountPct > 0 ? `${item.discountPct}%` : '—'}
                      </td>
                    )}
                    <td className={`py-2.5 px-2.5 text-[0.92em] font-bold text-slate-900 text-right align-top tabular-nums whitespace-nowrap ${isGridTable ? 'border border-slate-300' : ''}`}>
                      {formatMoney(item.lineTotal, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* BOTTOM SPLIT: WORDS / PAYMENT DETAILS / UPI QR (LEFT) + TOTALS (RIGHT) */}
          <div className="grid grid-cols-12 gap-5 items-start pt-1 avoid-break">
            <div className="col-span-7 space-y-3">
              {/* Amount in Words */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[0.74em] font-bold uppercase tracking-wider text-slate-500">
                  Amount in Words
                </p>
                <p className="text-[0.88em] font-bold text-slate-800 mt-0.5 leading-snug">
                  {amountInWords(totals.grandTotal, currency)}
                </p>
              </div>

              {/* Payment & Bank / Live UPI QR */}
              {(invoice.paymentDetails?.upiId || invoice.paymentDetails?.bankName || shouldRenderUpiQr) && (
                <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
                  <div className="text-[0.83em] text-slate-600 space-y-0.5 min-w-0">
                    <p className="text-[0.88em] font-extrabold uppercase tracking-wider mb-1" style={{ color: accent }}>
                      Payment Information
                    </p>
                    {invoice.paymentDetails?.upiId && (
                      <p className="truncate">
                        UPI ID: <strong className="text-slate-900">{invoice.paymentDetails.upiId}</strong>
                      </p>
                    )}
                    {invoice.paymentDetails?.bankName && (
                      <p>
                        Bank: <strong className="text-slate-900">{invoice.paymentDetails.bankName}</strong>
                      </p>
                    )}
                    {invoice.paymentDetails?.accountNo && (
                      <p className="tabular-nums">
                        A/C: <strong className="text-slate-900">{invoice.paymentDetails.accountNo}</strong>
                        {invoice.paymentDetails.ifsc ? ` • ${invoice.paymentDetails.ifsc}` : ''}
                      </p>
                    )}
                  </div>

                  {shouldRenderUpiQr && upiQrDataUrl && (
                    <div className="text-center shrink-0">
                      <img
                        src={upiQrDataUrl}
                        alt="Scan & Pay via UPI"
                        className="w-20 h-20 rounded-lg border border-slate-200 p-0.5 bg-white"
                      />
                      <p className="text-[0.68em] font-bold text-slate-600 mt-0.5">Scan to Pay</p>
                    </div>
                  )}
                </div>
              )}

              {/* Notes & Terms */}
              {(invoice.notes || invoice.terms) && (
                <div className="text-[0.82em] text-slate-600 space-y-1.5 pt-1">
                  {invoice.notes && (
                    <div>
                      <p className="font-bold text-slate-800">Notes</p>
                      <p className="whitespace-pre-line leading-snug">{invoice.notes}</p>
                    </div>
                  )}
                  {invoice.terms && (
                    <div>
                      <p className="font-bold text-slate-800">Terms & Conditions</p>
                      <p className="whitespace-pre-line leading-snug text-slate-500">{invoice.terms}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT TOTALS & SIGNATURE */}
            <div className="col-span-5 space-y-4">
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-3.5 space-y-2 text-[0.88em]">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatMoney(totals.subtotalAfterItemDiscounts, currency)}
                    </span>
                  </div>

                  {totals.invoiceDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>
                        Discount {invoice.discountType === 'percent' ? `(${invoice.discountValue}%)` : ''}
                      </span>
                      <span className="font-semibold tabular-nums">
                        - {formatMoney(totals.invoiceDiscount, currency)}
                      </span>
                    </div>
                  )}

                  {totals.taxEnabled && (
                    <>
                      {totals.invoiceDiscount > 0 && (
                        <div className="flex justify-between text-slate-600 border-t border-dashed border-slate-200 pt-1.5">
                          <span>Taxable Value</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatMoney(totals.taxableAmount, currency)}
                          </span>
                        </div>
                      )}
                      {totals.taxMode === 'cgst_sgst' && (
                        <>
                          <div className="flex justify-between text-slate-600">
                            <span>CGST ({totals.cgstRate}%)</span>
                            <span className="font-semibold text-slate-900 tabular-nums">
                              {formatMoney(totals.cgstAmount, currency)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-600">
                            <span>SGST ({totals.sgstRate}%)</span>
                            <span className="font-semibold text-slate-900 tabular-nums">
                              {formatMoney(totals.sgstAmount, currency)}
                            </span>
                          </div>
                        </>
                      )}
                      {totals.taxMode === 'igst' && (
                        <div className="flex justify-between text-slate-600">
                          <span>IGST ({totals.igstRate}%)</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatMoney(totals.igstAmount, currency)}
                          </span>
                        </div>
                      )}
                      {totals.taxMode === 'custom' && (
                        <div className="flex justify-between text-slate-600">
                          <span>
                            {invoice.tax?.customLabel || 'Tax'} ({totals.customTaxRate}%)
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatMoney(totals.customTaxAmount, currency)}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {totals.shipping > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping / Extra</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatMoney(totals.shipping, currency)}
                      </span>
                    </div>
                  )}

                  {Math.abs(totals.roundOffDelta) >= 0.005 && (
                    <div className="flex justify-between text-slate-500 text-[0.9em]">
                      <span>Round Off</span>
                      <span className="tabular-nums">
                        {totals.roundOffDelta >= 0 ? '+' : ''}
                        {formatMoney(totals.roundOffDelta, currency)}
                      </span>
                    </div>
                  )}
                </div>

                <div
                  className="px-3.5 py-3 text-white flex items-center justify-between"
                  style={{ backgroundColor: accent }}
                >
                  <span className="text-[0.92em] font-extrabold uppercase tracking-wider">Grand Total</span>
                  <span className="text-[1.28em] font-black tabular-nums">
                    {formatMoney(totals.grandTotal, currency)}
                  </span>
                </div>

                {totals.amountPaid > 0 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-1 text-[0.85em]">
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Paid / Advance</span>
                      <span className="tabular-nums">{formatMoney(totals.amountPaid, currency)}</span>
                    </div>
                    <div className="flex justify-between text-slate-900 font-extrabold">
                      <span>Balance Due</span>
                      <span className="tabular-nums">{formatMoney(totals.balanceDue, currency)}</span>
                    </div>
                  </div>
                )}
              </div>

              {(invoice.signatoryName || (isUpiQrAllowed && invoice.signatureImage)) && (
                <div className="pt-4 text-right">
                  {isUpiQrAllowed && invoice.signatureImage && (
                    <img
                      src={invoice.signatureImage}
                      alt="Authorized Signature"
                      className="h-12 object-contain ml-auto mb-1"
                    />
                  )}
                  <div className="border-t border-slate-300 pt-1.5 inline-block min-w-[150px]">
                    <p className="text-[0.82em] font-bold text-slate-800">
                      {invoice.signatoryName || 'Authorized Signatory'}
                    </p>
                    <p className="text-[0.72em] text-slate-500">For {biz.name || 'Seller'}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER WATERMARK FOR FREE TIER */}
      {showWatermark && (
        <div className="px-8 py-3 border-t border-slate-100 bg-slate-50/70 text-center text-[0.76em] font-semibold text-slate-400">
          {watermarkText}
        </div>
      )}
    </div>
  );
}

export function InvoiceThumbnail({ invoice, template, design, unlockedTier }) {
  const mergedDesign = {
    ...design,
    templateId: template.id,
    accentColor: template.defaultAccent,
    fontFamily: template.defaultFont,
  };
  return (
    <div className="relative w-full aspect-[1/1.41] bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-inner">
      <div
        className="origin-top-left pointer-events-none select-none"
        style={{
          width: '794px',
          transform: 'scale(0.22)',
        }}
      >
        <InvoiceRenderer
          invoice={invoice}
          template={template}
          design={mergedDesign}
          unlockedTier={unlockedTier}
          isThumbnail
        />
      </div>
    </div>
  );
}
