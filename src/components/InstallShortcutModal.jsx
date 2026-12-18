import React from 'react';
import { X, Smartphone, Monitor, Download, Share, MoreVertical, PlusSquare } from 'lucide-react';

export default function InstallShortcutModal({
  isOpen,
  onClose,
  canNativeInstall,
  onTriggerNativeInstall,
  appName = 'BillMint',
}) {
  if (!isOpen) return null;

  const downloadDesktopShortcut = () => {
    const url = window.location.origin;
    const content = `[InternetShortcut]\nURL=${url}\nIconIndex=0\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${appName}-Invoice-Maker.url`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1e1d]/45 backdrop-blur-md flex items-center justify-center p-4">
      <div className="clay-canvas rounded-[34px] max-w-lg w-full p-6 space-y-5 shadow-2xl border border-white/70 animate-clay-emerge">
        <div className="flex items-center justify-between">
          <div>
            <span className="clay-inset px-3 py-1 rounded-full text-[10px] font-bold text-[#ff572f]">
              Phone Web App (PWA)
            </span>
            <h2 className="font-display text-xl font-extrabold text-[#1a1e1d] mt-1.5">
              Save {appName} on Your Phone Home Screen
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {canNativeInstall && (
          <button
            type="button"
            onClick={onTriggerNativeInstall}
            className="w-full py-3.5 rounded-full clay-coral-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Install {appName} Phone App Now
          </button>
        )}

        <div className="space-y-3">
          <div className="clay-card-sm rounded-2xl p-4 space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#1a1e1d] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#ff572f]" /> On Android (Chrome / Edge / Samsung)
            </h3>
            <p className="text-xs text-[#69736f] leading-relaxed">
              Tap the <MoreVertical className="w-3.5 h-3.5 inline text-[#1a1e1d]" /> menu in the top-right corner and select{' '}
              <strong>&ldquo;Add to Home screen&rdquo;</strong> or <strong>&ldquo;Install app&rdquo;</strong>. It opens full-screen like a native billing app.
            </p>
          </div>

          <div className="clay-card-sm rounded-2xl p-4 space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#1a1e1d] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#ff572f]" /> On iPhone / iPad (Safari)
            </h3>
            <p className="text-xs text-[#69736f] leading-relaxed">
              Tap the <Share className="w-3.5 h-3.5 inline text-[#1a1e1d]" /> Share icon at the bottom bar, scroll down, and tap{' '}
              <PlusSquare className="w-3.5 h-3.5 inline text-[#1a1e1d]" /> <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
            </p>
          </div>

          <div className="clay-card-sm rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-extrabold text-[#1a1e1d] flex items-center gap-1.5">
                <Monitor className="w-4 h-4 text-[#ff572f]" /> Desktop Browser Shortcut
              </h3>
              <p className="text-[11px] text-[#69736f] mt-0.5">
                Download a clickable <code>.url</code> shortcut for your Desktop or Favorites.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadDesktopShortcut}
              className="clay-btn px-3.5 py-2 rounded-full text-xs font-bold shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#ff572f]" /> .URL File
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
