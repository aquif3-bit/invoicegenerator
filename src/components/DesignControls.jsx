import React from 'react';
import { Palette, Type, Maximize2, Lock, Sparkles } from 'lucide-react';
import { FONT_OPTIONS, ACCENT_SWATCHES, MARGIN_PRESETS, TIER_LEVEL } from '../data/templates';

export default function DesignControls({
  design,
  onChangeDesign,
  unlockedTier,
  onOpenPricing,
}) {
  const userLevel = TIER_LEVEL[unlockedTier] ?? 0;
  const canCustomizeStyle = userLevel >= 1;

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Font Pairing */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
          <Type className="w-4 h-4 text-[#ff572f]" /> Invoice Typography
        </h3>
        <select
          value={design.fontFamily || 'Inter'}
          onChange={(e) => onChangeDesign({ ...design, fontFamily: e.target.value })}
          className="clay-input w-full px-3.5 py-2.5 text-sm rounded-2xl font-semibold"
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Accent Color Swatches (Paid Pro+) */}
      <div className="clay-card rounded-[28px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-[#ff572f]" /> Brand Accent Color
          </h3>
          {!canCustomizeStyle && (
            <button
              type="button"
              onClick={() => onOpenPricing('pro')}
              className="clay-inset text-[10px] font-bold text-[#ff572f] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
            >
              <Lock className="w-3 h-3" /> Mint Pro
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENT_SWATCHES.map((swatch) => {
            const active = design.accentColor === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                onClick={() => {
                  if (!canCustomizeStyle) {
                    onOpenPricing('pro');
                    return;
                  }
                  onChangeDesign({ ...design, accentColor: swatch.hex });
                }}
                className={`w-8 h-8 rounded-full border-2 border-white shadow-md transition cursor-pointer ${
                  active ? 'scale-115 ring-2 ring-offset-2 ring-[#ff572f]' : ''
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          <input
            type="color"
            value={design.accentColor || '#ff572f'}
            onChange={(e) => {
              if (!canCustomizeStyle) {
                onOpenPricing('pro');
                return;
              }
              onChangeDesign({ ...design, accentColor: e.target.value });
            }}
            className="w-8 h-8 rounded-full cursor-pointer border-2 border-white overflow-hidden"
            title="Custom Brand Color"
          />
        </div>
      </div>

      {/* Spacing & Paper Size */}
      <div className="clay-card rounded-[28px] p-4 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1a1e1d] flex items-center gap-1.5">
          <Maximize2 className="w-4 h-4 text-[#ff572f]" /> Spacing & Paper Size
        </h3>

        <div>
          <div className="flex justify-between text-xs font-bold text-[#4e5854] mb-1">
            <span>Font Size</span>
            <span className="tabular-nums">{design.fontSize || 10.5} pt</span>
          </div>
          <input
            type="range"
            min="8.8"
            max="12.0"
            step="0.2"
            value={design.fontSize || 10.5}
            onChange={(e) => onChangeDesign({ ...design, fontSize: parseFloat(e.target.value) })}
            className="w-full accent-[#ff572f]"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-bold text-[#4e5854] mb-1">
            <span>Line Spacing</span>
            <span className="tabular-nums">{design.lineSpacing || 1.45}x</span>
          </div>
          <input
            type="range"
            min="1.15"
            max="1.7"
            step="0.05"
            value={design.lineSpacing || 1.45}
            onChange={(e) => onChangeDesign({ ...design, lineSpacing: parseFloat(e.target.value) })}
            className="w-full accent-[#ff572f]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4e5854] mb-1.5">Margin Preset</label>
          <div className="clay-inset p-1 rounded-full grid grid-cols-3 gap-1">
            {Object.entries(MARGIN_PRESETS).map(([key, val]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (!canCustomizeStyle && key !== 'standard') {
                    onOpenPricing('pro');
                    return;
                  }
                  onChangeDesign({ ...design, marginPreset: key });
                }}
                className={`py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  (design.marginPreset || 'standard') === key ? 'clay-coral-btn' : 'text-[#4e5854]'
                }`}
              >
                {val.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/60">
          <span className="text-xs font-bold text-[#1a1e1d]">Paper Format</span>
          <div className="clay-inset p-1 rounded-full flex gap-1">
            {['A4', 'Letter'].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onChangeDesign({ ...design, pageSize: size })}
                className={`px-3.5 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  (design.pageSize || 'A4') === size ? 'clay-coral-btn' : 'text-[#4e5854]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="clay-inset rounded-2xl p-3.5 text-xs text-[#4e5854] flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-[#ff572f] shrink-0 mt-0.5" />
        <span>
          <strong>Phone Tip:</strong> Use &ldquo;A4&rdquo; for standard GST tax invoices and WhatsApp PDF sharing.
        </span>
      </div>
    </div>
  );
}
