'use client';

import React, { useEffect, useState } from 'react';
import type {
  GalleryItem,
  NoteItem,
  PoetryConfig,
  PoetryVerse,
  ResolvedWeddingPayload,
  ScheduleItem,
  SectionId,
  SectionVisibility,
  WeddingContentConfig,
} from '@re/shared';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  MessageSquareHeart,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  deleteWish,
  listWishes,
  updateWish,
  type AdminWish,
} from '@/lib/admin-api';
import {
  AdminCard,
  AdminField,
  AdminToggle,
  UpgradeLockBadge,
  adminInputClass,
  adminSecondaryButtonClass,
  adminTextareaClass,
} from './AdminUi';
import { MediaUploaderBox } from './MediaUploaderBox';

const SECTION_META: Record<
  SectionId,
  { title: string; subtitle: string }
> = {
  verse: {
    title: 'الآية القرآنية وكلمة الترحيب',
    subtitle: 'البسملة، آية المودة والرحمة، وكلمة الترحيب بالضيوف',
  },
  families: {
    title: 'دعوة العائلتين الكريمتين',
    subtitle: 'نص الدعوة وتوقيع العروسين وعائلتي العريس والعروس',
  },
  poetry: {
    title: 'الأبيات الشعرية المتحركة',
    subtitle: 'أبيات عربية بشطرين مع حركة دخول شاعرية مخصصة',
  },
  countdown: {
    title: 'العد التنازلي وإضافة للتقويم',
    subtitle: 'العداد اللحظي بالأيام والساعات والدقائق والثواني',
  },
  schedule: {
    title: 'برنامج الحفل والموقع',
    subtitle: 'الجدول الزمني لفقرات الفرح وبطاقة القاعة والخريطة',
  },
  gallery: {
    title: 'ألبوم صور العروسين',
    subtitle: 'معرض صور متحرك باللمس مع نافذة تكبير أنيقة',
  },
  notes: {
    title: 'همسات وملاحظات للضيوف',
    subtitle: 'ملاحظات لطيفة للضيوف بأيقونات تعبيرية',
  },
  wishes: {
    title: 'حائط التهاني والمحبة',
    subtitle: 'رسائل التهنئة من الضيوف مع تحكم كامل في الاعتماد والحذف',
  },
  rsvp: {
    title: 'تأكيد الحضور (RSVP)',
    subtitle: 'استقبال ردود الحضور وعدد المرافقين أو الإرسال عبر واتساب',
  },
  footer: {
    title: 'التذييل النهائي والمونوجرام',
    subtitle: 'الدعاء الختامي وتاريخ الحفل في نهاية الدعوة',
  },
};

function moveItem<T>(arr: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const [picked] = copy.splice(index, 1);
  copy.splice(target, 0, picked);
  return copy;
}

