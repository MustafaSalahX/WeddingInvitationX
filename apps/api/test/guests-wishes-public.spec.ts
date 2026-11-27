import { ForbiddenException } from '@nestjs/common';
import { GuestGroupTag, RsvpStatus } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { DEFAULT_AHMED_REHAM_CONTENT } from '@re/shared';
import { GuestsService } from '../src/guests/guests.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { PublicService } from '../src/public/public.service';
import { WishesService } from '../src/wishes/wishes.service';
import {
  makeGuestRecord,
  makePackageRecord,
  makeWeddingRecord,
} from './fixtures';

describe('Guests, Public Open Tracking, RSVP, Wishes & Calendar ICS', () => {
  let guestsService: GuestsService;
  let wishesService: WishesService;
  let publicService: PublicService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      wedding: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      guest: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        createMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        deleteMany: jest.fn(),
        delete: jest.fn(),
      },
      wish: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      theme: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      package: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      platformSettings: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GuestsService,
        WishesService,
        PublicService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    guestsService = moduleRef.get(GuestsService);
    wishesService = moduleRef.get(WishesService);
    publicService = moduleRef.get(PublicService);
  });

  it('bulk imports guests, normalizes Egyptian phone numbers, skips duplicates, and enforces maxGuests', async () => {
    const basicPkg = makePackageRecord('basic', {
      features: { ...makePackageRecord('basic').features, maxGuests: 2 },
    });
    const wedding = makeWeddingRecord({ package: basicPkg });
    prismaMock.wedding.findUnique.mockResolvedValue(wedding);

    // 1 existing guest, maxGuests = 2 -> importing 2 new guests must throw 403
    prismaMock.guest.findMany.mockResolvedValueOnce([
      { inviteCode: 'EXISTING-1', phone: '201000000001' },
    ]);

    await expect(
      guestsService.bulkImport(wedding.id, {
        guests: [
          {
            displayName: 'ضيف جديد 1',
            phone: '01012345678',
            plusOnesAllowed: 1,
            groupTag: GuestGroupTag.FRIENDS,
          },
          {
            displayName: 'ضيف جديد 2',
            phone: '01112345678',
            plusOnesAllowed: 1,
            groupTag: GuestGroupTag.FRIENDS,
          },
        ],
      }),
    ).rejects.toThrow(ForbiddenException);

    // Importing 1 duplicate + 1 new guest succeeds and normalizes Egyptian phone
    prismaMock.guest.findMany.mockResolvedValueOnce([
      { inviteCode: 'EXISTING-1', phone: '201000000001' },
    ]);
    prismaMock.guest.createMany.mockResolvedValueOnce({ count: 1 });

    const res = await guestsService.bulkImport(wedding.id, {
      guests: [
        {
          displayName: 'مكرر',
          inviteCode: 'EXISTING-1',
          plusOnesAllowed: 1,
          groupTag: GuestGroupTag.OTHER,
        },
        {
          displayName: 'أ. محمود علي',
          phone: '01098765432',
          plusOnesAllowed: 2,
          groupTag: GuestGroupTag.VIP,
        },
      ],
    });

    expect(res.createdCount).toBe(1);
    expect(res.skippedCount).toBe(1);
    expect(prismaMock.guest.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            displayName: 'أ. محمود علي',
            phone: '201098765432',
            groupTag: GuestGroupTag.VIP,
          }),
        ],
      }),
    );
  });

  it('tracks guest invite opens and increments openedCount', async () => {
    const wedding = makeWeddingRecord();
    const guest = makeGuestRecord({ openedCount: 0, firstOpenedAt: null });

    prismaMock.wedding.findUnique.mockResolvedValueOnce(wedding);
    prismaMock.guest.findUnique.mockResolvedValueOnce(guest);
    prismaMock.guest.update.mockResolvedValueOnce({
      ...guest,
      openedCount: 1,
      firstOpenedAt: new Date('2026-11-22T12:00:00.000Z'),
      lastOpenedAt: new Date('2026-11-22T12:00:00.000Z'),
    });

    const result = await publicService.resolveGuestByCode(
      'ahmed-reham',
      'AHMED-KARIM',
    );

    expect(prismaMock.guest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: guest.id },
        data: expect.objectContaining({
          openedCount: { increment: 1 },
        }),
      }),
    );
    expect(result.guest?.openedCount).toBe(1);
    expect(result.guest?.inviteCode).toBe('AHMED-KARIM');
  });

  it('records RSVP with clamped headcount and returns WhatsApp forward URL', async () => {
    const wedding = makeWeddingRecord();
    const guest = makeGuestRecord({ plusOnesAllowed: 2 }); // max 3 people total

    prismaMock.wedding.findUnique.mockResolvedValueOnce(wedding);
    prismaMock.guest.findFirst.mockResolvedValueOnce(guest);
    prismaMock.guest.update.mockImplementationOnce(async ({ data }: any) => ({
      ...guest,
      ...data,
    }));

    const res = await publicService.submitRsvp('ahmed-reham', {
      inviteCode: 'AHMED-KARIM',
      guestName: 'د. كريم الشرقاوي',
      status: 'CONFIRMED',
      headcount: 10, // exceeds plusOnesAllowed + 1 (3)
      message: 'ألف مبروك!',
    });

    expect(res.guest.rsvpStatus).toBe(RsvpStatus.CONFIRMED);
    expect(res.guest.rsvpHeadcount).toBe(3);
    expect(res.whatsappUrl).toContain('https://wa.me/201000000000?text=');
  });

  it('creates moderated wishes as pending and lets wedding admin approve them', async () => {
    const wedding = makeWeddingRecord({
      contentConfig: {
        ...DEFAULT_AHMED_REHAM_CONTENT,
        wishes: {
          ...DEFAULT_AHMED_REHAM_CONTENT.wishes,
          requireModeration: true,
        },
      },
    });
    prismaMock.wedding.findUnique.mockResolvedValueOnce(wedding);
    prismaMock.wish.create.mockResolvedValueOnce({
      id: 'wish-new-1',
      weddingId: wedding.id,
      guestId: null,
      guestName: 'ندى حسن',
      message: 'ربنا يسعدكم يا رب',
      isApproved: false,
      createdAt: new Date('2026-11-22T12:10:00.000Z'),
      updatedAt: new Date('2026-11-22T12:10:00.000Z'),
    });

    const submitted = await publicService.submitWish('ahmed-reham', {
      guestName: 'ندى حسن',
      message: 'ربنا يسعدكم يا رب',
    });

    expect(submitted.isApproved).toBe(false);
    expect(submitted.pendingApproval).toBe(true);

    // Wedding admin approves wish
    prismaMock.wish.findFirst.mockResolvedValueOnce({
      id: 'wish-new-1',
      weddingId: wedding.id,
    });
    prismaMock.wish.update.mockResolvedValueOnce({
      id: 'wish-new-1',
      weddingId: wedding.id,
      guestId: null,
      guestName: 'ندى حسن',
      message: 'ربنا يسعدكم يا رب',
      isApproved: true,
      createdAt: new Date('2026-11-22T12:10:00.000Z'),
      updatedAt: new Date('2026-11-22T12:11:00.000Z'),
    });

    const approved = await wishesService.update(wedding.id, 'wish-new-1', {
      isApproved: true,
    });
    expect(approved.isApproved).toBe(true);
  });

  it('generates valid RFC 5545 calendar.ics output', async () => {
    const wedding = makeWeddingRecord();
    prismaMock.wedding.findUnique.mockResolvedValueOnce(wedding);

    const ics = await publicService.buildCalendarIcs('ahmed-reham');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART:20261224T170000Z');
    expect(ics).toContain('DTEND:20261224T210000Z');
    expect(ics).toContain('SUMMARY:حفل زفاف أحمد و ريهام | Ahmed & Reham');
    expect(ics).toContain('LOCATION:قاعة اللؤلؤة الملكية - التجمع الخامس — القاهرة');
    expect(ics).toContain('GEO:30.0074;31.4913');
    expect(ics).toContain('END:VEVENT');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('returns compatible home payload with homeMode, primaryWeddingSlug, wedding, and gallery', async () => {
    prismaMock.theme.findMany = jest.fn().mockResolvedValue([]);
    prismaMock.package.findMany = jest.fn().mockResolvedValue([]);
    prismaMock.wedding.findMany = jest.fn().mockResolvedValue([]);
    prismaMock.wedding.findUnique.mockResolvedValue(null);

    const home = await publicService.getHomePayload();
    expect(home.homeMode).toBe('primary_wedding');
    expect(home.primaryWeddingSlug).toBe('ahmed-reham');
    expect(home.wedding?.slug).toBe('ahmed-reham');
    expect(home.gallery?.themes.length).toBeGreaterThanOrEqual(4);
    expect(home.gallery?.packages.length).toBeGreaterThanOrEqual(3);
  });
});
