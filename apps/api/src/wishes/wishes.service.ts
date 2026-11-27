import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';

export const UpdateWishSchema = z.object({
  isApproved: z.boolean().optional(),
  guestName: z.string().trim().min(1).max(120).optional(),
  message: z.string().trim().min(2).max(600).optional(),
});

@Injectable()
export class WishesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    weddingId: string,
    status: 'all' | 'approved' | 'pending' = 'all',
  ) {
    const where: Prisma.WishWhereInput = { weddingId };
    if (status === 'approved') where.isApproved = true;
    if (status === 'pending') where.isApproved = false;

    const wishes = await this.prisma.wish.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return wishes.map((w) => ({
      id: w.id,
      weddingId: w.weddingId,
      guestId: w.guestId,
      guestName: w.guestName,
      message: w.message,
      isApproved: w.isApproved,
      createdAt: w.createdAt.toISOString(),
      updatedAt: w.updatedAt.toISOString(),
    }));
  }

  async update(
    weddingId: string,
    wishId: string,
    dto: z.infer<typeof UpdateWishSchema>,
  ) {
    const existing = await this.prisma.wish.findFirst({
      where: { id: wishId, weddingId },
    });
    if (!existing) {
      throw new NotFoundException('التهنئة غير موجودة');
    }

    const updated = await this.prisma.wish.update({
      where: { id: wishId },
      data: {
        isApproved: dto.isApproved,
        guestName: dto.guestName,
        message: dto.message,
      },
    });

    return {
      id: updated.id,
      weddingId: updated.weddingId,
      guestId: updated.guestId,
      guestName: updated.guestName,
      message: updated.message,
      isApproved: updated.isApproved,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async remove(weddingId: string, wishId: string) {
    const existing = await this.prisma.wish.findFirst({
      where: { id: wishId, weddingId },
    });
    if (!existing) {
      throw new NotFoundException('التهنئة غير موجودة');
    }

    await this.prisma.wish.delete({ where: { id: wishId } });
    return { ok: true, id: wishId };
  }
}