export function SectionsStudioTab({
  draft,
  onPatch,
  onAutoSaveMedia,
}: {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
  onAutoSaveMedia?: (
    patch: Partial<ResolvedWeddingPayload>,
    successMsg?: string,
  ) => Promise<void>;
}): React.JSX.Element {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    poetry: true,
    wishes: true,
  });
  const [wishes, setWishes] = useState<AdminWish[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(false);

  const vis = draft.sectionVisibility;
  const content = draft.contentConfig;
  const features = draft.effectiveFeatures;

  useEffect(() => {
    let active = true;
    setLoadingWishes(true);
    listWishes('all')
      .then((rows) => {
        if (active) setWishes(rows);
      })
      .catch(() => {
        if (active) setWishes([]);
      })
      .finally(() => {
        if (active) setLoadingWishes(false);
      });
    return () => {
      active = false;
    };
  }, [draft.id]);

  const setVisibility = (patch: Partial<SectionVisibility>) => {
    onPatch({ sectionVisibility: { ...vis, ...patch } });
  };

  const setContent = (patch: Partial<WeddingContentConfig>) => {
    onPatch({ contentConfig: { ...content, ...patch } });
  };

  const setPoetry = (patch: Partial<PoetryConfig>) => {
    setContent({ poetry: { ...content.poetry, ...patch } });
  };

  const toggleExpand = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addPoetryVerse = () => {
    const newVerse: PoetryVerse = {
      id: `verse-${Date.now()}`,
      firstHemistich: 'أهلاً بمن زانُوا الزفافَ بحضورِهِم',
      secondHemistich: 'عمّ السرورُ وأشرقت أنوارُنا',
      visible: true,
    };
    setPoetry({ verses: [...content.poetry.verses, newVerse] });
  };

  const addScheduleItem = () => {
    const item: ScheduleItem = {
      id: `sched-${Date.now()}`,
      time: '9:00 م',
      title: 'فقرة جديدة في الحفل',
      desc: 'تفاصيل الفقرة والوقت',
    };
    setContent({ schedule: [...content.schedule, item] });
  };

  const addNoteItem = () => {
    const note: NoteItem = {
      id: `note-${Date.now()}`,
      icon: 'heart',
      text: 'يسعدنا حضوركم ومشاركتكم فرحتنا.',
    };
    setContent({ notes: [...content.notes, note] });
  };

  const addGalleryPhoto = (url: string | null) => {
    if (!url) return;
    const item: GalleryItem = {
      id: `gal-${Date.now()}`,
      url,
      thumbnailUrl: url,
      caption: 'لحظة جميلة من ليلة العمر',
      sortOrder: content.gallery.length + 1,
    };
    const nextContent: WeddingContentConfig = {
      ...content,
      gallery: [...content.gallery, item],
    };
    if (onAutoSaveMedia) {
      void onAutoSaveMedia(
        { contentConfig: nextContent },
        'تم رفع وإضافة الصورة لألبوم الصور وحفظها تلقائياً',
      );
    } else {
      onPatch({ contentConfig: nextContent });
    }
  };

  const handleToggleWishApproval = async (wish: AdminWish) => {
    try {
      const updated = await updateWish(wish.id, {
        isApproved: !wish.isApproved,
      });
      setWishes((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      const nextPublicWishes = wishes
        .map((item) => (item.id === updated.id ? updated : item))
        .filter((w) => w.isApproved)
        .map((w) => ({
          id: w.id,
          guestName: w.guestName,
          message: w.message,
          createdAt: w.createdAt,
        }));
      onPatch({ wishes: nextPublicWishes });
    } catch {
      // handled silently if deleted
    }
  };

  const handleDeleteWish = async (wishId: string) => {
    try {
      await deleteWish(wishId);
      const next = wishes.filter((w) => w.id !== wishId);
      setWishes(next);
      onPatch({
        wishes: next
          .filter((w) => w.isApproved)
          .map((w) => ({
            id: w.id,
            guestName: w.guestName,
            message: w.message,
            createdAt: w.createdAt,
          })),
      });
    } catch {
      // ignore
    }
  };

  const renderSectionEditor = (id: SectionId) => {
    switch (id) {
      case 'verse':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <AdminToggle
                checked={vis.verseBismillah}
                onChange={(next) => setVisibility({ verseBismillah: next })}
                label="إظهار البسملة"
              />
              <AdminToggle
                checked={vis.verseWelcomeQuote}
                onChange={(next) => setVisibility({ verseWelcomeQuote: next })}
                label="إظهار كلمة الترحيب"
              />
            </div>
            <AdminField label="الآية القرآنية">
              <textarea
                rows={2}
                value={content.quranVerse}
                onChange={(e) => setContent({ quranVerse: e.target.value })}
                className={adminTextareaClass}
              />
            </AdminField>
            <AdminField label="اسم السورة ورقم الآية">
              <input
                type="text"
                value={content.quranSurah}
                onChange={(e) => setContent({ quranSurah: e.target.value })}
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="كلمة الترحيب بالضيوف">
              <textarea
                rows={2}
                value={content.welcomeQuote}
                onChange={(e) => setContent({ welcomeQuote: e.target.value })}
                className={adminTextareaClass}
              />
            </AdminField>
          </div>
        );

      case 'families':
        return (
          <div className="space-y-3">
            <AdminToggle
              checked={vis.familiesCoupleSign}
              onChange={(next) => setVisibility({ familiesCoupleSign: next })}
              label="إظهار توقيع العروسين أسفل بطاقة العائلات"
            />
            <AdminField label="عنوان البطاقة">
              <input
                type="text"
                value={content.familiesHeading}
                onChange={(e) =>
                  setContent({ familiesHeading: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="نص الدعوة الرسمي">
              <textarea
                rows={3}
                value={content.familiesText}
                onChange={(e) => setContent({ familiesText: e.target.value })}
                className={adminTextareaClass}
              />
            </AdminField>
          </div>
        );

      case 'poetry':
        return (
          <div className="space-y-3">
            {!features.poetrySection && (
              <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                <span>قسم الشعر العربي متاح بدءاً من الباقة الملكية</span>
                <UpgradeLockBadge />
              </div>
            )}
            <AdminToggle
              checked={vis.poetryAuthor}
              onChange={(next) => setVisibility({ poetryAuthor: next })}
              label="إظهار اسم قائل الأبيات"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminField label="عنوان القصيدة">
                <input
                  type="text"
                  value={content.poetry.title}
                  onChange={(e) => setPoetry({ title: e.target.value })}
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="التوقيع / المؤلف">
                <input
                  type="text"
                  value={content.poetry.author}
                  onChange={(e) => setPoetry({ author: e.target.value })}
                  className={adminInputClass}
                />
              </AdminField>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#3b322b]">
                أسلوب حركة الأبيات عند ظهورها
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['cascade', 'تتابع ناعم'],
                    ['poetic_fade', 'تلاشي حالم'],
                    ['typewriter', 'خط متتابع'],
                  ] as const
                ).map(([style, lbl]) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setPoetry({ animationStyle: style })}
                    className={`min-h-[44px] rounded-2xl border text-xs font-bold transition ${
                      content.poetry.animationStyle === style
                        ? 'border-[#8f6d4c] bg-[#8f6d4c] text-white'
                        : 'border-[#dfd0b8] bg-white text-[#3b322b]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#3b322b]">
                  الأبيات الشعرية ({content.poetry.verses.length})
                </span>
                <button
                  type="button"
                  onClick={addPoetryVerse}
                  className={`${adminSecondaryButtonClass} min-h-[38px] px-3 text-xs`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة بيت</span>
                </button>
              </div>

              {content.poetry.verses.map((verse, idx) => {
                const isVisible = verse.visible !== false;
                return (
                  <div
                    key={verse.id}
                    className={`space-y-2 rounded-2xl border p-3 ${
                      isVisible
                        ? 'border-[#dfd0b8] bg-white'
                        : 'border-dashed border-[#dfd0b8] bg-[#f7f3ed]/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#8f6d4c]">
                        بيت #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = content.poetry.verses.map((v, i) =>
                              i === idx ? { ...v, visible: !isVisible } : v,
                            );
                            setPoetry({ verses: updated });
                          }}
                          title={isVisible ? 'إخفاء البيت' : 'إظهار البيت'}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd0b8] text-[#3b322b] hover:bg-[#f7f3ed]"
                        >
                          {isVisible ? (
                            <Eye className="h-4 w-4 text-emerald-700" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-[#74665a]" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setPoetry({
                              verses: moveItem(content.poetry.verses, idx, -1),
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === content.poetry.verses.length - 1}
                          onClick={() =>
                            setPoetry({
                              verses: moveItem(content.poetry.verses, idx, 1),
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPoetry({
                              verses: content.poetry.verses.filter(
                                (_, i) => i !== idx,
                              ),
                            })
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="الشطر الأول (صدر البيت)"
                        value={verse.firstHemistich}
                        onChange={(e) => {
                          const updated = content.poetry.verses.map((v, i) =>
                            i === idx
                              ? { ...v, firstHemistich: e.target.value }
                              : v,
                          );
                          setPoetry({ verses: updated });
                        }}
                        className={adminInputClass}
                      />
                      <input
                        type="text"
                        placeholder="الشطر الثاني (عجز البيت)"
                        value={verse.secondHemistich}
                        onChange={(e) => {
                          const updated = content.poetry.verses.map((v, i) =>
                            i === idx
                              ? { ...v, secondHemistich: e.target.value }
                              : v,
                          );
                          setPoetry({ verses: updated });
                        }}
                        className={adminInputClass}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'countdown':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <AdminToggle
                checked={vis.countdownSeconds}
                onChange={(next) => setVisibility({ countdownSeconds: next })}
                label="إظهار خانة الثواني"
              />
              <AdminToggle
                checked={vis.addToCalendar}
                onChange={(next) => setVisibility({ addToCalendar: next })}
                label="إظهار أزرار إضافة للتقويم (Google / ICS)"
              />
            </div>
            <AdminField label="عنوان قسم العد التنازلي">
              <input
                type="text"
                value={content.countdownHeading}
                onChange={(e) =>
                  setContent({ countdownHeading: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
          </div>
        );

      case 'schedule':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <AdminToggle
                checked={vis.scheduleTimeline}
                onChange={(next) => setVisibility({ scheduleTimeline: next })}
                label="الخط الزمني"
              />
              <AdminToggle
                checked={vis.scheduleVenueCard}
                onChange={(next) => setVisibility({ scheduleVenueCard: next })}
                label="بطاقة القاعة"
              />
              <AdminToggle
                checked={vis.scheduleMapEmbed}
                onChange={(next) => setVisibility({ scheduleMapEmbed: next })}
                label="الخريطة المصغرة"
              />
            </div>
            <AdminField label="عنوان القسم">
              <input
                type="text"
                value={content.scheduleHeading}
                onChange={(e) =>
                  setContent({ scheduleHeading: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#3b322b]">
                فقرات البرنامج ({content.schedule.length})
              </span>
              <button
                type="button"
                onClick={addScheduleItem}
                className={`${adminSecondaryButtonClass} min-h-[38px] px-3 text-xs`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة فقرة</span>
              </button>
            </div>

            {content.schedule.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-2 rounded-2xl border border-[#dfd0b8] bg-white p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#8f6d4c]">
                    فقرة #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setContent({
                          schedule: moveItem(content.schedule, idx, -1),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.schedule.length - 1}
                      onClick={() =>
                        setContent({
                          schedule: moveItem(content.schedule, idx, 1),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          schedule: content.schedule.filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="التوقيت (مثال: 8:30 م)"
                    value={item.time}
                    onChange={(e) => {
                      const next = content.schedule.map((s, i) =>
                        i === idx ? { ...s, time: e.target.value } : s,
                      );
                      setContent({ schedule: next });
                    }}
                    className={adminInputClass}
                  />
                  <input
                    type="text"
                    placeholder="عنوان الفقرة"
                    value={item.title}
                    onChange={(e) => {
                      const next = content.schedule.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s,
                      );
                      setContent({ schedule: next });
                    }}
                    className={`${adminInputClass} sm:col-span-2`}
                  />
                </div>
                <input
                  type="text"
                  placeholder="وصف مختصر"
                  value={item.desc}
                  onChange={(e) => {
                    const next = content.schedule.map((s, i) =>
                      i === idx ? { ...s, desc: e.target.value } : s,
                    );
                    setContent({ schedule: next });
                  }}
                  className={adminInputClass}
                />
              </div>
            ))}
          </div>
        );

      case 'gallery': {
        const atLimit = content.gallery.length >= features.maxGalleryPhotos;
        return (
          <div className="space-y-3">
            {!features.photoGallery && (
              <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                <span>ألبوم الصور متاح بدءاً من الباقة الملكية</span>
                <UpgradeLockBadge />
              </div>
            )}
            <AdminToggle
              checked={vis.galleryCaptions}
              onChange={(next) => setVisibility({ galleryCaptions: next })}
              label="إظهار تعليقات الصور"
            />
            <AdminField label="عنوان ألبوم الصور">
              <input
                type="text"
                value={content.galleryHeading}
                onChange={(e) =>
                  setContent({ galleryHeading: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>

            <div className="text-xs font-semibold text-[#74665a]">
              الصور المضافة: {content.gallery.length} / {features.maxGalleryPhotos}
            </div>

            {features.photoGallery && !atLimit && (
              <MediaUploaderBox
                label="إضافة صورة جديدة للألبوم"
                description="يمكنك قص وضبط الصورة قبل إضافتها للألبوم"
                scope="wedding"
                assetType="GALLERY_IMAGE"
                accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic"
                value={null}
                weddingId={draft.id}
                previewKind="image"
                enableImageCrop
                cropDefaultAspect="4:5"
                onUploaded={addGalleryPhoto}
              />
            )}

            <div className="space-y-2.5">
              {content.gallery.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-[#dfd0b8] bg-white p-3 sm:flex-row sm:items-center"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || 'صورة'}
                    className="h-20 w-full rounded-xl object-cover sm:w-24 sm:shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="text"
                      placeholder="وصف الصورة (اختياري)"
                      value={photo.caption ?? ''}
                      onChange={(e) => {
                        const next = content.gallery.map((g, i) =>
                          i === idx ? { ...g, caption: e.target.value } : g,
                        );
                        setContent({ gallery: next });
                      }}
                      className={adminInputClass}
                    />
                  </div>
                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setContent({
                          gallery: moveItem(content.gallery, idx, -1),
                        })
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.gallery.length - 1}
                      onClick={() =>
                        setContent({
                          gallery: moveItem(content.gallery, idx, 1),
                        })
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0b8] disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          gallery: content.gallery.filter((_, i) => i !== idx),
                        })
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'notes':
        return (
          <div className="space-y-3">
            <AdminField label="عنوان قسم الملاحظات">
              <input
                type="text"
                value={content.notesHeading}
                onChange={(e) => setContent({ notesHeading: e.target.value })}
                className={adminInputClass}
              />
            </AdminField>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#3b322b]">
                قائمة الهمسات ({content.notes.length})
              </span>
              <button
                type="button"
                onClick={addNoteItem}
                className={`${adminSecondaryButtonClass} min-h-[38px] px-3 text-xs`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة ملاحظة</span>
              </button>
            </div>

            {content.notes.map((note, idx) => (
              <div
                key={note.id}
                className="flex flex-col gap-2 rounded-2xl border border-[#dfd0b8] bg-white p-3 sm:flex-row sm:items-center"
              >
                <select
                  value={note.icon}
                  onChange={(e) => {
                    const next = content.notes.map((n, i) =>
                      i === idx ? { ...n, icon: e.target.value } : n,
                    );
                    setContent({ notes: next });
                  }}
                  className="min-h-[44px] rounded-2xl border border-[#dfd0b8] bg-[#f7f3ed] px-3 text-xs font-bold text-[#3b322b]"
                >
                  <option value="heart">قلب 🤍</option>
                  <option value="sparkles">بريق ✨</option>
                  <option value="camera">كاميرا 📷</option>
                  <option value="music">موسيقى 🎵</option>
                  <option value="gift">هدية 🎁</option>
                  <option value="info">تنبيه ℹ️</option>
                </select>
                <input
                  type="text"
                  value={note.text}
                  onChange={(e) => {
                    const next = content.notes.map((n, i) =>
                      i === idx ? { ...n, text: e.target.value } : n,
                    );
                    setContent({ notes: next });
                  }}
                  className={`${adminInputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setContent({
                      notes: content.notes.filter((_, i) => i !== idx),
                    })
                  }
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        );

      case 'wishes':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <AdminToggle
                checked={vis.wishesSubmissionForm}
                onChange={(next) =>
                  setVisibility({ wishesSubmissionForm: next })
                }
                label="نموذج كتابة تهنئة"
              />
              <AdminToggle
                checked={content.wishes.allowPublicSubmission}
                onChange={(next) =>
                  setContent({
                    wishes: { ...content.wishes, allowPublicSubmission: next },
                  })
                }
                label="السماح بإرسال تهاني جديدة"
              />
              <AdminToggle
                checked={content.wishes.requireModeration}
                onChange={(next) =>
                  setContent({
                    wishes: { ...content.wishes, requireModeration: next },
                  })
                }
                label="مراجعة التهاني قبل النشر"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminField label="عنوان حائط التهاني">
                <input
                  type="text"
                  value={content.wishes.headingAr}
                  onChange={(e) =>
                    setContent({
                      wishes: { ...content.wishes, headingAr: e.target.value },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="العنوان الفرعي">
                <input
                  type="text"
                  value={content.wishes.subtitleAr}
                  onChange={(e) =>
                    setContent({
                      wishes: { ...content.wishes, subtitleAr: e.target.value },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3b322b]">
                  <MessageSquareHeart className="h-4 w-4 text-[#8f6d4c]" />
                  <span>إدارة التهاني الواردة ({wishes.length})</span>
                </span>
              </div>

              {loadingWishes ? (
                <p className="py-3 text-xs text-[#74665a]">
                  جاري تحميل التهاني...
                </p>
              ) : wishes.length === 0 ? (
                <p className="py-3 text-xs text-[#74665a]">
                  لا توجد تهاني مرسلة بعد.
                </p>
              ) : (
                <div className="space-y-2">
                  {wishes.map((wish) => (
                    <div
                      key={wish.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#dfd0b8]/70 bg-[#f7f3ed]/50 p-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#3b322b]">
                            {wish.guestName}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              wish.isApproved
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {wish.isApproved ? 'ظاهرة للضيوف' : 'بانتظار الاعتماد'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#74665a]">
                          {wish.message}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleWishApproval(wish)}
                          className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-bold transition ${
                            wish.isApproved
                              ? 'border border-[#dfd0b8] bg-white text-[#74665a]'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {wish.isApproved ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>إخفاء</span>
                            </>
                          ) : (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>اعتماد</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWish(wish.id)}
                          aria-label="حذف التهنئة"
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 'rsvp':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <AdminToggle
                checked={vis.rsvpGuestCount}
                onChange={(next) => setVisibility({ rsvpGuestCount: next })}
                label="خانة عدد الأشخاص"
              />
              <AdminToggle
                checked={vis.rsvpMessage}
                onChange={(next) => setVisibility({ rsvpMessage: next })}
                label="خانة رسالة الضيف"
              />
              <AdminToggle
                checked={vis.rsvpWhatsappFallback}
                onChange={(next) =>
                  setVisibility({ rsvpWhatsappFallback: next })
                }
                label="زر واتساب المباشر"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminField label="عنوان قسم تأكيد الحضور">
                <input
                  type="text"
                  value={content.rsvp.headingAr}
                  onChange={(e) =>
                    setContent({
                      rsvp: { ...content.rsvp, headingAr: e.target.value },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="رقم واتساب استقبال التأكيدات">
                <input
                  type="text"
                  dir="ltr"
                  value={content.rsvp.whatsappNumber}
                  onChange={(e) =>
                    setContent({
                      rsvp: { ...content.rsvp, whatsappNumber: e.target.value },
                    })
                  }
                  placeholder="201000000000"
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="أقصى عدد مرافقين في الدعوة العامة">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={content.rsvp.maxGuestsPerInvite}
                  onChange={(e) =>
                    setContent({
                      rsvp: {
                        ...content.rsvp,
                        maxGuestsPerInvite: Math.max(
                          1,
                          Math.min(20, Number(e.target.value) || 1),
                        ),
                      },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="الاسم الافتراضي للضيف غير المسجل">
                <input
                  type="text"
                  value={content.rsvp.defaultGuestFallback}
                  onChange={(e) =>
                    setContent({
                      rsvp: {
                        ...content.rsvp,
                        defaultGuestFallback: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
            </div>

            <AdminToggle
              checked={content.rsvp.showWhatsappDirectButton}
              onChange={(next) =>
                setContent({
                  rsvp: { ...content.rsvp, showWhatsappDirectButton: next },
                })
              }
              label="إظهار خيار إرسال الرد عبر واتساب مباشرة"
            />
          </div>
        );

      case 'footer':
        return (
          <div className="space-y-3">
            <AdminToggle
              checked={vis.footerMonogram}
              onChange={(next) => setVisibility({ footerMonogram: next })}
              label="إظهار المونوجرام في التذييل"
            />
            <AdminField label="عبارة الختام والدعاء">
              <input
                type="text"
                value={content.footerBlessing}
                onChange={(e) => setContent({ footerBlessing: e.target.value })}
                className={adminInputClass}
              />
            </AdminField>
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Global / Cover & Hero Elements */}
      <AdminCard
        title="عناصر الغلاف والهيرو العلوية"
        subtitle="تحكم دقيق في كل تفصيلة داخل شاشة الترحيب والبطاقة الرئيسية"
      >
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
            <button
              type="button"
              onClick={() => toggleExpand('intro')}
              className="flex min-h-[44px] w-full items-center justify-between text-right"
            >
              <div>
                <div className="text-sm font-bold text-[#3b322b]">
                  شاشة الغلاف (Intro Cover) وزر الموسيقى
                </div>
                <div className="text-xs text-[#74665a]">
                  إظهار أو إخفاء اسم الضيف والتاريخ وتنبيه الصوت
                </div>
              </div>
              {expanded.intro ? (
                <ChevronUp className="h-5 w-5 text-[#8f6d4c]" />
              ) : (
                <ChevronDown className="h-5 w-5 text-[#8f6d4c]" />
              )}
            </button>

            {expanded.intro && (
              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#dfd0b8]/50 pt-3 sm:grid-cols-2">
                <AdminToggle
                  checked={vis.intro}
                  onChange={(next) => setVisibility({ intro: next })}
                  label="تفعيل شاشة الغلاف قبل الدخول"
                />
                <AdminToggle
                  checked={vis.introGuestPill}
                  onChange={(next) => setVisibility({ introGuestPill: next })}
                  label="إظهار شارة اسم الضيف على الغلاف"
                />
                <AdminToggle
                  checked={vis.introDate}
                  onChange={(next) => setVisibility({ introDate: next })}
                  label="إظهار تاريخ الفرح على الغلاف"
                />
                <AdminToggle
                  checked={vis.introSoundHint}
                  onChange={(next) => setVisibility({ introSoundHint: next })}
                  label="إظهار عبارة (افتح مع الموسيقى)"
                />
                <AdminToggle
                  checked={vis.musicToggle}
                  onChange={(next) => setVisibility({ musicToggle: next })}
                  label="زر التحكم العائم في الصوت/الموسيقى"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
            <button
              type="button"
              onClick={() => toggleExpand('hero')}
              className="flex min-h-[44px] w-full items-center justify-between text-right"
            >
              <div>
                <div className="text-sm font-bold text-[#3b322b]">
                  بطاقة الهيرو الرئيسية (Hero Card)
                </div>
                <div className="text-xs text-[#74665a]">
                  الفيديو، أقواس الزهور، Save The Date، شبكة التاريخ، ومؤشر التمرير
                </div>
              </div>
              {expanded.hero ? (
                <ChevronUp className="h-5 w-5 text-[#8f6d4c]" />
              ) : (
                <ChevronDown className="h-5 w-5 text-[#8f6d4c]" />
              )}
            </button>

            {expanded.hero && (
              <div className="mt-3 space-y-3 border-t border-[#dfd0b8]/50 pt-3">
                <AdminField label="عبارة Save The Date">
                  <input
                    type="text"
                    dir="ltr"
                    value={content.saveTheDateText}
                    onChange={(e) =>
                      setContent({ saveTheDateText: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <AdminToggle
                    checked={vis.hero}
                    onChange={(next) => setVisibility({ hero: next })}
                    label="إظهار بطاقة الهيرو بالكامل"
                  />
                  <AdminToggle
                    checked={vis.heroVideo}
                    onChange={(next) => setVisibility({ heroVideo: next })}
                    label="إظهار قوس الفيديو / الصورة"
                  />
                  <AdminToggle
                    checked={vis.heroFloralArch}
                    onChange={(next) => setVisibility({ heroFloralArch: next })}
                    label="إظهار قوس الزهور المتناظر"
                  />
                  <AdminToggle
                    checked={vis.heroSaveTheDate}
                    onChange={(next) =>
                      setVisibility({ heroSaveTheDate: next })
                    }
                    label="إظهار عبارة Save The Date"
                  />
                  <AdminToggle
                    checked={vis.heroDateGrid}
                    onChange={(next) => setVisibility({ heroDateGrid: next })}
                    label="إظهار جدول اليوم والشهر والسنة"
                  />
                  <AdminToggle
                    checked={vis.heroLocationPin}
                    onChange={(next) =>
                      setVisibility({ heroLocationPin: next })
                    }
                    label="إظهار دبوس واسم القاعة بالهيرو"
                  />
                  <AdminToggle
                    checked={vis.heroScrollCue}
                    onChange={(next) => setVisibility({ heroScrollCue: next })}
                    label="إظهار سهم التمرير للأسفل"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </AdminCard>

      {/* Dynamic Reorderable 10 Sections */}
      <AdminCard
        title="أقسام الدعوة وترتيبها"
        subtitle="أعِد ترتيب الأقسام بالأعلى والأسفل، أو عطّل أي قسم، أو افتح أي قسم لتعديل نصوصه وعناصره الفرعية"
        action={!features.sectionReordering ? <UpgradeLockBadge label="الترتيب في VIP" /> : undefined}
      >
        <div className="space-y-3">
          {draft.sectionOrder.map((sectionId, index) => {
            const meta = SECTION_META[sectionId];
            const isEnabled = vis[sectionId];
            const isOpen = Boolean(expanded[sectionId]);

            return (
              <div
                key={sectionId}
                className={`rounded-3xl border transition ${
                  isEnabled
                    ? 'border-[#c5a37b]/55 bg-[#fcfaf6]'
                    : 'border-[#dfd0b8]/70 bg-[#f7f3ed]/45 opacity-80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                  <button
                    type="button"
                    onClick={() => toggleExpand(sectionId)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-right"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f7f3ed] text-xs font-bold text-[#8f6d4c]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#3b322b]">
                        {meta.title}
                      </div>
                      <div className="truncate text-[11px] text-[#74665a]">
                        {meta.subtitle}
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#8f6d4c]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#8f6d4c]" />
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!features.sectionReordering || index === 0}
                      onClick={() =>
                        onPatch({
                          sectionOrder: moveItem(
                            draft.sectionOrder,
                            index,
                            -1,
                          ),
                        })
                      }
                      aria-label={`تحريك ${meta.title} لأعلى`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0b8] bg-white text-[#3b322b] disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={
                        !features.sectionReordering ||
                        index === draft.sectionOrder.length - 1
                      }
                      onClick={() =>
                        onPatch({
                          sectionOrder: moveItem(draft.sectionOrder, index, 1),
                        })
                      }
                      aria-label={`تحريك ${meta.title} لأسفل`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0b8] bg-white text-[#3b322b] disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      onClick={() =>
                        setVisibility({ [sectionId]: !isEnabled })
                      }
                      className={`inline-flex min-h-[40px] items-center rounded-xl px-3 text-xs font-bold transition ${
                        isEnabled
                          ? 'bg-[#8f6d4c] text-white'
                          : 'border border-[#dfd0b8] bg-white text-[#74665a]'
                      }`}
                    >
                      {isEnabled ? 'مُفعّل' : 'مُعطل'}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#dfd0b8]/60 bg-[#f7f3ed]/45 p-3.5 sm:p-4">
                    {renderSectionEditor(sectionId)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AdminCard>
    </div>
  );
}
