import { jsPDF } from 'jspdf';
import { calculateInvoiceTotals, formatMoney, amountInWords, getCurrencyMeta } from './invoiceMath';
import { TIER_LEVEL } from '../data/templates';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function safeFileSlug(name) {
  return (name || 'BillMint-Invoice')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Print / Save true-text vector PDF via native browser @media print engine
 */
export function exportPrintablePDF(pageSize = 'A4') {
  if (pageSize === 'Letter') {
    document.body.classList.add('print-letter');
  } else {
    document.body.classList.remove('print-letter');
  }
  window.print();
}

/**
 * Encode/Decode compact invoice payload into shareable URL hash (#bill=...)
 */
function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareableInvoiceUrl(invoice, design, unlockedTier = 'free') {
  if (typeof window === 'undefined') return '';
  // Omit bulky inline images if they exceed ~12KB so URLs remain WhatsApp-friendly
  const slimBusiness = { ...(invoice.business || {}) };
  if (slimBusiness.logo && slimBusiness.logo.length > 12000) {
    slimBusiness.logo = '';
  }
  const payload = {
    v: 1,
    i: {
      ...invoice,
      business: slimBusiness,
      signatureImage: invoice.signatureImage && invoice.signatureImage.length <= 8000 ? invoice.signatureImage : '',
    },
    d: design,
    t: unlockedTier,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  return `${window.location.origin}/#bill=${encoded}`;
}

export function parseSharedInvoiceFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  if (!hash.startsWith('#bill=')) return null;
  try {
    const encoded = hash.slice('#bill='.length);
    const json = fromBase64Url(encoded);
    const parsed = JSON.parse(json);
    if (parsed && parsed.i) {
      return {
        invoice: parsed.i,
        design: parsed.d || null,
        tier: parsed.t || 'free',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function pdfSafeMoney(amount, currencyCode) {
  // jsPDF Helvetica doesn't include the ₹ glyph by default, so substitute Rs. cleanly for PDF rendering
  const meta = getCurrencyMeta(currencyCode);
  const formatted = formatMoney(amount, currencyCode);
  if (meta.code === 'INR') {
    return formatted.replace('₹', 'Rs. ');
  }
  return formatted;
}

/**
 * Generate a real downloadable .pdf file via jsPDF (works natively on iOS/Android & Desktop)
 */
export function generateInvoicePdfDoc(
  invoice,
  design = {},
  unlockedTier = 'free',
  watermarkText = 'Minted with BillMint • billmint.app'
) {
  const pageFormat = design.pageSize === 'Letter' ? 'letter' : 'a4';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: pageFormat });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;
  const totals = calculateInvoiceTotals(invoice);
  const currency = invoice.currency || 'INR';
  const isPaidTier = (TIER_LEVEL[unlockedTier] ?? 0) >= 1;

  // Accent bar at top
  const accentHex = design.accentColor || '#ff572f';
  const r = parseInt(accentHex.slice(1, 3), 16) || 255;
  const g = parseInt(accentHex.slice(3, 5), 16) || 87;
  const b = parseInt(accentHex.slice(5, 7), 16) || 47;

  doc.setFillColor(r, g, b);
  doc.rect(0, 0, pageW, 4, 'F');

  let y = 16;

  // Optional Logo (Paid Tiers Only)
  let textStartX = margin;
  if (isPaidTier && invoice.business?.logo) {
    try {
      const fmt = invoice.business.logo.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(invoice.business.logo, fmt, margin, y - 2, 18, 18);
      textStartX = margin + 22;
    } catch {
      textStartX = margin;
    }
  }

  // Business Name & Info (Left)
  doc.setTextColor(26, 30, 29);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(invoice.business?.name || 'Your Business Name', textStartX, y + 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 100, 96);
  let leftY = y + 8;
  if (invoice.business?.description) {
    doc.text(invoice.business.description, textStartX, leftY, { maxWidth: 95 });
    leftY += 4.5;
  }
  const bizLines = [
    invoice.business?.address,
    [invoice.business?.phone, invoice.business?.email].filter(Boolean).join(' • '),
    invoice.business?.gstin ? `GSTIN: ${invoice.business.gstin}` : '',
  ].filter(Boolean);

  bizLines.forEach((line) => {
    const split = doc.splitTextToSize(line, 95);
    doc.text(split, textStartX, leftY);
    leftY += split.length * 4.2;
  });

  // Invoice Title & Meta (Right)
  doc.setTextColor(r, g, b);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(invoice.invoiceTitle || 'TAX INVOICE', pageW - margin, y + 3, { align: 'right' });

  doc.setTextColor(26, 30, 29);
  doc.setFontSize(9.5);
  doc.text(`# ${invoice.invoiceNumber || 'INV-001'}`, pageW - margin, y + 9.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(90, 100, 96);
  doc.text(`Issue Date: ${invoice.issueDate || '-'}`, pageW - margin, y + 14.5, { align: 'right' });
  doc.text(`Due Date: ${invoice.dueDate || '-'}`, pageW - margin, y + 19, { align: 'right' });
  doc.text(`Status: ${(totals.derivedStatus || 'unpaid').toUpperCase()}`, pageW - margin, y + 23.5, { align: 'right' });

  y = Math.max(leftY, y + 28) + 4;

  // Divider
  doc.setDrawColor(225, 230, 228);
  doc.line(margin, y, pageW - margin, y);
  y += 7;

  // Bill To Card
  doc.setFillColor(246, 248, 247);
  doc.roundedRect(margin, y - 3, contentW, 24, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(r, g, b);
  doc.text('BILL TO', margin + 4, y + 2);

  doc.setTextColor(26, 30, 29);
  doc.setFontSize(10.5);
  const clientHeader = [invoice.client?.name, invoice.client?.company].filter(Boolean).join(' — ') || 'Valued Client';
  doc.text(clientHeader, margin + 4, y + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 100, 96);
  const clientSub = [
    invoice.client?.address,
    [invoice.client?.phone, invoice.client?.email].filter(Boolean).join(' • '),
    invoice.client?.gstin ? `Client GSTIN: ${invoice.client.gstin}` : '',
    invoice.client?.placeOfSupply ? `Place of Supply: ${invoice.client.placeOfSupply}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  const clientSplit = doc.splitTextToSize(clientSub || 'No client contact details added', contentW - 8);
  doc.text(clientSplit, margin + 4, y + 12.5);

  y += 28;

  // Table Header
  doc.setFillColor(26, 30, 29);
  doc.rect(margin, y, contentW, 8.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('#', margin + 3, y + 5.6);
  doc.text('ITEM / DESCRIPTION', margin + 10, y + 5.6);
  doc.text('QTY', margin + 114, y + 5.6, { align: 'right' });
  doc.text('RATE', margin + 144, y + 5.6, { align: 'right' });
  doc.text('AMOUNT', pageW - margin - 3, y + 5.6, { align: 'right' });
  y += 8.5;

  // Table Rows
  totals.computedItems.forEach((item, idx) => {
    const descLines = item.description ? doc.splitTextToSize(item.description, 88) : [];
    const rowH = Math.max(9, 7 + descLines.length * 3.8 + (item.hsn ? 3.5 : 0));

    if (y + rowH > pageH - 55) {
      doc.addPage();
      y = 18;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 249);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    doc.setTextColor(26, 30, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(String(idx + 1), margin + 3, y + 5.2);
    doc.text(item.name || 'Item', margin + 10, y + 5.2, { maxWidth: 88 });

    doc.setFont('helvetica', 'normal');
    doc.text(`${item.qty} ${item.unit || ''}`.trim(), margin + 114, y + 5.2, { align: 'right' });
    doc.text(pdfSafeMoney(item.rate, currency), margin + 144, y + 5.2, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(pdfSafeMoney(item.lineTotal, currency), pageW - margin - 3, y + 5.2, { align: 'right' });

    let subY = y + 9;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(105, 115, 111);
    if (descLines.length > 0) {
      doc.text(descLines, margin + 10, subY);
      subY += descLines.length * 3.6;
    }
    if (item.hsn || item.discountPct > 0) {
      const metaParts = [];
      if (item.hsn) metaParts.push(`HSN/SAC: ${item.hsn}`);
      if (item.discountPct > 0) metaParts.push(`Disc: ${item.discountPct}%`);
      doc.text(metaParts.join(' • '), margin + 10, subY);
    }

    doc.setDrawColor(232, 236, 234);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);
    y += rowH;
  });

  y += 6;
  if (y > pageH - 65) {
    doc.addPage();
    y = 18;
  }

  // Totals Block (Right) + Notes/Words (Left)
  const summaryX = pageW - margin - 74;
  let sumY = y;

  const drawSummaryRow = (label, val, bold = false, color = [55, 65, 61]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 8.8);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(label, summaryX, sumY);
    doc.text(val, pageW - margin - 2, sumY, { align: 'right' });
    sumY += bold ? 6.5 : 5;
  };

  drawSummaryRow('Subtotal', pdfSafeMoney(totals.subtotalAfterItemDiscounts, currency));
  if (totals.invoiceDiscount > 0) {
    drawSummaryRow('Discount', `- ${pdfSafeMoney(totals.invoiceDiscount, currency)}`);
  }
  if (totals.taxEnabled) {
    if (totals.taxMode === 'cgst_sgst') {
      drawSummaryRow(`CGST (${totals.cgstRate}%)`, pdfSafeMoney(totals.cgstAmount, currency));
      drawSummaryRow(`SGST (${totals.sgstRate}%)`, pdfSafeMoney(totals.sgstAmount, currency));
    } else if (totals.taxMode === 'igst') {
      drawSummaryRow(`IGST (${totals.igstRate}%)`, pdfSafeMoney(totals.igstAmount, currency));
    } else {
      drawSummaryRow(
        `${invoice.tax?.customLabel || 'Tax'} (${totals.customTaxRate}%)`,
        pdfSafeMoney(totals.customTaxAmount, currency)
      );
    }
  }
  if (totals.shipping > 0) {
    drawSummaryRow('Shipping / Extra', pdfSafeMoney(totals.shipping, currency));
  }
  if (Math.abs(totals.roundOffDelta) >= 0.005) {
    drawSummaryRow('Round Off', pdfSafeMoney(totals.roundOffDelta, currency));
  }

  doc.setFillColor(r, g, b);
  doc.roundedRect(summaryX - 3, sumY - 1, 79, 10, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('GRAND TOTAL', summaryX, sumY + 5.6);
  doc.text(pdfSafeMoney(totals.grandTotal, currency), pageW - margin - 2, sumY + 5.6, { align: 'right' });
  sumY += 13;

  if (totals.amountPaid > 0) {
    drawSummaryRow('Paid / Advance', pdfSafeMoney(totals.amountPaid, currency), false, [5, 150, 105]);
    drawSummaryRow('Balance Due', pdfSafeMoney(totals.balanceDue, currency), true, [26, 30, 29]);
  }

  // Left side: Amount in words & Bank/UPI
  let noteY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(90, 100, 96);
  doc.text('AMOUNT IN WORDS', margin, noteY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(26, 30, 29);
  const wordsSplit = doc.splitTextToSize(amountInWords(totals.grandTotal, currency), 92);
  doc.text(wordsSplit, margin, noteY + 4.5);
  noteY += 5.5 + wordsSplit.length * 4;

  if (invoice.paymentDetails?.upiId || invoice.paymentDetails?.bankName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(r, g, b);
    doc.text('PAYMENT DETAILS', margin, noteY + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(60, 70, 66);
    const payLines = [
      invoice.paymentDetails.upiId ? `UPI ID: ${invoice.paymentDetails.upiId}` : '',
      invoice.paymentDetails.bankName ? `Bank: ${invoice.paymentDetails.bankName}` : '',
      invoice.paymentDetails.accountNo ? `A/C: ${invoice.paymentDetails.accountNo}` : '',
      invoice.paymentDetails.ifsc ? `IFSC/SWIFT: ${invoice.paymentDetails.ifsc}` : '',
    ].filter(Boolean);
    doc.text(payLines, margin, noteY + 6.5);
    noteY += 8 + payLines.length * 4;
  }

  if (invoice.notes) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(90, 100, 96);
    const nSplit = doc.splitTextToSize(`Notes: ${invoice.notes}`, 92);
    doc.text(nSplit, margin, noteY + 2);
  }

  // Footer Watermark (Free tier only)
  if (!isPaidTier && watermarkText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 158, 155);
    doc.text(watermarkText, pageW / 2, pageH - 8, { align: 'center' });
  }

  return doc;
}

export function downloadDirectPDF(invoice, design, unlockedTier, watermarkText) {
  const doc = generateInvoicePdfDoc(invoice, design, unlockedTier, watermarkText);
  const filename = `${safeFileSlug(invoice.invoiceNumber || invoice.business?.name || 'invoice')}.pdf`;
  doc.save(filename);
  return filename;
}

export function buildWhatsAppShareUrl(invoice, shareUrl) {
  const totals = calculateInvoiceTotals(invoice);
  const currency = invoice.currency || 'INR';
  const biz = invoice.business?.name || 'BillMint Seller';
  const client = invoice.client?.name || invoice.client?.company || 'Customer';

  const lines = [
    `*${invoice.invoiceTitle || 'INVOICE'} #${invoice.invoiceNumber || '001'}*`,
    `From: *${biz}*`,
    `To: ${client}`,
    `Date: ${invoice.issueDate || '-'}`,
    '',
    '*Items:*',
    ...totals.computedItems.slice(0, 8).map(
      (it, i) => `${i + 1}. ${it.name || 'Item'} (${it.qty} × ${formatMoney(it.rate, currency)}) = ${formatMoney(it.lineTotal, currency)}`
    ),
  ];

  if (totals.computedItems.length > 8) {
    lines.push(`...and ${totals.computedItems.length - 8} more item(s)`);
  }

  lines.push('');
  lines.push(`Subtotal: ${formatMoney(totals.subtotalAfterItemDiscounts, currency)}`);
  if (totals.invoiceDiscount > 0) {
    lines.push(`Discount: -${formatMoney(totals.invoiceDiscount, currency)}`);
  }
  if (totals.taxEnabled) {
    if (totals.taxMode === 'cgst_sgst') {
      lines.push(`CGST (${totals.cgstRate}%): ${formatMoney(totals.cgstAmount, currency)}`);
      lines.push(`SGST (${totals.sgstRate}%): ${formatMoney(totals.sgstAmount, currency)}`);
    } else if (totals.taxMode === 'igst') {
      lines.push(`IGST (${totals.igstRate}%): ${formatMoney(totals.igstAmount, currency)}`);
    } else {
      lines.push(`${invoice.tax?.customLabel || 'Tax'} (${totals.customTaxRate}%): ${formatMoney(totals.customTaxAmount, currency)}`);
    }
  }
  if (totals.shipping > 0) {
    lines.push(`Shipping: ${formatMoney(totals.shipping, currency)}`);
  }
  lines.push(`*Grand Total: ${formatMoney(totals.grandTotal, currency)}*`);
  if (totals.amountPaid > 0 && totals.balanceDue > 0) {
    lines.push(`Paid: ${formatMoney(totals.amountPaid, currency)} | *Balance Due: ${formatMoney(totals.balanceDue, currency)}*`);
  }
  if (invoice.paymentDetails?.upiId) {
    lines.push(`UPI ID: ${invoice.paymentDetails.upiId}`);
  }
  if (shareUrl) {
    lines.push('');
    lines.push(`View & Download PDF: ${shareUrl}`);
  }

  const text = encodeURIComponent(lines.join('\n'));
  const rawPhone = (invoice.client?.phone || '').replace(/[^\d]/g, '');
  if (rawPhone.length >= 10) {
    return `https://wa.me/${rawPhone}?text=${text}`;
  }
  return `https://wa.me/?text=${text}`;
}

export async function shareInvoiceViaPhoneApps({
  invoice,
  design,
  unlockedTier,
  watermarkText,
  shareUrl,
  attachPdf = true,
}) {
  const totals = calculateInvoiceTotals(invoice);
  const totalFormatted = formatMoney(totals.grandTotal, invoice.currency || 'INR');
  const title = `${invoice.invoiceTitle || 'Invoice'} #${invoice.invoiceNumber || '001'} — ${invoice.business?.name || 'BillMint'}`;
  const text = `Invoice #${invoice.invoiceNumber || '001'} from ${invoice.business?.name || 'BillMint'} • Total: ${totalFormatted}`;

  if (typeof navigator !== 'undefined' && navigator.share) {
    if (attachPdf) {
      try {
        const doc = generateInvoicePdfDoc(invoice, design, unlockedTier, watermarkText);
        const blob = doc.output('blob');
        const filename = `${safeFileSlug(invoice.invoiceNumber || 'invoice')}.pdf`;
        const file = new File([blob], filename, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return { method: 'native-file' };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return { method: 'cancelled' };
      }
    }

    try {
      await navigator.share({ title, text, url: shareUrl });
      return { method: 'native-link' };
    } catch (err) {
      if (err && err.name === 'AbortError') return { method: 'cancelled' };
    }
  }

  if (navigator.clipboard?.writeText && shareUrl) {
    await navigator.clipboard.writeText(shareUrl);
    return { method: 'clipboard' };
  }

  return { method: 'unsupported' };
}

export function exportInvoiceJSON(invoice) {
  const blob = new Blob([JSON.stringify(invoice, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${safeFileSlug(invoice.invoiceNumber || 'invoice')}.json`);
}
