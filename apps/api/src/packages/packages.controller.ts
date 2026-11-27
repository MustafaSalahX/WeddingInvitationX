import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../auth/auth.guards';
import { parseWithZod } from '../common/zod';
import {
  CreatePackageSchema,
  PackagesService,
  SetPackageThemesSchema,
  UpdatePackageSchema,
} from './packages.service';

@Controller('super-admin/packages')
@UseGuards(SuperAdminGuard)
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  @Get()
  listAll() {
    return this.packagesService.listAll();
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.packagesService.getById(id);
  }

  @Post()
  create(@Body() body: unknown) {
    const dto = parseWithZod(CreatePackageSchema, body);
    return this.packagesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpdatePackageSchema, body);
    return this.packagesService.update(id, dto);
  }

  @Put(':id/themes')
  setThemes(@Param('id') id: string, @Body() body: unknown) {
    const { themeIds } = parseWithZod(SetPackageThemesSchema, body);
    return this.packagesService.setThemes(id, themeIds);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.packagesService.remove(id);
  }
}
