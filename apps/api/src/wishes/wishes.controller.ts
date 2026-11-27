import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentWeddingAdmin } from '../auth/auth.decorators';
import { WeddingAdminGuard } from '../auth/auth.guards';
import type { WeddingAdminJwtPayload } from '../auth/auth.service';
import { parseWithZod } from '../common/zod';
import { UpdateWishSchema, WishesService } from './wishes.service';

@Controller('wedding-admin/wishes')
@UseGuards(WeddingAdminGuard)
export class WishesController {
  constructor(private readonly wishesService: WishesService) {}

  @Get()
  list(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Query('status') status?: 'all' | 'approved' | 'pending',
  ) {
    return this.wishesService.list(weddingAdmin.weddingId, status || 'all');
  }

  @Patch(':id')
  update(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(UpdateWishSchema, body);
    return this.wishesService.update(weddingAdmin.weddingId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Param('id') id: string,
  ) {
    return this.wishesService.remove(weddingAdmin.weddingId, id);
  }
}
