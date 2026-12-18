import React, { useState, useMemo } from 'react';
import { Lock, Check, Crown, Sparkles } from 'lucide-react';
import { TEMPLATES, TIER_LEVEL } from '../data/templates';
import { InvoiceThumbnail } from './InvoiceRenderer';

export default function TemplateGallery({
  templates = TEMPLATES,
  invoice,
  design,
  activeTemplateId,
  unlockedTier,
  onSelectTemplate,
  onOpenPricing,
}) {
  const [filter, setFilter] = useState('all');

  const counts = useMemo(() => {
    const c = { all: templates.length, free: 0, pro: 0, business: 0, agency: 0 };
    templates.forEach((t) => {
      if (c[t.tier] !== undefined) c[t.tier]++;
    });
    return c;
  }, [templates]);

  const filters = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'free', label: `Free (${counts.free})` },
    { id: 'pro', label: `Mint Pro (${counts.pro})` },
    { id: 'business', label: `Business (${counts.business})` },
    { id: 'agency', label: `Agency (${counts.agency})` },
  ];

  const filtered = useMemo(() => {
    if (filter === 'all') return templates;
    return templates.filter((t) => t.tier === filter);
  }, [filter, templates]);

  const userLevel = TIER_LEVEL[unlockedTier] ?? 0;

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      <div className="clay-inset p-1.5 rounded-[22px] flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              filter === f.id ? 'clay-coral-btn' : 'text-[#4e5854] hover:text-[#1a1e1d]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {userLevel < 3 && (
        <div className="clay-dark-well rounded-[26px] p-4 text-white flex items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold flex items-center gap-1.5 text-[#ff8559]">
              <Crown className="w-3.5 h-3.5" /> {counts.all} Invoice Designs • {counts.free} Free & {counts.all - counts.free} Paid
            </p>
            <p className="text-white/75 mt-0.5">
              Upgrade to upload your Business Logo, remove watermark & embed live UPI QR codes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenPricing()}
            className="clay-coral-btn px-3.5 py-2 rounded-full text-xs font-bold shrink-0 cursor-pointer"
          >
            Plans
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5">
        {filtered.map((tpl) => {
          const isSelected = tpl.id === activeTemplateId;
          const isUnlocked = userLevel >= (TIER_LEVEL[tpl.tier] ?? 0);

          return (
            <div
              key={tpl.id}
              onClick={() => {
                if (isUnlocked) onSelectTemplate(tpl);
                else onOpenPricing(tpl.tier);
              }}
              className={`clay-card rounded-[26px] p-2.5 transition cursor-pointer flex flex-col justify-between ${
                isSelected ? 'ring-2 ring-[#ff572f]' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="relative">
                <InvoiceThumbnail
                  invoice={invoice}
                  template={tpl}
                  design={design}
                  unlockedTier={unlockedTier}
                />

                <div className="absolute top-2 left-2">
                  <span className="clay-card-sm px-2 py-0.5 rounded-full text-[9px] font-extrabold text-[#1a1e1d] inline-flex items-center gap-1">
                    {tpl.tier !== 'free' && <Sparkles className="w-2.5 h-2.5 text-[#ff572f]" />}
                    {tpl.tierLabel}
                  </span>
                </div>

                <div className="absolute top-2 right-2">
                  {isSelected ? (
                    <span className="clay-coral-btn w-6 h-6 rounded-full flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : !isUnlocked ? (
                    <span className="clay-dark-well px-2 py-0.5 rounded-full text-white text-[9px] font-bold inline-flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5 text-[#ff8559]" /> Unlock
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="pt-2.5 px-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-xs font-extrabold text-[#1a1e1d] truncate">{tpl.name}</h3>
                  <span className="clay-inset px-1.5 py-0.5 rounded-full text-[9px] font-bold text-[#4e5854] shrink-0">
                    {tpl.badgeTag || 'Pro'}
                  </span>
                </div>
                <p className="text-[11px] text-[#69736f] line-clamp-2 mt-0.5 leading-snug">
                  {tpl.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
