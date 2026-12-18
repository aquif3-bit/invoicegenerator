import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Receipt,
  PenLine,
  LayoutTemplate,
  Palette,
  Share2,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize,
  Crown,
  Home,
  Cloud,
  Bell,
  X,
  FileText,
  Smartphone,
  Percent,
  Sparkles,
  MessageCircle,
  Printer,
} from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen';
import EditorPanel from './components/EditorPanel';
import TemplateGallery from './components/TemplateGallery';
import DesignControls from './components/DesignControls';
import InvoiceRenderer from './components/InvoiceRenderer';
import ShareModal from './components/ShareModal';
import PricingModal from './components/PricingModal';
import AdminPanel from './components/AdminPanel';
import InstallShortcutModal from './components/InstallShortcutModal';
import { TEMPLATES, TIER_LEVEL, getEffectiveTemplates } from './data/templates';
import { EMPTY_INVOICE, FREE_SAMPLES } from './data/sampleInvoices';
import { calculateInvoiceTotals, formatMoney } from './utils/invoiceMath';
import {
  loadActiveInvoice,
  saveActiveInvoice,
  loadDesignSettings,
  saveDesignSettings,
  loadUnlockedTier,
  saveUnlockedTier,
  loadSavedInvoices,
  saveInvoiceRecord,
  deleteInvoiceRecord,
  loadSavedBusinessProfile,
  saveBusinessProfile,
  loadSavedClients,
  saveClientPreset,
  deleteClientPreset,
} from './utils/storage';
import { loadAdminConfig, saveAdminConfig } from './utils/adminConfig';
import {
  parseSharedInvoiceFromHash,
  downloadDirectPDF,
  exportPrintablePDF,
  buildWhatsAppShareUrl,
  buildShareableInvoiceUrl,
} from './utils/shareAndExport';
import { useAnimatedNumber } from './utils/useAnimatedNumber';

