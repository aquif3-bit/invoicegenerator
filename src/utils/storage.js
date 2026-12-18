const KEYS = {
  ACTIVE_INVOICE: 'billmint_active_invoice_v1',
  DESIGN: 'billmint_design_v1',
  TIER: 'billmint_unlocked_tier_v1',
  SAVED_INVOICES: 'billmint_saved_invoices_v1',
  BUSINESS_PROFILE: 'billmint_business_profile_v1',
  SAVED_CLIENTS: 'billmint_saved_clients_v1',
};

function safeRead(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveInvoice() {
  return safeRead(KEYS.ACTIVE_INVOICE, null);
}

export function saveActiveInvoice(invoice) {
  return safeWrite(KEYS.ACTIVE_INVOICE, invoice);
}

export function loadDesignSettings() {
  return safeRead(KEYS.DESIGN, null);
}

export function saveDesignSettings(design) {
  return safeWrite(KEYS.DESIGN, design);
}

export function loadUnlockedTier() {
  try {
    return localStorage.getItem(KEYS.TIER) || 'free';
  } catch {
    return 'free';
  }
}

export function saveUnlockedTier(tier) {
  try {
    localStorage.setItem(KEYS.TIER, tier);
  } catch {
    // ignore
  }
}

export function loadSavedInvoices() {
  return safeRead(KEYS.SAVED_INVOICES, []);
}

export function saveInvoiceRecord(record) {
  const existing = loadSavedInvoices();
  const next = [record, ...existing.filter((item) => item.id !== record.id)].slice(0, 50);
  safeWrite(KEYS.SAVED_INVOICES, next);
  return next;
}

export function deleteInvoiceRecord(id) {
  const existing = loadSavedInvoices();
  const next = existing.filter((item) => item.id !== id);
  safeWrite(KEYS.SAVED_INVOICES, next);
  return next;
}

export function loadSavedBusinessProfile() {
  return safeRead(KEYS.BUSINESS_PROFILE, null);
}

export function saveBusinessProfile(business) {
  return safeWrite(KEYS.BUSINESS_PROFILE, business);
}

export function loadSavedClients() {
  return safeRead(KEYS.SAVED_CLIENTS, []);
}

export function saveClientPreset(client) {
  if (!client || (!client.name && !client.company)) return loadSavedClients();
  const existing = loadSavedClients();
  const id = client.id || `cli-${Date.now()}`;
  const entry = { ...client, id };
  const next = [
    entry,
    ...existing.filter(
      (c) => c.id !== id && !(c.name === client.name && c.phone === client.phone)
    ),
  ].slice(0, 30);
  safeWrite(KEYS.SAVED_CLIENTS, next);
  return next;
}

export function deleteClientPreset(id) {
  const next = loadSavedClients().filter((c) => c.id !== id);
  safeWrite(KEYS.SAVED_CLIENTS, next);
  return next;
}
