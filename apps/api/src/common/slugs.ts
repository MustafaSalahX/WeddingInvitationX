import { BadRequestException } from '@nestjs/common';
import {
  DEFAULT_POSTER_CROP_CONFIG,
  DEFAULT_VIDEO_EDIT_CONFIG,
  PoetryConfigSchema,
  PosterCropConfigSchema,
  RsvpConfigSchema,
  VideoEditConfigSchema,
  WeddingContentConfigSchema,
  WishesConfigSchema,
  normalizePhone,
  type WeddingContentConfig,
} from '@re/shared';
import { z } from 'zod';

export const RESERVED_WEDDING_SLUGS = new Set([
  'admin',
  'super-admin',
  'gallery',
  'api',
  'assets',
  '_next',
]);

export const WeddingSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'الرابط لا يقل عن حرفين')
  .max(80, 'الرابط لا يتجاوز 80 حرفاً')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'الرابط يجب أن يحتوي على أحرف إنجليزية صغيرة وأرقام وشرطة (-)',
  );

export function assertUnreservedSlug(slug: string): void {
  if (RESERVED_WEDDING_SLUGS.has(slug.toLowerCase())) {
    throw new BadRequestException(
      'هذا الرابط محجوز للنظام، يرجى اختيار رابط آخر',
    );
  }
}

export const PartialWeddingContentConfigSchema = WeddingContentConfigSchema.partial().extend({
  poetry: PoetryConfigSchema.partial().optional(),
  rsvp: RsvpConfigSchema.partial().optional(),
  wishes: WishesConfigSchema.partial().optional(),
  videoEdit: VideoEditConfigSchema.partial().optional(),
  posterCrop: PosterCropConfigSchema.partial().optional(),
});

export type PartialWeddingContentConfig = z.output<
  typeof PartialWeddingContentConfigSchema
>;

export function mergeWeddingContentConfig(
  current: WeddingContentConfig,
  incoming: PartialWeddingContentConfig,
): WeddingContentConfig {
  const nextRsvp = incoming.rsvp
    ? {
        ...current.rsvp,
        ...incoming.rsvp,
        whatsappNumber: incoming.rsvp.whatsappNumber
          ? normalizePhone(incoming.rsvp.whatsappNumber) ||
            incoming.rsvp.whatsappNumber
          : current.rsvp.whatsappNumber,
      }
    : current.rsvp;

  const nextVideoEdit = incoming.videoEdit
    ? {
        ...(current.videoEdit ?? DEFAULT_VIDEO_EDIT_CONFIG),
        ...incoming.videoEdit,
      }
    : current.videoEdit;

  const nextPosterCrop = incoming.posterCrop
    ? {
        ...(current.posterCrop ?? DEFAULT_POSTER_CROP_CONFIG),
        ...incoming.posterCrop,
      }
    : current.posterCrop;

  return WeddingContentConfigSchema.parse({
    ...current,
    ...incoming,
    poetry: incoming.poetry
      ? { ...current.poetry, ...incoming.poetry }
      : current.poetry,
    rsvp: nextRsvp,
    wishes: incoming.wishes
      ? { ...current.wishes, ...incoming.wishes }
      : current.wishes,
    videoEdit: nextVideoEdit,
    posterCrop: nextPosterCrop,
  });
}
