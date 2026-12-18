const ADMIN_STORAGE_KEY = 'billmint_admin_config_v1';

export const DEFAULT_ADMIN_CONFIG = {
  credentials: {
    username: 'admin',
    password: 'admin',
  },
  site: {
    appName: 'BillMint',
    tagline: 'Instant GST Invoice & Bill Generator • Phone-Ready',
    heroBadge: 'Mobile-First GST & Non-GST Invoice Builder • Freshly Minted',
    watermarkText: 'Minted with BillMint • billmint.app',
    supportWhatsapp: '+919742282067',
    supportEmail: 'aquif3@gmail.com',
  },
  payment: {
    merchantName: 'Aquif Ali',
    upiId: 'aquifali@ybl',
    upiPayeeName: 'Aquif Ali',
    upiQrImage: '/upi-qr.jpg',
    razorpayKeyId: '',
    stripePublishableKey: '',
    enableUpiDirect: true,
    enableRazorpay: false,
    enableStripe: false,
    mockModeDefault: false,
    tierOverrides: {
      free: { name: 'Free Starter', priceINR: 0, priceUSD: 0, badge: 'Free Forever' },
      pro: { name: 'Mint Pro', priceINR: 149, priceUSD: 4, badge: 'Logo + No Watermark' },
      business: { name: 'Business Suite', priceINR: 399, priceUSD: 9, badge: 'UPI QR + Stamp' },
      agency: { name: 'Agency Unlimited', priceINR: 799, priceUSD: 19, badge: 'All 28 Themes' },
    },
  },
  templateOverrides: {},
  customTemplates: [],
  notifications: [
    {
      id: 'notif-welcome',
      title: 'Welcome to BillMint Studio',
      body: 'Auto-calculate GST, CGST & SGST, share bills on WhatsApp, or save as a phone app.',
      sentAt: new Date().toISOString(),
      badge: 'New',
    },
  ],
};

export function loadAdminConfig() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw);
    const mergedPayment = {
      ...DEFAULT_ADMIN_CONFIG.payment,
      ...(parsed.payment || {}),
      tierOverrides: {
        ...DEFAULT_ADMIN_CONFIG.payment.tierOverrides,
        ...(parsed.payment?.tierOverrides || {}),
      },
    };
    if (!parsed.payment?.upiQrImage) {
      mergedPayment.upiQrImage = '/upi-qr.jpg';
    }
    return {
      ...DEFAULT_ADMIN_CONFIG,
      ...parsed,
      credentials: { ...DEFAULT_ADMIN_CONFIG.credentials, ...(parsed.credentials || {}) },
      site: { ...DEFAULT_ADMIN_CONFIG.site, ...(parsed.site || {}) },
      payment: mergedPayment,
      templateOverrides: { ...(parsed.templateOverrides || {}) },
      customTemplates: Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : DEFAULT_ADMIN_CONFIG.notifications,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export function saveAdminConfig(config) {
  try {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('Could not save admin config:', err);
  }
}

export function resetAdminConfig() {
  saveAdminConfig(DEFAULT_ADMIN_CONFIG);
  return DEFAULT_ADMIN_CONFIG;
}

export async function dispatchPushNotification({ title, body, badge = 'Announcement' }) {
  const record = {
    id: `notif-${Date.now()}`,
    title: title.trim() || 'BillMint Update',
    body: body.trim() || 'New invoice templates and GST features are live!',
    badge: badge.trim() || 'Update',
    sentAt: new Date().toISOString(),
  };

  let browserDelivered = false;
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission();
      }
      if (perm === 'granted') {
        new Notification(record.title, {
          body: record.body,
          icon: '/icon.svg',
          badge: '/icon.svg',
        });
        browserDelivered = true;
      }
    } catch {
      // Fallback gracefully to in-app toast
    }
  }

  return { record, browserDelivered };
}
