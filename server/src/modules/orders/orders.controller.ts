import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../core/interfaces/authenticated-request.interface';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  PermissionsGuard,
  RequirePermissions,
} from '../auth/guards/permissions.guard';
import { RbacCacheService } from '../auth/services/rbac-cache.service';
import { CreateOrderDto, createOrderSchema } from './dto/create-order.dto';
import {
  ListOrdersQueryDto,
  listOrdersQuerySchema,
} from './dto/list-orders.dto';
import type {
  OrderResponse,
  PaginatedOrdersResponse,
} from './interfaces/order-responses.interface';
import { OrdersService } from './orders.service';

@Controller('v1/orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly rbacCache: RbacCacheService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(PermissionsGuard)
  @RequirePermissions('orders:create:own')
  async createOrder(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createOrderSchema)) dto: CreateOrderDto,
  ): Promise<OrderResponse> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    const rawHeader = req.headers?.['idempotency-key'];
    const idempotencyKey = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    return this.ordersService.createOrder(req.auth.userId, dto, idempotencyKey);
  }

  @Get()
  async listOrders(
    @Req() req: AuthenticatedRequest,
    @Query(new ZodValidationPipe(listOrdersQuerySchema))
    query: ListOrdersQueryDto,
  ): Promise<PaginatedOrdersResponse> {
    const { userId, canReadAll } = await this.resolveReadScope(req);
    return this.ordersService.listOrders(userId, canReadAll, query);
  }

  @Get(':orderId')
  async getOrderById(
    @Req() req: AuthenticatedRequest,
    @Param('orderId', ParseIntPipe) orderId: number,
  ): Promise<OrderResponse> {
    const { userId, canReadAll } = await this.resolveReadScope(req);
    return this.ordersService.getOrderById(userId, canReadAll, orderId);
  }

  private async resolveReadScope(
    req: AuthenticatedRequest,
  ): Promise<{ userId: number; canReadAll: boolean }> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    const userContext = await this.rbacCache.getUserAuthContext(
      req.auth.userId,
    );
    if (!userContext || !userContext.active) {
      throw new UnauthorizedException('Sesión inválida.');
    }

    const canReadAll = userContext.permissions.includes('orders:read:all');
    const canReadOwn = userContext.permissions.includes('orders:read:own');

    if (!canReadAll && !canReadOwn) {
      throw new ForbiddenException(
        'No tienes permisos para realizar esta acción.',
      );
    }

    return { userId: req.auth.userId, canReadAll };
  }
}
