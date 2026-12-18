import React, { useState, useMemo, useRef } from 'react';
import {
  Lock,
  LogOut,
  ArrowLeft,
  LayoutTemplate,
  CreditCard,
  Bell,
  Settings,
  Check,
  Search,
  Send,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { TEMPLATES, TIER_LABELS } from '../data/templates';
import { dispatchPushNotification, resetAdminConfig } from '../utils/adminConfig';

export default function AdminPanel({
  adminConfig,
  onUpdateAdminConfig,
  onExitAdmin,
  onTriggerInAppPush,
}) {
  const [isAuthed, setIsAuthed] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('payment');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');

  const [pushTitle, setPushTitle] = useState('New Pro Invoice Designs Live!');
  const [pushBody, setPushBody] = useState('Upload your logo and embed live UPI payment QR codes.');
  const [pushBadge, setPushBadge] = useState('New');
  const [pushStatus, setPushStatus] = useState('');

  const [newUsername, setNewUsername] = useState(adminConfig.credentials.username);
  const [newPassword, setNewPassword] = useState(adminConfig.credentials.password);
  const [saveToast, setSaveToast] = useState('');
  const qrFileInputRef = useRef(null);

  const flashToast = (msg) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 2500);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (
      loginUser.trim() === adminConfig.credentials.username &&
      loginPass === adminConfig.credentials.password
    ) {
      setIsAuthed(true);
      setLoginError('');
    } else {
      setLoginError('Invalid admin username or password (default: admin / admin).');
    }
  };

  const updatePaymentField = (field, value) => {
    onUpdateAdminConfig({
      ...adminConfig,
      payment: { ...adminConfig.payment, [field]: value },
    });
  };

  const updateTierPricing = (tierId, field, value) => {
    const cur = adminConfig.payment.tierOverrides?.[tierId] || {};
    onUpdateAdminConfig({
      ...adminConfig,
      payment: {
        ...adminConfig.payment,
        tierOverrides: {
          ...adminConfig.payment.tierOverrides,
          [tierId]: { ...cur, [field]: value },
        },
      },
    });
  };

  const handleUpiQrUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updatePaymentField('upiQrImage', String(reader.result || ''));
      flashToast('UPI QR image updated!');
    };
    reader.readAsDataURL(file);
  };

  const setTemplateTier = (id, tier) => {
    const cur = adminConfig.templateOverrides?.[id] || {};
    onUpdateAdminConfig({
      ...adminConfig,
      templateOverrides: {
        ...adminConfig.templateOverrides,
        [id]: { ...cur, tier },
      },
    });
    flashToast(`Updated template tier to ${TIER_LABELS[tier]}.`);
  };

  const filteredTemplates = useMemo(() => {
    return TEMPLATES.filter((t) => {
      const effTier = adminConfig.templateOverrides?.[t.id]?.tier || t.tier;
      const matchesTier = tierFilter === 'all' || effTier === tierFilter;
      const matchesQ =
        !searchQuery.trim() ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTier && matchesQ;
    });
  }, [adminConfig.templateOverrides, tierFilter, searchQuery]);

  if (!isAuthed) {
    return (
      <div className="min-h-screen clay-canvas flex items-center justify-center p-4">
        <div className="clay-card rounded-[34px] max-w-md w-full p-6 space-y-5 animate-clay-emerge">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl clay-coral-btn flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-[#1a1e1d]">BillMint Admin</h1>
                <p className="text-[11px] text-[#69736f]">Pricing, UPI QR & Templates</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="clay-btn px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> App
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            {loginError && (
              <div className="clay-inset rounded-2xl p-3 text-xs font-bold text-rose-600">{loginError}</div>
            )}
            <input
              type="text"
              value={loginUser}
              onChange={(e) => setLoginUser(e.target.value)}
              placeholder="Username (default: admin)"
              className="clay-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
            <input
              type="password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="Password (default: admin)"
              className="clay-input w-full px-4 py-2.5 rounded-2xl text-sm"
            />
            <button type="submit" className="clay-coral-btn w-full py-3 rounded-full text-sm font-bold cursor-pointer">
              Sign In to Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen clay-canvas text-[#1a1e1d] p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <header className="clay-card rounded-full px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#ff572f]" />
            <span className="font-display font-extrabold text-sm sm:text-base">BillMint Control Panel</span>
          </div>
          <div className="flex items-center gap-2">
            {saveToast && (
              <span className="clay-inset px-3 py-1 rounded-full text-[11px] font-bold text-emerald-700 hidden sm:inline-flex items-center gap-1">
                <Check className="w-3 h-3" /> {saveToast}
              </span>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="clay-btn px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to App
            </button>
            <button
              type="button"
              onClick={() => setIsAuthed(false)}
              className="clay-dark-well text-white px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Lock
            </button>
          </div>
        </header>

        <div className="clay-inset p-1.5 rounded-full grid grid-cols-4 gap-1.5 max-w-2xl">
          {[
            { id: 'payment', label: 'UPI & Pricing', icon: CreditCard },
            { id: 'templates', label: 'Templates', icon: LayoutTemplate },
            { id: 'push', label: 'Announcements', icon: Bell },
            { id: 'settings', label: 'Site & Login', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === t.id ? 'clay-coral-btn' : 'text-[#4e5854]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'payment' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="clay-card rounded-[28px] p-5 space-y-4">
              <h2 className="font-display text-base font-extrabold">UPI Payment Settings</h2>
              <div className="space-y-3">
                <input
                  type="text"
                  value={adminConfig.payment.merchantName}
                  onChange={(e) => updatePaymentField('merchantName', e.target.value)}
                  placeholder="Merchant Name"
                  className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
                />
                <input
                  type="text"
                  value={adminConfig.payment.upiId}
                  onChange={(e) => updatePaymentField('upiId', e.target.value)}
                  placeholder="UPI ID (e.g., aquifali@ybl)"
                  className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs font-mono"
                />
                <div className="flex items-center gap-4">
                  {adminConfig.payment.upiQrImage && (
                    <img
                      src={adminConfig.payment.upiQrImage}
                      alt="Current UPI QR"
                      className="w-24 h-24 rounded-2xl object-contain bg-white p-1 border"
                    />
                  )}
                  <div className="space-y-2">
                    <input
                      ref={qrFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUpiQrUpload(e.target.files?.[0])}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => qrFileInputRef.current?.click()}
                      className="clay-coral-btn px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Change UPI QR Image
                    </button>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(adminConfig.payment.mockModeDefault)}
                        onChange={(e) => updatePaymentField('mockModeDefault', e.target.checked)}
                        className="accent-[#ff572f]"
                      />
                      Enable Sandbox Mock Mode (Skip UTR)
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="clay-card rounded-[28px] p-5 space-y-3">
              <h2 className="font-display text-base font-extrabold">Tier Pricing (INR / USD)</h2>
              {['pro', 'business', 'agency'].map((tid) => {
                const ov = adminConfig.payment.tierOverrides?.[tid] || {};
                return (
                  <div key={tid} className="clay-inset rounded-2xl p-3 grid grid-cols-3 gap-2 items-center">
                    <input
                      type="text"
                      value={ov.name || tid}
                      onChange={(e) => updateTierPricing(tid, 'name', e.target.value)}
                      className="clay-input px-2.5 py-1.5 rounded-xl text-xs font-bold"
                    />
                    <input
                      type="number"
                      value={ov.priceINR ?? 0}
                      onChange={(e) => updateTierPricing(tid, 'priceINR', Number(e.target.value))}
                      className="clay-input px-2.5 py-1.5 rounded-xl text-xs font-bold"
                      placeholder="INR"
                    />
                    <input
                      type="number"
                      value={ov.priceUSD ?? 0}
                      onChange={(e) => updateTierPricing(tid, 'priceUSD', Number(e.target.value))}
                      className="clay-input px-2.5 py-1.5 rounded-xl text-xs font-bold"
                      placeholder="USD"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="clay-card rounded-[28px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[#69736f] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates..."
                  className="clay-input w-full pl-9 pr-4 py-2 rounded-full text-xs"
                />
              </div>
              <div className="flex gap-1.5">
                {['all', 'free', 'pro', 'business', 'agency'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTierFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      tierFilter === f ? 'clay-coral-btn' : 'clay-btn'
                    }`}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTemplates.map((tpl) => {
                const effTier = adminConfig.templateOverrides?.[tpl.id]?.tier || tpl.tier;
                return (
                  <div key={tpl.id} className="clay-inset rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold truncate">{tpl.name}</p>
                      <select
                        value={effTier}
                        onChange={(e) => setTemplateTier(tpl.id, e.target.value)}
                        className="clay-input px-2 py-1 rounded-xl text-[11px] font-bold"
                      >
                        <option value="free">Free</option>
                        <option value="pro">Mint Pro</option>
                        <option value="business">Business</option>
                        <option value="agency">Agency</option>
                      </select>
                    </div>
                    <p className="text-[11px] text-[#69736f] line-clamp-2">{tpl.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'push' && (
          <div className="clay-card rounded-[28px] p-5 max-w-xl space-y-3">
            <h2 className="font-display text-base font-extrabold">Send Announcement Banner</h2>
            {pushStatus && <p className="text-xs font-bold text-emerald-700">{pushStatus}</p>}
            <input
              type="text"
              value={pushTitle}
              onChange={(e) => setPushTitle(e.target.value)}
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-xs"
            />
            <textarea
              rows={3}
              value={pushBody}
              onChange={(e) => setPushBody(e.target.value)}
              className="clay-input w-full p-3 rounded-2xl text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                const { record } = await dispatchPushNotification({
                  title: pushTitle,
                  body: pushBody,
                  badge: pushBadge,
                });
                onTriggerInAppPush(record);
                setPushStatus('Announcement pushed!');
              }}
              className="clay-coral-btn px-5 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Broadcast Notice
            </button>
          </div>
        )}

        {tab === 'settings' && (
          <div className="clay-card rounded-[28px] p-5 max-w-xl space-y-3">
            <h2 className="font-display text-base font-extrabold">Admin Credentials & Reset</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="clay-input px-3.5 py-2 rounded-2xl text-xs"
                placeholder="Username"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="clay-input px-3.5 py-2 rounded-2xl text-xs"
                placeholder="Password"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateAdminConfig({
                    ...adminConfig,
                    credentials: { username: newUsername, password: newPassword },
                  });
                  flashToast('Credentials saved!');
                }}
                className="clay-coral-btn px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Save Credentials
              </button>
              <button
                type="button"
                onClick={() => {
                  const fresh = resetAdminConfig();
                  onUpdateAdminConfig(fresh);
                  flashToast('Reset to defaults');
                }}
                className="clay-btn px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
