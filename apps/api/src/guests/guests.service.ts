import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Guest, GuestGroupTag, Prisma, RsvpStatus } from '@prisma/client';
import {
  PackageFeaturesSchema,
  computeEffectiveFeatures,
  normalizePhone,
} from '@re/shared';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';

export const CreateGuestSchema = z.object({
  displayName: z.string().trim().min(1, 'اسم الضيف مطلوب').max(120),
  phone: z.string().trim().max(32).nullable().optional(),
  plusOnesAllowed: z.number().int().min(0).max(20).optional().default(1),
  groupTag: z.nativeEnum(GuestGroupTag).optional().default(GuestGroupTag.OTHER),
  inviteCode: z.string().trim().min(2).max(40).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const UpdateGuestSchema = z.object({
  displayName: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(32).nullable().optional(),
  plusOnesAllowed: z.number().int().min(0).max(20).optional(),
  groupTag: z.nativeEnum(GuestGroupTag).optional(),
  rsvpStatus: z.nativeEnum(RsvpStatus).optional(),
  rsvpHeadcount: z.number().int().min(0).max(25).optional(),
  rsvpMessage: z.string().trim().max(600).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  whatsappSent: z.boolean().optional(),
});

export const BulkImportGuestsSchema = z.object({
  guests: z
    .array(
      z.object({
        displayName: z.string().trim().min(1).max(120),
        phone: z.string().trim().max(32).nullable().optional(),
        plusOnesAllowed: z.number().int().min(0).max(20).optional().default(1),
        groupTag: z
          .nativeEnum(GuestGroupTag)
          .optional()
          .default(GuestGroupTag.OTHER),
        inviteCode: z.string().trim().min(2).max(40).optional(),
        notes: z.string().trim().max(500).nullable().optional(),
      }),
    )
    .min(1)
    .max(500),
});

export const BulkGuestIdsSchema = z.object({
  guestIds: z.array(z.string().min(1)).min(1).max(500),
  sent: z.boolean().optional(),
});

function serializeAdminGuest(g: Guest) {
  return {
    id: g.id,
    weddingId: g.weddingId,
    inviteCode: g.inviteCode,
    displayName: g.displayName,
    phone: g.phone,
    plusOnesAllowed: g.plusOnesAllowed,
    groupTag: g.groupTag,
    rsvpStatus: g.rsvpStatus,
    rsvpHeadcount: g.rsvpHeadcount,
    rsvpMessage: g.rsvpMessage,
    rsvpAt: g.rsvpAt ? g.rsvpAt.toISOString() : null,
    openedCount: g.openedCount,
    firstOpenedAt: g.firstOpenedAt ? g.firstOpenedAt.toISOString() : null,
    lastOpenedAt: g.lastOpenedAt ? g.lastOpenedAt.toISOString() : null,
    whatsappSentAt: g.whatsappSentAt ? g.whatsappSentAt.toISOString() : null,
    inviteSent: g.whatsappSentAt !== null,
    notes: g.notes,
    createdAt: g.createdAt.toISOString(),
    updatedAt: g.updatedAt.toISOString(),
  };
}

@Injectable()
export class GuestsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getWeddingMaxGuests(weddingId: string): Promise<number> {
    const wedding = await this.prisma.wedding.findUnique({
      where: { id: weddingId },
      include: { package: true },
    });
    if (!wedding) {
      throw new NotFoundException('الدعوة غير موجودة');
    }
    const effective = computeEffectiveFeatures(
      PackageFeaturesSchema.parse(wedding.package.features),
      wedding.featureOverrides as Record<string, unknown> | null,
    );
    return effective.maxGuests;
  }

  private generateInviteCode(): string {
    return `G-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private normalizeInviteCode(raw: string): string {
    return raw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');
  }

  async list(
    weddingId: string,
    filters?: {
      search?: string;
      rsvpStatus?: RsvpStatus;
      groupTag?: GuestGroupTag;
      whatsappSent?: 'all' | 'sent' | 'unsent';
    },
  ) {
    const where: Prisma.GuestWhereInput = { weddingId };
    if (filters?.rsvpStatus) where.rsvpStatus = filters.rsvpStatus;
    if (filters?.groupTag) where.groupTag = filters.groupTag;
    if (filters?.whatsappSent === 'sent') {
      where.whatsappSentAt = { not: null };
    } else if (filters?.whatsappSent === 'unsent') {
      where.whatsappSentAt = null;
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { displayName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { inviteCode: { contains: q, mode: 'insensitive' } },
      ];
    }

    const guests = await this.prisma.guest.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
    });

    return guests.map(serializeAdminGuest);
  }

  async getStats(weddingId: string) {
    const [maxGuests, guests] = await Promise.all([
      this.getWeddingMaxGuests(weddingId),
      this.prisma.guest.findMany({
        where: { weddingId },
        select: {
          rsvpStatus: true,
          rsvpHeadcount: true,
          openedCount: true,
          whatsappSentAt: true,
          groupTag: true,
        },
      }),
    ]);

    const byGroup: Record<string, number> = {};
    let confirmed = 0;
    let declined = 0;
    let pending = 0;
    let confirmedHeadcount = 0;
    let openedCount = 0;
    let whatsappSentCount = 0;

    for (const g of guests) {
      byGroup[g.groupTag] = (byGroup[g.groupTag] || 0) + 1;
      if (g.rsvpStatus === 'CONFIRMED') {
        confirmed += 1;
        confirmedHeadcount += g.rsvpHeadcount;
      } else if (g.rsvpStatus === 'DECLINED') {
        declined += 1;
      } else {
        pending += 1;
      }
      if (g.openedCount > 0) openedCount += 1;
      if (g.whatsappSentAt !== null) whatsappSentCount += 1;
    }

    return {
      total: guests.length,
      confirmed,
      declined,
      pending,
      confirmedHeadcount,
      openedCount,
      whatsappSentCount,
      maxGuests,
      remainingSlots: Math.max(0, maxGuests - guests.length),
      byGroup,
    };
  }

  async create(weddingId: string, dto: z.infer<typeof CreateGuestSchema>) {
    const [maxGuests, currentCount] = await Promise.all([
      this.getWeddingMaxGuests(weddingId),
      this.prisma.guest.count({ where: { weddingId } }),
    ]);

    if (currentCount >= maxGuests) {
      throw new ForbiddenException(
        `تم الوصول للحد الأقصى لعدد المدعوين في باقتك (${maxGuests} مدعو)`,
      );
    }

    const inviteCode = dto.inviteCode
      ? this.normalizeInviteCode(dto.inviteCode)
      : this.generateInviteCode();

    const existing = await this.prisma.guest.findUnique({
      where: {
        weddingId_inviteCode: {
          weddingId,
          inviteCode,
        },
      },
    });
    if (existing) {
      throw new ConflictException(`كود الدعوة (${inviteCode}) مستخدم بالفعل`);
    }

    const normalizedPhone = dto.phone
      ? normalizePhone(dto.phone) || dto.phone.trim()
      : null;

    const guest = await this.prisma.guest.create({
      data: {
        weddingId,
        inviteCode,
        displayName: dto.displayName,
        phone: normalizedPhone,
        plusOnesAllowed: dto.plusOnesAllowed ?? 1,
        groupTag: dto.groupTag ?? GuestGroupTag.OTHER,
        notes: dto.notes ?? null,
      },
    });

    return serializeAdminGuest(guest);
  }

  async update(
    weddingId: string,
    guestId: string,
    dto: z.infer<typeof UpdateGuestSchema>,
  ) {
    const existing = await this.prisma.guest.findFirst({
      where: { id: guestId, weddingId },
    });
    if (!existing) {
      throw new NotFoundException('المدعو غير موجود');
    }

    const normalizedPhone =
      dto.phone === null
        ? null
        : dto.phone !== undefined
          ? normalizePhone(dto.phone) || dto.phone.trim()
          : undefined;

    const updated = await this.prisma.guest.update({
      where: { id: guestId },
      data: {
        displayName: dto.displayName,
        phone: normalizedPhone,
        plusOnesAllowed: dto.plusOnesAllowed,
        groupTag: dto.groupTag,
        rsvpStatus: dto.rsvpStatus,
        rsvpHeadcount: dto.rsvpHeadcount,
        rsvpMessage: dto.rsvpMessage,
        notes: dto.notes,
        whatsappSentAt:
          dto.whatsappSent === true
            ? existing.whatsappSentAt ?? new Date()
            : dto.whatsappSent === false
              ? null
              : undefined,
      },
    });

    return serializeAdminGuest(updated);
  }

  async remove(weddingId: string, guestId: string) {
    const existing = await this.prisma.guest.findFirst({
      where: { id: guestId, weddingId },
    });
    if (!existing) {
      throw new NotFoundException('المدعو غير موجود');
    }

    await this.prisma.guest.delete({ where: { id: guestId } });
    return { ok: true, id: guestId };
  }

  async bulkImport(
    weddingId: string,
    dto: z.infer<typeof BulkImportGuestsSchema>,
  ) {
    const [maxGuests, existingGuests] = await Promise.all([
      this.getWeddingMaxGuests(weddingId),
      this.prisma.guest.findMany({
        where: { weddingId },
        select: { inviteCode: true, phone: true },
      }),
    ]);

    const existingCodes = new Set(
      existingGuests.map((g) => g.inviteCode.toUpperCase()),
    );
    const toCreate: Prisma.GuestCreateManyInput[] = [];
    let skippedCount = 0;

    for (const item of dto.guests) {
      const candidateCode = item.inviteCode
        ? this.normalizeInviteCode(item.inviteCode)
        : this.generateInviteCode();

      if (existingCodes.has(candidateCode)) {
        skippedCount += 1;
        continue;
      }

      existingCodes.add(candidateCode);
      const normalizedPhone = item.phone
        ? normalizePhone(item.phone) || item.phone.trim()
        : null;

      toCreate.push({
        weddingId,
        inviteCode: candidateCode,
        displayName: item.displayName,
        phone: normalizedPhone,
        plusOnesAllowed: item.plusOnesAllowed ?? 1,
        groupTag: item.groupTag ?? GuestGroupTag.OTHER,
        notes: item.notes ?? null,
      });
    }

    if (existingGuests.length + toCreate.length > maxGuests) {
      throw new ForbiddenException(
        `استيراد ${toCreate.length} ضيف يتجاوز الحد الأقصى في باقتك (${maxGuests} مدعو، المتاح حالياً ${Math.max(0, maxGuests - existingGuests.length)})`,
      );
    }

    if (toCreate.length > 0) {
      await this.prisma.guest.createMany({
        data: toCreate,
        skipDuplicates: true,
      });
    }

    return {
      createdCount: toCreate.length,
      skippedCount,
      maxGuests,
    };
  }

  async bulkMarkSent(weddingId: string, guestIds: string[], sent = true) {
    const result = await this.prisma.guest.updateMany({
      where: {
        weddingId,
        id: { in: guestIds },
      },
      data: {
        whatsappSentAt: sent ? new Date() : null,
      },
    });
    return { updatedCount: result.count };
  }

  async bulkDelete(weddingId: string, guestIds: string[]) {
    const result = await this.prisma.guest.deleteMany({
      where: {
        weddingId,
        id: { in: guestIds },
      },
    });
    return { deletedCount: result.count };
  }
}
