import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { BillingStatementService } from '../../domains/billing-statements/billing-statements.service';
import { DocumentsService } from '../../domains/documents/documents.service';
import { CreateDocumentFrom1cDto } from '../../domains/documents/dto/create-document-1c.dto';
import { Permissions } from '../../domains/users/permissions/permissions.decorator';
import { FilesService } from '../../files/files.service';
import { FileResponse } from '../../files/responses/file.response';
import { Public } from '../../shared/decorators/public.decorator';
import { ApiKeyGuard } from '../api-key.guard';

import { ActivateIntegrationDto } from './dto/activate-integration.dto';
import { ConfirmSync1cEventsDto } from './dto/confirm-sync-1c-events.dto';
import { CreateBase64FileDto } from './dto/create-base64-file.dto';
import { Sync1cBillingStatementsListDto } from './dto/sync-billing-statements.dto';
import { Sync1cDepartmentsListDto } from './dto/sync-departments.dto';
import { Sync1cDocumentsTypesListDto } from './dto/sync-documents-types.dto';
import { Sync1cEmployeesListDto } from './dto/sync-employees.dto';
import { Sync1cOrganizationsListDto } from './dto/sync-organizations.dto';
import { Sync1cPeopleListDto } from './dto/sync-people.dto';
import { Sync1cPositionsListDto } from './dto/sync-positions.dto';
import { ConfirmSync1cEventsResponse } from './responses/confirm-sync-1c-events.response';
import { DocumentsTypesListItemResponse } from './responses/documents-types-list.response';
import { GenerateApiKeyResponse } from './responses/generate-api-key.response';
import { MintrudCodesListItemResponse } from './responses/mintrud-codes-list.response';
import { RoutesTemplatesListItemResponse } from './responses/routes-templates-list.response';
import { Sync1cEventResponse } from './responses/sync-1c-event.response';
import { SyncResultResponse } from './responses/sync-result.response';
import { Sync1cService } from './sync-1c.service';

const API_KEY_HEADER_NAME = 'X-API-Key';

@ApiTags('Модуль 1С')
@Controller({ path: '/spaces/:spaceId/1c' })
export class Sync1cController {
  constructor(
    private readonly service: Sync1cService,
    private readonly filesService: FilesService,
    private readonly documentsService: DocumentsService,
    private readonly billingStatementService: BillingStatementService,
  ) {}

  @ApiOperation({ summary: 'Получение API ключа для интеграции' })
  @ApiOkResponse({ type: GenerateApiKeyResponse })
  @Post('api-key')
  @Permissions('hr.settings.integrations')
  async generateApiKey(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const apiKey = await this.service.generateApiKey(spaceId);
    return plainToInstance(GenerateApiKeyResponse, { apiKey });
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Проверка соединения' })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @Get('connection')
  checkConnection() {
    return { result: true };
  }

  @ApiOperation({
    summary: 'Синхронизация должностей',
    description: 'Создание или обновление должностей из списка',
  })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @ApiOkResponse({ type: SyncResultResponse })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('positions')
  async syncPositions(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cPositionsListDto,
  ) {
    const result = await this.service.syncPositions(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({
    summary: 'Синхронизация отделов',
    description: 'Создание или обновление отделов из списка',
  })
  @ApiOkResponse({ type: SyncResultResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('departments')
  async syncDepartments(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cDepartmentsListDto,
  ) {
    const result = await this.service.syncDepartments(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({
    summary: 'Синхронизация организаций',
    description: 'Создание или обновление организаций из списка',
  })
  @ApiOkResponse({ type: SyncResultResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('organizations')
  async syncOrganizations(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cOrganizationsListDto,
  ) {
    const result = await this.service.syncOrganizations(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({ summary: 'Активация/деактивация интеграции для списка организаций' })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('organizations/integration')
  async activateIntegration(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: ActivateIntegrationDto,
  ) {
    await this.service.updateOrganizationIntegration(spaceId, dto);
  }

  @ApiOperation({
    summary: 'Синхронизация физ. лиц',
    description: 'Создание или обновление физ. лиц из списка',
  })
  @ApiOkResponse({ type: SyncResultResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('people')
  async syncPeople(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cPeopleListDto,
  ) {
    const result = await this.service.syncPeople(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({
    summary: 'Синхронизация сотрудников (мест работы)',
    description: 'Создание или обновление сотрудников (мест работы) из списка',
  })
  @ApiOkResponse({ type: SyncResultResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('employees')
  async syncEmployees(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cEmployeesListDto,
  ) {
    const result = await this.service.syncEmployees(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка видов документов' })
  @ApiOkResponse({ type: DocumentsTypesListItemResponse, isArray: true })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Get('documents-types')
  async getDocumentsTypes(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.getDocumentsTypes(spaceId);
    return plainToInstance(DocumentsTypesListItemResponse, result);
  }

  @ApiOperation({
    summary: 'Синхронизация видов документов',
    description: 'Создание или обновление видов документов из списка',
  })
  @ApiOkResponse({ type: SyncResultResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('documents-types')
  async syncDocumentsTypes(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cDocumentsTypesListDto,
  ) {
    const result = await this.service.syncDocumentsTypes(spaceId, items);
    return plainToInstance(SyncResultResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка шаблонов маршрутов' })
  @ApiOkResponse({ type: RoutesTemplatesListItemResponse, isArray: true })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Get('routes-templates')
  async getRoutesTemplates(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.getRoutesTemplates(spaceId);
    return plainToInstance(RoutesTemplatesListItemResponse, result);
  }

  @ApiOperation({ summary: 'Загрузка файла в хранилище' })
  @ApiOkResponse({ type: FileResponse })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('/files/upload')
  async uploadFile(@Body() { data, filename }: CreateBase64FileDto) {
    const result = await this.service.uploadBase64File(data, filename);
    return plainToInstance(FileResponse, result);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({
    summary: 'Создание документа',
    description: 'Создает документ и запускает процесс по переданному маршруту',
  })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('documents')
  async createDocument(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateDocumentFrom1cDto,
  ) {
    await this.documentsService.createFromSync1c(spaceId, dto);
    return { result: true };
  }

  @ApiOperation({ summary: 'Получение списка кодов по справочнику минтруда' })
  @ApiOkResponse({ type: MintrudCodesListItemResponse, isArray: true })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Get('mintrud-codes')
  async getMintrudCodes(@Param('spaceId', ParseUUIDPipe) _: string) {
    const result = await this.service.getMintrudCodes();
    return plainToInstance(MintrudCodesListItemResponse, result);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Получение списка неподтвержденных событий' })
  @ApiOkResponse({ type: Sync1cEventResponse, isArray: true })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @Get('events')
  async getUnconfirmedEvents(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return await this.service.getUnconfirmedEvents(spaceId);
  }

  @ApiOperation({ summary: 'Подтверждение получения и обработки событий' })
  @ApiOkResponse({ type: ConfirmSync1cEventsResponse })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('events/confirm')
  async confirmEvents(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { ids }: ConfirmSync1cEventsDto,
  ) {
    const count = await this.service.confirmEvents(spaceId, ids);
    return plainToInstance(ConfirmSync1cEventsResponse, { count });
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Создание/обновление расчетных листов списком' })
  @ApiHeader({ name: API_KEY_HEADER_NAME, required: true })
  @UseGuards(ApiKeyGuard)
  @Public()
  @HttpCode(200)
  @Post('billing-statements')
  async saveBillingStatements(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() { items }: Sync1cBillingStatementsListDto,
  ) {
    await this.billingStatementService.save1C(spaceId, items);
    return { result: true };
  }
}
