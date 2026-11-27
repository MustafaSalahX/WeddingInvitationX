import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../auth/auth.guards';
import { parseWithZod } from '../common/zod';
import {
  CreateThemeSchema,
  ImportThemeSchema,
  ThemesService,
  UpdateThemeSchema,
} from './themes.service';

@Controller('super-admin/themes')
@UseGuards(SuperAdminGuard)
export class ThemesController {
  constructor(private readonly themesService: ThemesService) {}

  @Get()
  listAll() {
    return this.themesService.listAll();
  }

  @Post('import')
  async importJson(@Body() body: unknown) {
    const dto = parseWithZod(ImportThemeSchema, body);
    return this.themesService.importJson(dto);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.themesService.getById(id);
  }

  @Post()
  async create(@Body() body: unknown) {
    const dto = parseWithZod(CreateThemeSchema, body);
    return this.themesService.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpdateThemeSchema, body);
    return this.themesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.themesService.remove(id);
  }

  @Post(':id/clone')
  clone(@Param('id') id: string) {
    return this.themesService.clone(id);
  }

  @Get(':id/export')
  exportJson(@Param('id') id: string) {
    return this.themesService.exportJson(id);
  }
}
