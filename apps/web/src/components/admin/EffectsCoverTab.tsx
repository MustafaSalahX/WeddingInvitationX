'use client';

import React, { useState } from 'react';
import {
  type EffectsConfig,
  type IntroStyle,
  type ResolvedWeddingPayload,
} from '@re/shared';
import {
  Flower2,
  Gift,
  Mail,
  PartyPopper,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  AdminCard,
  AdminToggle,
  UpgradeLockBadge,
  adminSecondaryButtonClass,
} from './AdminUi';
import { MediaUploaderBox } from './MediaUploaderBox';

const INTRO_STYLE_CARDS: Array<{
  value: IntroStyle;
  title: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'floral',
    title: 'ستارة الزهور والورود',
    desc: 'غلاف بوهيمي فاخر مع إطار ذهبي وأزهار تتفتح عند اللمس.',
    icon: <Flower2 className="h-5 w-5" />,
  },
  {
    value: 'envelope',
    title: 'ظرف فاخر بختم الشمع',
    desc: 'ظرف ثلاثي الأبعاد ينفتح مع كسر ختم الشمع الذهبي وبروز البطاقة.',
    icon: <Mail className="h-5 w-5" />,
  },
  {
    value: 'giftbox',
    title: 'صندوق الهدية والفيونكة',
    desc: 'شرائط حريرية متقاطعة وفيونكة فاخرة تنفتح لتكشف عن الدعوة.',
    icon: <Gift className="h-5 w-5" />,
  },
];

const ROSE_PALETTE_PRESETS: Array<{ label: string; colors: string[] }> = [
  {
    label: 'ورد أحمر مخملي (افتراضي)',
    colors: ['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17'],
  },
  {
    label: 'أحمر ياقوتي ووردي',
    colors: ['#a4133c', '#c9184a', '#ff4d6d', '#800f2f'],
  },
  {
    label: 'وردي باستيل وشمبانيا',
    colors: ['#e8cfc4', '#dfd0b8', '#c5a37b', '#f7f3ed'],
  },
  {
    label: 'بتلات ذهبية وعاجية',
    colors: ['#c5a37b', '#d4af7a', '#dfd0b8', '#8f6d4c'],
  },
];

const CONFETTI_PALETTE_PRESETS: Array<{ label: string; colors: string[] }> = [
  {
    label: 'ذهبي وشمبانيا ملكي',
    colors: ['#c5a37b', '#dfd0b8', '#e8cfc4', '#8f6d4c'],
  },
  {
    label: 'أحمر قرمزي وذهب',
    colors: ['#c41e3a', '#d4af7a', '#f7f3ed', '#9b111e'],
  },
  {
    label: 'زمردي وذهب عتيق',
    colors: ['#1b4d3e', '#b8944f', '#dce3d7', '#f3f5f1'],
  },
];

