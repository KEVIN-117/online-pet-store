import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../core/interfaces/authenticated-request.interface';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  PermissionsGuard,
  RequireAnyPermission,
  RequirePermissions,
} from '../auth/guards/permissions.guard';
import { CreateOrderDto, createOrderSchema } from './dto/create-order.dto';
import {
  ListOrdersQueryDto,
  listOrdersQuerySchema,
  orderIdParamSchema,
} from './dto/list-orders.dto';
import type {
  OrderResponse,
  PaginatedOrdersResponse,
} from './interfaces/order-responses.interface';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@Controller('v1/orders')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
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
  @RequireAnyPermission('orders:read:own', 'orders:read:all')
  async listOrders(
    @Req() req: AuthenticatedRequest,
    @Query(new ZodValidationPipe(listOrdersQuerySchema))
    query: ListOrdersQueryDto,
  ): Promise<PaginatedOrdersResponse> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    const canReadAll =
      req.auth.permissions?.includes('orders:read:all') ?? false;
    return this.ordersService.listOrders(req.auth.userId, canReadAll, query);
  }

  @Get(':orderId')
  @RequireAnyPermission('orders:read:own', 'orders:read:all')
  async getOrderById(
    @Req() req: AuthenticatedRequest,
    @Param('orderId', new ZodValidationPipe(orderIdParamSchema))
    orderId: number,
  ): Promise<OrderResponse> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    const canReadAll =
      req.auth.permissions?.includes('orders:read:all') ?? false;
    return this.ordersService.getOrderById(
      req.auth.userId,
      canReadAll,
      orderId,
    );
  }
}
