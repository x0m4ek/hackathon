import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admin-auth';
import { EventConfigDto, ImportResultDto } from '../dto/event.dto';
import { EventImportService } from '../services/event-import.service';

@ApiTags('admin · events')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/events/import')
export class AdminImportController {
  constructor(private readonly importer: EventImportService) {}

  @Post()
  @HttpCode(200)
  @ApiOkResponse({
    type: ImportResultDto,
    description: 'Create or update a whole event from one config file',
  })
  import(@Body() body: EventConfigDto): Promise<ImportResultDto> {
    return this.importer.import(body);
  }
}