export default function App() {
  const sharedPayload = useMemo(() => parseSharedInvoiceFromHash(), []);
  const initialSaved = useMemo(() => loadActiveInvoice(), []);
  const initialBizProfile = useMemo(() => loadSavedBusinessProfile(), []);

  const [adminConfig, setAdminConfig] = useState(() => loadAdminConfig());
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/admin' || window.location.hash === '#/admin';
  });

  const [isSharedView, setIsSharedView] = useState(() => Boolean(sharedPayload));
  const [screen, setScreen] = useState('welcome'); // 'welcome' | 'workspace'
  const [invoice, setInvoice] = useState(() => {
    if (sharedPayload?.invoice) return sharedPayload.invoice;
    if (initialSaved) return initialSaved;
    return FREE_SAMPLES[0].data;
  });

  const [activeTab, setActiveTab] = useState('edit'); // Desktop: 'edit' | 'templates' | 'design'
  const [mobileTab, setMobileTab] = useState('edit'); // Mobile: 'edit' | 'templates' | 'preview' | 'design'
  const [design, setDesign] = useState(
    () =>
      sharedPayload?.design ||
      loadDesignSettings() || {
        templateId: 'gst-standard',
        fontFamily: 'Inter',
        accentColor: '#ff572f',
        fontSize: 10.5,
        lineSpacing: 1.45,
        marginPreset: 'standard',
        pageSize: 'A4',
      }
  );
  const [unlockedTier, setUnlockedTier] = useState(() => loadUnlockedTier() || 'free');
  const [savedInvoices, setSavedInvoices] = useState(() => loadSavedInvoices());
  const [savedClients, setSavedClients] = useState(() => loadSavedClients());

  // Zoom & Responsive Fit
  const [zoomMode, setZoomMode] = useState('fit');
  const [fitScale, setFitScale] = useState(0.65);
  const [mobileScale, setMobileScale] = useState(0.45);
  const [pinchStartDist, setPinchStartDist] = useState(null);
  const [pinchStartScale, setPinchStartScale] = useState(0.45);

  const desktopPreviewRef = useRef(null);
  const mobilePreviewRef = useRef(null);

  // Modals & PWA Shortcut
  const [pricingOpen, setPricingOpen] = useState(false);
  const [highlightTier, setHighlightTier] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [activePushBanner, setActivePushBanner] = useState(null);

  // Watery ripple wave on live preview update
  const [typingWaveKey, setTypingWaveKey] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setTypingWaveKey((k) => k + 1);
  }, [invoice, design]);

  // Listen to browser URL changes for /admin or #bill=
  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(window.location.pathname === '/admin' || window.location.hash === '#/admin');
      const shared = parseSharedInvoiceFromHash();
      if (shared?.invoice) {
        setInvoice(shared.invoice);
        if (shared.design) setDesign(shared.design);
        setIsSharedView(true);
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Capture PWA beforeinstallprompt for 1-tap Phone App install
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleUpdateAdminConfig = (nextConfig) => {
    setAdminConfig(nextConfig);
    saveAdminConfig(nextConfig);
  };

  const effectiveTemplates = useMemo(
    () => getEffectiveTemplates(adminConfig.templateOverrides, adminConfig.customTemplates),
    [adminConfig.templateOverrides, adminConfig.customTemplates]
  );

  const activeTemplate = useMemo(() => {
    return effectiveTemplates.find((t) => t.id === design.templateId) || effectiveTemplates[0] || TEMPLATES[0];
  }, [effectiveTemplates, design.templateId]);

  const effectiveTemplate = useMemo(() => {
    if (isSharedView) return activeTemplate;
    const userLevel = TIER_LEVEL[unlockedTier] ?? 0;
    const tplLevel = TIER_LEVEL[activeTemplate.tier] ?? 0;
    if (userLevel < tplLevel) {
      return effectiveTemplates.find((t) => t.tier === 'free') || effectiveTemplates[0] || TEMPLATES[0];
    }
    return activeTemplate;
  }, [activeTemplate, unlockedTier, effectiveTemplates, isSharedView]);

  // Auto-save active invoice locally
  useEffect(() => {
    if (isSharedView) return;
    const timer = setTimeout(() => {
      saveActiveInvoice(invoice);
    }, 200);
    return () => clearTimeout(timer);
  }, [invoice, isSharedView]);

  useEffect(() => {
    if (!isSharedView) saveDesignSettings(design);
  }, [design, isSharedView]);

  useEffect(() => {
    saveUnlockedTier(unlockedTier);
  }, [unlockedTier]);

  useEffect(() => {
    const sheetWidth = design.pageSize === 'Letter' ? 816 : 794;
    const updateScales = () => {
      if (desktopPreviewRef.current) {
        const w = desktopPreviewRef.current.clientWidth - 40;
        if (w > 100) setFitScale(Math.min(1, Math.max(0.35, w / sheetWidth)));
      }
      if (mobilePreviewRef.current) {
        const w = mobilePreviewRef.current.clientWidth - 20;
        if (w > 100) setMobileScale(Math.min(1, Math.max(0.32, w / sheetWidth)));
      }
    };
    updateScales();
    const ro = new ResizeObserver(updateScales);
    if (desktopPreviewRef.current) ro.observe(desktopPreviewRef.current);
    if (mobilePreviewRef.current) ro.observe(mobilePreviewRef.current);
    window.addEventListener('resize', updateScales);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScales);
    };
  }, [screen, activeTab, mobileTab, design.pageSize, isAdminRoute, isSharedView]);

  const totals = useMemo(() => calculateInvoiceTotals(invoice), [invoice]);
  const animatedGrandTotal = useAnimatedNumber(totals.grandTotal, 380);

  const handleStartBlank = () => {
    const fresh = JSON.parse(JSON.stringify(EMPTY_INVOICE));
    if (initialBizProfile) {
      fresh.business = { ...fresh.business, ...initialBizProfile };
    }
    setInvoice(fresh);
    setScreen('workspace');
    setActiveTab('edit');
    setMobileTab('edit');
  };

  const handleLoadSample = (sample) => {
    const cloned = JSON.parse(JSON.stringify(sample.data));
    setInvoice(cloned);
    if (sample.templateId) {
      const tpl = effectiveTemplates.find((t) => t.id === sample.templateId);
      if (tpl) {
        setDesign((prev) => ({
          ...prev,
          templateId: tpl.id,
          accentColor: tpl.defaultAccent,
          fontFamily: tpl.defaultFont,
        }));
      }
    }
    setScreen('workspace');
    setActiveTab('edit');
    setMobileTab('edit');
  };

  const handleSelectTemplate = (tpl) => {
    setDesign((prev) => ({
      ...prev,
      templateId: tpl.id,
      accentColor: tpl.defaultAccent,
      fontFamily: tpl.defaultFont,
    }));
  };

  const handleOpenPricing = (tierId = null) => {
    setHighlightTier(tierId);
    setPricingOpen(true);
  };

  const handleSaveToLedger = () => {
    const record = {
      ...invoice,
      id: `bill-${Date.now()}`,
      grandTotal: totals.grandTotal,
      savedAt: new Date().toISOString(),
    };
    setSavedInvoices(saveInvoiceRecord(record));
  };

  const handleTriggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setInstallModalOpen(false);
  };

  const handleExitAdmin = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  const currentDesktopScale = zoomMode === 'fit' ? fitScale : zoomMode;
  const sheetHeight = design.pageSize === 'Letter' ? 1056 : 1123;
  const sheetWidth = design.pageSize === 'Letter' ? 816 : 794;

  const onTouchStartPinch = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      setPinchStartDist(Math.hypot(dx, dy));
      setPinchStartScale(mobileScale);
    }
  };
  const onTouchMovePinch = (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      setMobileScale(Math.min(1.25, Math.max(0.3, pinchStartScale * (dist / pinchStartDist))));
    }
  };
  const onTouchEndPinch = () => setPinchStartDist(null);

  // ================= /admin SECRET ROUTE =================
  if (isAdminRoute) {
    return (
      <AdminPanel
        adminConfig={adminConfig}
        onUpdateAdminConfig={handleUpdateAdminConfig}
        onExitAdmin={handleExitAdmin}
        onTriggerInAppPush={(record) => setActivePushBanner(record)}
      />
    );
  }

  // ================= CLIENT SHARED INVOICE LINK VIEW (#bill=...) =================
  if (isSharedView) {
    const shareUrl = buildShareableInvoiceUrl(invoice, design, sharedPayload?.tier || 'free');
    return (
      <>
        <div className="print-only-container">
          <InvoiceRenderer
            invoice={invoice}
            template={effectiveTemplate}
            design={design}
            unlockedTier={sharedPayload?.tier || 'free'}
            watermarkText={adminConfig.site.watermarkText}
          />
        </div>
        <div className="no-print min-h-screen clay-canvas py-5 px-3 sm:px-6 flex flex-col items-center gap-4">
          <header className="max-w-4xl w-full clay-card rounded-full px-4 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full clay-coral-btn flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-sm text-[#1a1e1d] truncate">
                Invoice #{invoice.invoiceNumber} • {invoice.business?.name || 'BillMint'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadDirectPDF(
                    invoice,
                    design,
                    sharedPayload?.tier || 'free',
                    adminConfig.site.watermarkText
                  )
                }
                className="clay-coral-btn px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => exportPrintablePDF(design.pageSize)}
                className="clay-btn px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                type="button"
                onClick={() => {
                  window.open(buildWhatsAppShareUrl(invoice, shareUrl), '_blank', 'noopener,noreferrer');
                }}
                className="clay-btn px-3 py-1.5 rounded-full text-xs font-bold hidden sm:inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={() => {
                  window.history.replaceState({}, '', '/');
                  setIsSharedView(false);
                  setScreen('welcome');
                }}
                className="clay-dark-well text-white px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ff8559]" /> Create Bill
              </button>
            </div>
          </header>

          <div className="w-full max-w-[820px] overflow-x-auto pb-8 flex justify-center">
            <div className="shadow-2xl rounded-sm overflow-hidden origin-top scale-[0.44] sm:scale-[0.78] md:scale-100">
              <InvoiceRenderer
                invoice={invoice}
                template={effectiveTemplate}
                design={design}
                unlockedTier={sharedPayload?.tier || 'free'}
                watermarkText={adminConfig.site.watermarkText}
              />
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* ================= PRINT-ONLY VECTOR PDF TARGET ================= */}
      <div className="print-only-container">
        <InvoiceRenderer
          invoice={invoice}
          template={effectiveTemplate}
          design={design}
          unlockedTier={unlockedTier}
          watermarkText={adminConfig.site.watermarkText}
        />
      </div>

      {/* ================= LIVE PUSH NOTIFICATION TOAST ================= */}
      {activePushBanner && (
        <div className="no-print fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 clay-dark-well text-white rounded-[26px] p-4 shadow-2xl animate-clay-emerge flex items-start gap-3">
          <div className="w-9 h-9 rounded-full clay-coral-btn flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/15 text-[#ff8559]">
                {activePushBanner.badge}
              </span>
              <p className="font-bold text-xs truncate">{activePushBanner.title}</p>
            </div>
            <p className="text-xs text-white/75 mt-1 leading-snug">{activePushBanner.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setActivePushBanner(null)}
            className="text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= APP CHROME ================= */}
      <div className="no-print">
        {screen === 'welcome' && (
          <WelcomeScreen
            onStartBlank={handleStartBlank}
            onLoadSample={handleLoadSample}
            onContinueSaved={() => setScreen('workspace')}
            hasSavedInvoice={Boolean(initialSaved && (initialSaved.business?.name || initialSaved.items?.some((it) => it.name)))}
            savedInvoiceLabel={
              initialSaved?.invoiceNumber
                ? `${initialSaved.invoiceNumber} • ${initialSaved.client?.name || initialSaved.business?.name || 'Draft'}`
                : ''
            }
            onOpenPricing={handleOpenPricing}
            onOpenTemplates={() => {
              setScreen('workspace');
              setActiveTab('templates');
              setMobileTab('templates');
            }}
            onOpenInstallShortcut={() => setInstallModalOpen(true)}
            unlockedTier={unlockedTier}
            templateCount={effectiveTemplates.length}
            currentTotal={totals.grandTotal}
            currentCurrency={invoice.currency || 'INR'}
            taxEnabled={totals.taxEnabled}
            onToggleTaxMode={() =>
              setInvoice((prev) => ({
                ...prev,
                tax: { ...(prev.tax || {}), enabled: !totals.taxEnabled },
              }))
            }
            siteConfig={adminConfig.site}
          />
        )}

        {screen === 'workspace' && (
          <div className="min-h-screen clay-canvas text-[#1a1e1d] flex flex-col">
            {/* Top Tactile Header */}
            <header className="px-2.5 sm:px-5 pt-3 pb-2 sticky top-0 z-30 clay-canvas/95 backdrop-blur-md">
              <div className="max-w-[1600px] mx-auto clay-card rounded-full px-2 sm:px-5 h-14 flex items-center justify-between gap-1.5 sm:gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setScreen('welcome')}
                    className="clay-btn w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#1a1e1d] cursor-pointer shrink-0"
                    title="Back to Home"
                  >
                    <Home className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full clay-coral-btn flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 truncate hidden min-[480px]:block">
                      <span className="font-display font-extrabold text-sm sm:text-base text-[#1a1e1d] truncate">
                        {adminConfig.site.appName.slice(0, 4)}
                        <span className="text-[#ff572f]">{adminConfig.site.appName.slice(4)}</span>
                      </span>
                      <span className="hidden md:inline-flex items-center gap-1 ml-2.5 clay-inset text-[11px] font-bold text-[#69736f] px-2.5 py-0.5 rounded-full">
                        <Cloud className="w-3 h-3 text-[#ff572f]" /> Auto-saved
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  {/* Quick GST Opt-In / Opt-Out Pill + Live Total */}
                  <button
                    type="button"
                    onClick={() =>
                      setInvoice((prev) => ({
                        ...prev,
                        tax: { ...(prev.tax || {}), enabled: !totals.taxEnabled },
                      }))
                    }
                    title="Click to Opt-In or Opt-Out of GST"
                    className="clay-btn score-ripple inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-full text-[#1a1e1d] cursor-pointer shrink-0"
                  >
                    <Percent className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${totals.taxEnabled ? 'text-[#ff572f]' : 'text-[#69736f]'}`} />
                    <span className="text-[11px] sm:text-xs font-extrabold tabular-nums">
                      {formatMoney(animatedGrandTotal, invoice.currency || 'INR')}
                    </span>
                    <span
                      className={`hidden md:inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold text-white ${
                        totals.taxEnabled ? 'bg-emerald-600' : 'bg-[#69736f]'
                      }`}
                    >
                      {totals.taxEnabled ? 'GST ON' : 'NO TAX'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInstallModalOpen(true)}
                    title="Save as Phone App"
                    className="clay-btn w-8 h-8 rounded-full hidden sm:flex items-center justify-center text-[#1a1e1d] cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#ff572f]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenPricing()}
                    className="clay-btn inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full text-[#1a1e1d] text-xs font-bold cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#ff572f]" />
                    <span className="hidden sm:inline">{unlockedTier.toUpperCase()}</span>
                  </button>

                  {/* Primary Share / Export CTA */}
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="clay-coral-btn inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="hidden min-[380px]:inline">Share</span>
                    <span className="hidden sm:inline">/ PDF</span>
                  </button>
                </div>
              </div>
            </header>

            {/* ================= DESKTOP SPLIT-SCREEN WORKSPACE ================= */}
            <div className="hidden lg:flex flex-1 max-w-[1600px] w-full mx-auto px-5 pb-5 gap-5">
              <div className="w-[45%] xl:w-[43%] flex flex-col h-[calc(100vh-5.75rem)]">
                <div className="clay-inset p-1.5 rounded-full grid grid-cols-3 gap-1.5 shrink-0 mb-4">
                  {[
                    { id: 'edit', label: 'Edit Bill', icon: PenLine },
                    { id: 'templates', label: `Themes (${effectiveTemplates.length})`, icon: LayoutTemplate },
                    { id: 'design', label: 'Style', icon: Palette },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2 px-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          active ? 'clay-coral-btn' : 'clay-btn text-[#4e5854] hover:text-[#1a1e1d] shadow-none bg-transparent border-transparent'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div key={activeTab} className="flex-1 overflow-y-auto custom-scrollbar pr-1.5 animate-clay-emerge">
                  {activeTab === 'edit' && (
                    <EditorPanel
                      invoice={invoice}
                      onChange={setInvoice}
                      unlockedTier={unlockedTier}
                      onOpenPricing={handleOpenPricing}
                      onLoadSample={handleLoadSample}
                      onSaveBusinessDefault={() => saveBusinessProfile(invoice.business)}
                      savedClients={savedClients}
                      onSaveClient={(c) => setSavedClients(saveClientPreset(c))}
                      onDeleteClient={(id) => setSavedClients(deleteClientPreset(id))}
                      savedInvoices={savedInvoices}
                      onSaveToLedger={handleSaveToLedger}
                      onLoadFromLedger={(rec) => setInvoice(rec)}
                      onDeleteFromLedger={(id) => setSavedInvoices(deleteInvoiceRecord(id))}
                      siteConfig={adminConfig.site}
                    />
                  )}
                  {activeTab === 'templates' && (
                    <TemplateGallery
                      templates={effectiveTemplates}
                      invoice={invoice}
                      design={design}
                      activeTemplateId={effectiveTemplate.id}
                      unlockedTier={unlockedTier}
                      onSelectTemplate={handleSelectTemplate}
                      onOpenPricing={handleOpenPricing}
                    />
                  )}
                  {activeTab === 'design' && (
                    <DesignControls
                      design={design}
                      onChangeDesign={setDesign}
                      unlockedTier={unlockedTier}
                      onOpenPricing={handleOpenPricing}
                    />
                  )}
                </div>
              </div>

              {/* Right Panel: Recessed Clay Stage + Live Invoice Sheet */}
              <div className="w-[55%] xl:w-[57%] clay-inset-deep rounded-[34px] flex flex-col h-[calc(100vh-5.75rem)] overflow-hidden p-4">
                <div className="clay-card-sm rounded-full px-4 py-2 mb-3 flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#1a1e1d]">{effectiveTemplate.name}</span>
                    <span className="clay-inset px-2.5 py-0.5 rounded-full text-[#4e5854] font-bold text-[10px]">
                      {design.pageSize}
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadDirectPDF(invoice, design, unlockedTier, adminConfig.site.watermarkText)}
                      className="clay-btn px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#ff572f] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>

                  <div className="clay-inset flex items-center gap-1 p-1 rounded-full">
                    {[
                      { label: 'Fit', val: 'fit' },
                      { label: '50%', val: 0.5 },
                      { label: '75%', val: 0.75 },
                      { label: '100%', val: 1 },
                    ].map((z) => (
                      <button
                        key={String(z.val)}
                        type="button"
                        onClick={() => setZoomMode(z.val)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                          zoomMode === z.val ? 'clay-coral-btn' : 'text-[#4e5854] hover:text-[#1a1e1d]'
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  ref={desktopPreviewRef}
                  className="flex-1 overflow-auto custom-scrollbar p-3 flex justify-center items-start"
                >
                  <div
                    style={{
                      width: `${sheetWidth * currentDesktopScale}px`,
                      height: `${sheetHeight * currentDesktopScale}px`,
                    }}
                    className="shrink-0 transition-all duration-200 relative"
                  >
                    <div
                      key={typingWaveKey}
                      className="origin-top-left rounded-sm overflow-hidden shadow-2xl invoice-typing-wave"
                      style={{
                        width: `${sheetWidth}px`,
                        transform: `scale(${currentDesktopScale})`,
                      }}
                    >
                      <InvoiceRenderer
                        invoice={invoice}
                        template={effectiveTemplate}
                        design={design}
                        unlockedTier={unlockedTier}
                        watermarkText={adminConfig.site.watermarkText}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ================= MOBILE VIEW ================= */}
            <div className="lg:hidden flex-1 flex flex-col px-3.5 pt-2">
              {mobileTab === 'edit' && (
                <div className="space-y-3 animate-clay-emerge">
                  <div className="clay-card-sm rounded-full px-4 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#4e5854]">
                      Theme: <span className="text-[#1a1e1d]">{effectiveTemplate.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileTab('preview')}
                      className="clay-coral-btn px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                    >
                      Live Preview
                    </button>
                  </div>
                  <EditorPanel
                    invoice={invoice}
                    onChange={setInvoice}
                    unlockedTier={unlockedTier}
                    onOpenPricing={handleOpenPricing}
                    onLoadSample={handleLoadSample}
                    onSaveBusinessDefault={() => saveBusinessProfile(invoice.business)}
                    savedClients={savedClients}
                    onSaveClient={(c) => setSavedClients(saveClientPreset(c))}
                    onDeleteClient={(id) => setSavedClients(deleteClientPreset(id))}
                    savedInvoices={savedInvoices}
                    onSaveToLedger={handleSaveToLedger}
                    onLoadFromLedger={(rec) => setInvoice(rec)}
                    onDeleteFromLedger={(id) => setSavedInvoices(deleteInvoiceRecord(id))}
                    siteConfig={adminConfig.site}
                  />
                </div>
              )}

              {mobileTab === 'templates' && (
                <div className="animate-clay-emerge">
                  <TemplateGallery
                    templates={effectiveTemplates}
                    invoice={invoice}
                    design={design}
                    activeTemplateId={effectiveTemplate.id}
                    unlockedTier={unlockedTier}
                    onSelectTemplate={(tpl) => {
                      handleSelectTemplate(tpl);
                      setMobileTab('preview');
                    }}
                    onOpenPricing={handleOpenPricing}
                  />
                </div>
              )}

              {mobileTab === 'design' && (
                <div className="space-y-3 animate-clay-emerge">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-extrabold text-[#1a1e1d]">Design & Paper</h2>
                    <button
                      type="button"
                      onClick={() => setMobileTab('preview')}
                      className="clay-coral-btn px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                    >
                      View Preview
                    </button>
                  </div>
                  <DesignControls
                    design={design}
                    onChangeDesign={setDesign}
                    unlockedTier={unlockedTier}
                    onOpenPricing={handleOpenPricing}
                  />
                </div>
              )}

              {mobileTab === 'preview' && (
                <div className="flex-1 flex flex-col clay-inset-deep rounded-[30px] p-2.5 min-h-[calc(100vh-10.5rem)] mb-24 overflow-hidden animate-clay-emerge">
                  <div className="clay-card-sm rounded-full px-3 py-1.5 mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMobileScale((s) => Math.max(0.3, +(s - 0.1).toFixed(2)))}
                        className="clay-btn w-7 h-7 rounded-full flex items-center justify-center text-[#1a1e1d]"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold text-[#1a1e1d] w-11 text-center tabular-nums">
                        {Math.round(mobileScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setMobileScale((s) => Math.min(1.2, +(s + 0.1).toFixed(2)))}
                        className="clay-btn w-7 h-7 rounded-full flex items-center justify-center text-[#1a1e1d]"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (mobilePreviewRef.current) {
                            const w = mobilePreviewRef.current.clientWidth - 20;
                            setMobileScale(Math.min(1, Math.max(0.32, w / sheetWidth)));
                          }
                        }}
                        className="clay-inset px-2.5 py-1 rounded-full text-[11px] font-bold text-[#1a1e1d] inline-flex items-center gap-1"
                      >
                        <Maximize className="w-3 h-3" /> Fit
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="clay-coral-btn px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3 h-3" /> Send
                    </button>
                  </div>

                  <div
                    ref={mobilePreviewRef}
                    onTouchStart={onTouchStartPinch}
                    onTouchMove={onTouchMovePinch}
                    onTouchEnd={onTouchEndPinch}
                    className="flex-1 overflow-auto p-1 touch-pan-x touch-pan-y flex justify-center items-start"
                  >
                    <div
                      style={{
                        width: `${sheetWidth * mobileScale}px`,
                        height: `${sheetHeight * mobileScale}px`,
                      }}
                      className="shrink-0"
                    >
                      <div
                        key={typingWaveKey}
                        className="origin-top-left shadow-xl invoice-typing-wave"
                        style={{
                          width: `${sheetWidth}px`,
                          transform: `scale(${mobileScale})`,
                        }}
                      >
                        <InvoiceRenderer
                          invoice={invoice}
                          template={effectiveTemplate}
                          design={design}
                          unlockedTier={unlockedTier}
                          watermarkText={adminConfig.site.watermarkText}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Floating Tactile Clay Bottom Dock */}
              <div className="fixed bottom-3 inset-x-3 z-30">
                <nav className="clay-card rounded-full grid grid-cols-4 h-16 p-1.5 gap-1">
                  {[
                    { id: 'edit', label: 'Edit', icon: PenLine },
                    { id: 'templates', label: 'Themes', icon: LayoutTemplate },
                    { id: 'preview', label: 'Preview', icon: FileText },
                    { id: 'design', label: 'Style', icon: Palette },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = mobileTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMobileTab(tab.id)}
                        className={`rounded-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold relative cursor-pointer transition ${
                          active ? 'clay-coral-btn' : 'text-[#4e5854]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>
        )}

        <ShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          invoice={invoice}
          design={design}
          unlockedTier={unlockedTier}
          watermarkText={adminConfig.site.watermarkText}
          onOpenInstallShortcut={() => setInstallModalOpen(true)}
        />

        <PricingModal
          isOpen={pricingOpen}
          onClose={() => setPricingOpen(false)}
          unlockedTier={unlockedTier}
          onUnlockTier={(tier) => setUnlockedTier(tier)}
          highlightTier={highlightTier}
          paymentConfig={adminConfig.payment}
          siteConfig={adminConfig.site}
        />

        <InstallShortcutModal
          isOpen={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          canNativeInstall={Boolean(deferredPrompt)}
          onTriggerNativeInstall={handleTriggerNativeInstall}
          appName={adminConfig.site.appName}
        />
      </div>
    </>
  );
}
