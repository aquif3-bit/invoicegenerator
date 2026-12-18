import { getEffectivePricingTiers } from '../data/templates';

export const PAYMENT_PROVIDERS = {
  UPI: 'upi',
  RAZORPAY: 'razorpay',
  STRIPE: 'stripe',
};

export function buildUpiIntentUrl({ upiId, payeeName, amountINR, note = 'BillMint Plan' }) {
  const params = new URLSearchParams({
    pa: (upiId || 'aquifali@ybl').trim(),
    pn: (payeeName || 'Aquif Ali').trim(),
    am: String(Number(amountINR || 0).toFixed(2)),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export async function processTierCheckout({
  tierId,
  provider = PAYMENT_PROVIDERS.RAZORPAY,
  mockMode = false,
  paymentConfig = {},
}) {
  const tiers = getEffectivePricingTiers(paymentConfig);
  const tier = tiers.find((t) => t.id === tierId);
  if (!tier) throw new Error('Invalid tier selected');

  if (mockMode) {
    await new Promise((r) => setTimeout(r, 600));
    return {
      success: true,
      mode: 'sandbox-mock',
      provider,
      tierId: tier.id,
      transactionId: `bm_${provider}_mock_${Math.random().toString(36).slice(2, 10)}`,
      amount: provider === PAYMENT_PROVIDERS.RAZORPAY ? `₹${tier.priceINR}` : `$${tier.priceUSD}`,
    };
  }

  if (provider === PAYMENT_PROVIDERS.RAZORPAY) {
    if (!paymentConfig.razorpayKeyId) {
      throw new Error('Add a Razorpay Key ID inside /admin -> Payment Info.');
    }
    throw new Error(
      `Ready for live Razorpay checkout (${paymentConfig.razorpayKeyId}). Connect your order endpoint to charge live payments.`
    );
  }

  if (provider === PAYMENT_PROVIDERS.STRIPE) {
    if (!paymentConfig.stripePublishableKey) {
      throw new Error('Add a Stripe Publishable Key inside /admin -> Payment Info.');
    }
    throw new Error(
      `Ready for live Stripe checkout (${paymentConfig.stripePublishableKey}). Connect your session endpoint to charge live payments.`
    );
  }

  throw new Error('Unsupported payment provider.');
}
