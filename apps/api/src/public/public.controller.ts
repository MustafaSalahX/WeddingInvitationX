import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { SubmitRsvpSchema, SubmitWishSchema } from '@re/shared';
import type { Response } from 'express';
import { parseWithZod } from '../common/zod';
import { PublicService } from './public.service';

@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('home')
  getHome() {
    return this.publicService.getHomePayload();
  }

  @Get('gallery')
  getGallery() {
    return this.publicService.getGalleryPayload();
  }

  @Get('weddings/:slug')
  getWeddingBySlug(
    @Param('slug') slug: string,
    @Query('theme') theme?: string,
  ) {
    return this.publicService.getWeddingBySlug(slug, theme);
  }

  @Get('weddings/:slug/guest/:code')
  getGuestByCode(
    @Param('slug') slug: string,
    @Param('code') code: string,
    @Query('theme') theme?: string,
  ) {
    return this.publicService.resolveGuestByCode(slug, code, theme);
  }

  @Post('weddings/:slug/rsvp')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  submitRsvp(@Param('slug') slug: string, @Body() body: unknown) {
    const dto = parseWithZod(SubmitRsvpSchema, body);
    return this.publicService.submitRsvp(slug, dto);
  }

  @Post('weddings/:slug/wishes')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  submitWish(@Param('slug') slug: string, @Body() body: unknown) {
    const dto = parseWithZod(SubmitWishSchema, body);
    return this.publicService.submitWish(slug, dto);
  }

  @Get('weddings/:slug/calendar.ics')
  async downloadCalendar(
    @Param('slug') slug: string,
    @Res() res: Response,
  ) {
    const ics = await this.publicService.buildCalendarIcs(slug);
    const safeSlug = slug.replace(/[^a-z0-9-]/gi, '');
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeSlug || 'wedding'}.ics"`,
    );
    res.send(ics);
  }
}
