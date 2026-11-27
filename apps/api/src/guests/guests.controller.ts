import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GuestGroupTag, RsvpStatus } from '@prisma/client';
import { CurrentWeddingAdmin } from '../auth/auth.decorators';
import { WeddingAdminGuard } from '../auth/auth.guards';
import type { WeddingAdminJwtPayload } from '../auth/auth.service';
import { parseWithZod } from '../common/zod';
import {
  BulkGuestIdsSchema,
  BulkImportGuestsSchema,
  CreateGuestSchema,
  GuestsService,
  UpdateGuestSchema,
} from './guests.service';

@Controller('wedding-admin/guests')
@UseGuards(WeddingAdminGuard)
export class GuestsController {
  constructor(private readonly guestsService: GuestsService) {}

  @Get()
  list(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Query('search') search?: string,
    @Query('rsvpStatus') rsvpStatus?: RsvpStatus,
    @Query('groupTag') groupTag?: GuestGroupTag,
    @Query('whatsappSent') whatsappSent?: 'all' | 'sent' | 'unsent',
  ) {
    return this.guestsService.list(weddingAdmin.weddingId, {
      search,
      rsvpStatus,
      groupTag,
      whatsappSent,
    });
  }

  @Get('stats')
  getStats(@CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload) {
    return this.guestsService.getStats(weddingAdmin.weddingId);
  }

  @Post()
  create(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(CreateGuestSchema, body);
    return this.guestsService.create(weddingAdmin.weddingId, dto);
  }

  @Post('bulk-import')
  @HttpCode(HttpStatus.OK)
  bulkImport(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(BulkImportGuestsSchema, body);
    return this.guestsService.bulkImport(weddingAdmin.weddingId, dto);
  }

  @Post('bulk-mark-sent')
  @HttpCode(HttpStatus.OK)
  bulkMarkSent(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(BulkGuestIdsSchema, body);
    return this.guestsService.bulkMarkSent(
      weddingAdmin.weddingId,
      dto.guestIds,
      dto.sent ?? true,
    );
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  bulkDelete(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(BulkGuestIdsSchema, body);
    return this.guestsService.bulkDelete(weddingAdmin.weddingId, dto.guestIds);
  }

  @Patch(':id')
  update(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(UpdateGuestSchema, body);
    return this.guestsService.update(weddingAdmin.weddingId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Param('id') id: string,
  ) {
    return this.guestsService.remove(weddingAdmin.weddingId, id);
  }
}
