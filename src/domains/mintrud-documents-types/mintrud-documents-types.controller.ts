import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { MintrudDocumentTypeResponse } from './responses/mintrud-document-type.response';
import { MintrudDocumentsTypesService } from './mintrud-documents-types.service';

@ApiTags('Типы документов по классификатору минтруда')
@Controller('mintrud-documents-types')
export class MintrudDocumentsTypesController {
  constructor(private service: MintrudDocumentsTypesService) {}

  @ApiOperation({ summary: 'Получение списка всех типов' })
  @ApiOkResponse({ type: MintrudDocumentTypeResponse, isArray: true })
  @Get()
  async getAll() {
    const result = await this.service.findAll();

    return plainToClass(MintrudDocumentTypeResponse, result);
  }
}