export function EffectsCoverTab({
  draft,
  onPatch,
}: {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
}): React.JSX.Element {
  const [testingAudio, setTestingAudio] = useState(false);

  const features = draft.effectiveFeatures;
  const effects = draft.effectsConfig;

  const updateEffects = (patch: Partial<EffectsConfig>) => {
    onPatch({
      effectsConfig: {
        ...effects,
        ...patch,
      },
    });
  };

  const playTestPopSound = async () => {
    setTestingAudio(true);
    const url =
      effects.popSoundUrl ||
      draft.effectiveThemeConfig.assets.popSoundUrl ||
      '/assets/pop-sound.wav';

    try {
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, effects.popSoundVolume));
      await audio.play();
    } catch {
      // Gentle Web Audio fallback chime if audio file cannot play
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(1040, ctx.currentTime + 0.14);
          gain.gain.setValueAtTime(
            Math.max(0.05, effects.popSoundVolume * 0.4),
            ctx.currentTime,
          );
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.31);
        }
      } catch {
        // ignore audio errors
      }
    } finally {
      setTimeout(() => setTestingAudio(false), 450);
    }
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title="أسلوب فتحة الغلاف التفاعلية"
        subtitle="اختر الشكل الذي يرحب بالضيف قبل دخول الدعوة (يمكنك تجربته مباشرة في المعاينة الحية)"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {INTRO_STYLE_CARDS.map((card) => {
            const locked =
              card.value !== 'floral' && !features.allIntroStyles;
            const active = draft.defaultIntroStyle === card.value;
            return (
              <button
                key={card.value}
                type="button"
                disabled={locked}
                onClick={() =>
                  !locked && onPatch({ defaultIntroStyle: card.value })
                }
                className={`flex min-h-[112px] flex-col items-start justify-between rounded-2xl border p-3.5 text-right transition ${
                  active
                    ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/35'
                    : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
                } ${locked ? 'cursor-not-allowed opacity-65' : ''}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
                    {card.icon}
                  </span>
                  {locked ? (
                    <UpgradeLockBadge label="الباقة الملكية" />
                  ) : active ? (
                    <span className="rounded-full bg-[#8f6d4c] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      مُفعّل
                    </span>
                  ) : null}
                </div>
                <div className="mt-2.5">
                  <div className="text-sm font-bold text-[#3b322b]">
                    {card.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#74665a]">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </AdminCard>

      {/* 1. Red Falling Roses Card */}
      <AdminCard
        title="مؤثر بتلات الورد الحمراء المتساقطة"
        subtitle="بتلات ورد ثلاثية الأبعاد تنساب بنعومة على الشاشة"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
            <Flower2 className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-3.5">
          <AdminToggle
            checked={effects.fallingRosesEnabled}
            disabled={!features.fallingRosesEffect}
            badge={
              !features.fallingRosesEffect ? <UpgradeLockBadge /> : undefined
            }
            onChange={(next) => updateEffects({ fallingRosesEnabled: next })}
            label="تفعيل تساقط بتلات الورد"
            description="يظهر على شاشة الغلاف ليمنح طابعاً رومانسياً فورياً"
          />

          {effects.fallingRosesEnabled && (
            <>
              <AdminToggle
                checked={effects.fallingRosesContinueInside}
                onChange={(next) =>
                  updateEffects({ fallingRosesContinueInside: next })
                }
                label="استمرار تساقط الورد بعد فتح الدعوة"
                description="يبقي بتلات ورد خفيفة تتحرك بهدوء أثناء تصفح أقسام الدعوة"
              />

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[#3b322b]">
                  كثافة البتلات
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['low', 'خفيفة'],
                      ['medium', 'متوسطة'],
                      ['high', 'كثيفة'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateEffects({ fallingRosesDensity: val })}
                      className={`min-h-[44px] rounded-2xl border text-xs font-bold transition ${
                        effects.fallingRosesDensity === val
                          ? 'border-[#8f6d4c] bg-[#8f6d4c] text-white'
                          : 'border-[#dfd0b8] bg-white text-[#3b322b] hover:bg-[#f7f3ed]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#3b322b]">
                  ألوان بتلات الورد
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ROSE_PALETTE_PRESETS.map((preset) => {
                    const isSame =
                      JSON.stringify(effects.fallingRosesColors) ===
                      JSON.stringify(preset.colors);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateEffects({ fallingRosesColors: preset.colors })
                        }
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold transition ${
                          isSame
                            ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/25'
                            : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
                        }`}
                      >
                        <span>{preset.label}</span>
                        <span className="flex items-center gap-1">
                          {preset.colors.map((c) => (
                            <span
                              key={c}
                              className="h-4 w-4 rounded-full border border-black/10"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </AdminCard>

      {/* 2. Bottom Confetti Cannon Card */}
      <AdminCard
        title="مدفع القصاصات الاحتفالية (Confetti Cannon)"
        subtitle="رشقات احتفالية ذهبية وقرمزية تنطلق من أسفل جانبي الشاشة"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <PartyPopper className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-3.5">
          <AdminToggle
            checked={effects.bottomConfettiEnabled}
            disabled={!features.confettiEffect}
            badge={
              !features.confettiEffect ? (
                <UpgradeLockBadge label="الباقة الملكية" />
              ) : undefined
            }
            onChange={(next) =>
              updateEffects({ bottomConfettiEnabled: next })
            }
            label="تفعيل مدفع القصاصات الاحتفالية"
            description="مؤثر بصري مبهج يظهر من أسفل الزوايا"
          />

          {effects.bottomConfettiEnabled && features.confettiEffect && (
            <>
              <AdminToggle
                checked={effects.bottomConfettiAutoOnCover}
                onChange={(next) =>
                  updateEffects({ bottomConfettiAutoOnCover: next })
                }
                label="انطلاق تلقائي لطيف على الغلاف"
                description="يطلق رشقات قصاصات متباعدة ترحب بالضيف قبل فتح الدعوة"
              />

              <AdminToggle
                checked={effects.bottomConfettiOnOpen}
                onChange={(next) =>
                  updateEffects({ bottomConfettiOnOpen: next })
                }
                label="انفجار احتفالي كبير عند فتح الدعوة"
                description="ينطلق لحظة ضغط الضيف على زر فتح الدعوة"
              />

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#3b322b]">
                  ألوان القصاصات الاحتفالية
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {CONFETTI_PALETTE_PRESETS.map((preset) => {
                    const isSame =
                      JSON.stringify(effects.bottomConfettiColors) ===
                      JSON.stringify(preset.colors);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateEffects({ bottomConfettiColors: preset.colors })
                        }
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold transition ${
                          isSame
                            ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/25'
                            : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                        <span className="flex shrink-0 items-center gap-1">
                          {preset.colors.slice(0, 3).map((c) => (
                            <span
                              key={c}
                              className="h-3.5 w-3.5 rounded-full border border-black/10"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </AdminCard>

      {/* 3. Pop Sound Card */}
      <AdminCard
        title="صوت فتح الدعوة الاحتفالي (Pop Sound)"
        subtitle="تأثير صوتي لطيف يعمل مع لحظة فتح الغلاف أو الظرف"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Sparkles className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-3.5">
          <AdminToggle
            checked={effects.popSoundEnabled}
            disabled={!features.popSoundEffect}
            badge={
              !features.popSoundEffect ? (
                <UpgradeLockBadge label="الباقة الملكية" />
              ) : undefined
            }
            onChange={(next) => updateEffects({ popSoundEnabled: next })}
            label="تفعيل صوت الفتح الاحتفالي"
            description="يعمل لمرة واحدة لحظة فتح البطاقة بسلاسة تامة"
          />

          {effects.popSoundEnabled && features.popSoundEffect && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3b322b]">
                    مستوى صوت البوب ({Math.round(effects.popSoundVolume * 100)}%)
                  </span>
                  <button
                    type="button"
                    onClick={playTestPopSound}
                    className={`${adminSecondaryButtonClass} min-h-[38px] px-3 py-1.5 text-xs`}
                  >
                    <Volume2 className="h-4 w-4 text-[#8f6d4c]" />
                    <span>{testingAudio ? 'جاري التشغيل...' : '🔊 تجربة الصوت'}</span>
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={effects.popSoundVolume}
                  onChange={(e) =>
                    updateEffects({
                      popSoundVolume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#8f6d4c]"
                />
              </div>

              <MediaUploaderBox
                label="ملف صوت الفتح المخصص (MP3 / WAV)"
                description="اختياري — يمكنك استخدام الصوت الافتراضي أو رفع صوت احتفالي خاص"
                scope="wedding"
                assetType="AUDIO"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg"
                value={effects.popSoundUrl}
                weddingId={draft.id}
                defaultResetUrl="/assets/pop-sound.wav"
                previewKind="audio"
                onUploaded={(url) =>
                  updateEffects({ popSoundUrl: url || '/assets/pop-sound.wav' })
                }
              />
            </div>
          )}
        </div>
      </AdminCard>
    </div>
  );
}
