export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)', locale: 'en-IN', majorUnit: 'Rupees', minorUnit: 'Paise' },
  { code: 'USD', symbol: '$', label: 'USD ($)', locale: 'en-US', majorUnit: 'Dollars', minorUnit: 'Cents' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', locale: 'en-IE', majorUnit: 'Euros', minorUnit: 'Cents' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', locale: 'en-GB', majorUnit: 'Pounds', minorUnit: 'Pence' },
  { code: 'AED', symbol: 'AED ', label: 'AED', locale: 'en-AE', majorUnit: 'Dirhams', minorUnit: 'Fils' },
];

export function getCurrencyMeta(code = 'INR') {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

export function formatMoney(amount, currencyCode = 'INR') {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  const meta = getCurrencyMeta(currencyCode);
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${meta.symbol}${formatted}`;
}

export function calculateInvoiceTotals(invoice = {}) {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  let rawSubtotal = 0;
  let totalItemDiscount = 0;

  const computedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const discPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
    const baseAmount = qty * rate;
    const discountAmount = baseAmount * (discPct / 100);
    const lineTotal = Math.max(0, baseAmount - discountAmount);
    rawSubtotal += baseAmount;
    totalItemDiscount += discountAmount;
    return {
      ...item,
      qty,
      rate,
      discountPct: discPct,
      baseAmount,
      discountAmount,
      lineTotal,
    };
  });

  const subtotalAfterItemDiscounts = Math.max(0, rawSubtotal - totalItemDiscount);

  const discountType = invoice.discountType === 'flat' ? 'flat' : 'percent';
  const discountValue = Math.max(0, Number(invoice.discountValue) || 0);
  const invoiceDiscount =
    discountType === 'flat'
      ? Math.min(subtotalAfterItemDiscounts, discountValue)
      : subtotalAfterItemDiscounts * (Math.min(100, discountValue) / 100);

  const taxableAmount = Math.max(0, subtotalAfterItemDiscounts - invoiceDiscount);

  const tax = invoice.tax || {};
  const taxEnabled = Boolean(tax.enabled);
  const taxMode = tax.mode || 'cgst_sgst'; // 'cgst_sgst' | 'igst' | 'custom'
  const gstRate = Math.max(0, Number(tax.rate) || 0);

  let cgstRate = 0;
  let sgstRate = 0;
  let igstRate = 0;
  let customTaxRate = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;
  let customTaxAmount = 0;

  if (taxEnabled) {
    if (taxMode === 'cgst_sgst') {
      cgstRate = tax.cgstRate !== undefined && tax.cgstRate !== '' ? Math.max(0, Number(tax.cgstRate) || 0) : gstRate / 2;
      sgstRate = tax.sgstRate !== undefined && tax.sgstRate !== '' ? Math.max(0, Number(tax.sgstRate) || 0) : gstRate / 2;
      cgstAmount = taxableAmount * (cgstRate / 100);
      sgstAmount = taxableAmount * (sgstRate / 100);
    } else if (taxMode === 'igst') {
      igstRate = gstRate;
      igstAmount = taxableAmount * (igstRate / 100);
    } else {
      customTaxRate = gstRate;
      customTaxAmount = taxableAmount * (customTaxRate / 100);
    }
  }

  const totalTax = cgstAmount + sgstAmount + igstAmount + customTaxAmount;
  const shipping = Math.max(0, Number(invoice.shipping) || 0);
  const preRoundTotal = taxableAmount + totalTax + shipping;

  const roundOffEnabled = Boolean(invoice.roundOffEnabled);
  const grandTotal = roundOffEnabled ? Math.round(preRoundTotal) : preRoundTotal;
  const roundOffDelta = grandTotal - preRoundTotal;

  const amountPaid = Math.max(0, Number(invoice.amountPaid) || 0);
  const balanceDue = Math.max(0, grandTotal - amountPaid);

  let derivedStatus = invoice.paymentStatus || 'unpaid';
  if (grandTotal > 0 && amountPaid >= grandTotal) {
    derivedStatus = 'paid';
  } else if (amountPaid > 0 && amountPaid < grandTotal) {
    derivedStatus = 'partial';
  }

  return {
    computedItems,
    rawSubtotal,
    totalItemDiscount,
    subtotalAfterItemDiscounts,
    invoiceDiscount,
    taxableAmount,
    taxEnabled,
    taxMode,
    effectiveTaxRate: cgstRate + sgstRate + igstRate + customTaxRate,
    cgstRate,
    sgstRate,
    igstRate,
    customTaxRate,
    cgstAmount,
    sgstAmount,
    igstAmount,
    customTaxAmount,
    totalTax,
    shipping,
    preRoundTotal,
    roundOffDelta,
    grandTotal,
    amountPaid,
    balanceDue,
    derivedStatus,
  };
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n) {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function threeDigitsToWords(n) {
  if (n === 0) return '';
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function indianIntegerToWords(num) {
  if (num === 0) return 'Zero';
  let n = Math.floor(num);
  const parts = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(`${indianIntegerToWords(crore)} Crore`);

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);

  if (n > 0) parts.push(threeDigitsToWords(n));

  return parts.join(' ').trim();
}

function westernIntegerToWords(num) {
  if (num === 0) return 'Zero';
  let n = Math.floor(num);
  const scales = ['', 'Thousand', 'Million', 'Billion'];
  const parts = [];
  let idx = 0;
  while (n > 0 && idx < scales.length) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const w = threeDigitsToWords(chunk);
      parts.unshift(scales[idx] ? `${w} ${scales[idx]}` : w);
    }
    n = Math.floor(n / 1000);
    idx++;
  }
  return parts.join(' ').trim();
}

export function amountInWords(amount, currencyCode = 'INR') {
  const safe = Math.max(0, Number(amount) || 0);
  const meta = getCurrencyMeta(currencyCode);
  const whole = Math.floor(safe);
  const fraction = Math.round((safe - whole) * 100);
  const wholeWords = currencyCode === 'INR' ? indianIntegerToWords(whole) : westernIntegerToWords(whole);

  if (fraction > 0) {
    const fracWords = twoDigitsToWords(fraction);
    return `${meta.majorUnit} ${wholeWords} and ${fracWords} ${meta.minorUnit} Only`;
  }
  return `${meta.majorUnit} ${wholeWords} Only`;
}
