export interface BaseRoleDefinition {
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
}

export interface BasePermissionDefinition {
  key: string;
  module: string;
  action: string;
  scope: 'ui' | 'own' | 'all';
  description: string;
}

export const BASE_ROLES: readonly BaseRoleDefinition[] = [
  {
    slug: 'customer',
    name: 'Cliente',
    description:
      'Cliente registrado con acceso a su carrito, direcciones y pedidos.',
    isSystem: true,
  },
  {
    slug: 'catalog_manager',
    name: 'Gestor de Catálogo',
    description:
      'Gestión de productos, variantes, categorías, marcas e inventario.',
    isSystem: false,
  },
  {
    slug: 'order_manager',
    name: 'Gestor de Pedidos',
    description: 'Gestión de pedidos, estados de envío y cupones.',
    isSystem: false,
  },
  {
    slug: 'support_agent',
    name: 'Agente de Soporte',
    description:
      'Consulta de pedidos y clientes para soporte sin permisos destructivos.',
    isSystem: false,
  },
  {
    slug: 'super_admin',
    name: 'Super Administrador',
    description: 'Control total del sistema, roles, permisos y usuarios.',
    isSystem: true,
  },
];

export const BASE_PERMISSIONS: readonly BasePermissionDefinition[] = [
  // Capa 1: Secciones/menús de UI
  {
    key: 'ui:admin:access',
    module: 'ui',
    action: 'access',
    scope: 'ui',
    description: 'Acceder al panel de administración',
  },
  {
    key: 'ui:catalog:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de catálogo en panel',
  },
  {
    key: 'ui:orders:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de pedidos en panel',
  },
  {
    key: 'ui:coupons:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de cupones en panel',
  },
  {
    key: 'ui:customers:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de clientes en panel',
  },
  {
    key: 'ui:roles:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de roles y permisos en panel',
  },
  {
    key: 'ui:audit:view',
    module: 'ui',
    action: 'view',
    scope: 'ui',
    description: 'Ver sección de auditoría en panel',
  },
  // Capa 2: Recursos y acciones
  {
    key: 'products:read',
    module: 'products',
    action: 'read',
    scope: 'all',
    description: 'Leer catálogo completo de productos',
  },
  {
    key: 'products:create',
    module: 'products',
    action: 'create',
    scope: 'all',
    description: 'Crear productos y variantes',
  },
  {
    key: 'products:update',
    module: 'products',
    action: 'update',
    scope: 'all',
    description: 'Actualizar productos y variantes',
  },
  {
    key: 'products:delete',
    module: 'products',
    action: 'delete',
    scope: 'all',
    description: 'Desactivar o eliminar productos',
  },
  {
    key: 'inventory:update',
    module: 'inventory',
    action: 'update',
    scope: 'all',
    description: 'Actualizar stock de variantes',
  },
  {
    key: 'categories:manage',
    module: 'categories',
    action: 'manage',
    scope: 'all',
    description: 'Gestionar categorías',
  },
  {
    key: 'brands:manage',
    module: 'brands',
    action: 'manage',
    scope: 'all',
    description: 'Gestionar marcas',
  },
  {
    key: 'cart:manage:own',
    module: 'cart',
    action: 'manage',
    scope: 'own',
    description: 'Gestionar carrito propio',
  },
  {
    key: 'addresses:manage:own',
    module: 'addresses',
    action: 'manage',
    scope: 'own',
    description: 'Gestionar direcciones propias',
  },
  {
    key: 'orders:create:own',
    module: 'orders',
    action: 'create',
    scope: 'own',
    description: 'Crear pedidos propios',
  },
  {
    key: 'orders:read:own',
    module: 'orders',
    action: 'read',
    scope: 'own',
    description: 'Ver pedidos propios',
  },
  {
    key: 'orders:read:all',
    module: 'orders',
    action: 'read',
    scope: 'all',
    description: 'Ver todos los pedidos',
  },
  {
    key: 'orders:update:status',
    module: 'orders',
    action: 'update',
    scope: 'all',
    description: 'Actualizar estado de pedidos',
  },
  {
    key: 'coupons:manage',
    module: 'coupons',
    action: 'manage',
    scope: 'all',
    description: 'Gestionar cupones',
  },
  {
    key: 'users:read',
    module: 'users',
    action: 'read',
    scope: 'all',
    description: 'Listar y consultar usuarios',
  },
  {
    key: 'users:assign_roles',
    module: 'users',
    action: 'assign_roles',
    scope: 'all',
    description: 'Asignar roles a usuarios',
  },
  {
    key: 'roles:read',
    module: 'roles',
    action: 'read',
    scope: 'all',
    description: 'Consultar roles y permisos',
  },
  {
    key: 'roles:manage',
    module: 'roles',
    action: 'manage',
    scope: 'all',
    description: 'Crear, editar y asignar permisos a roles',
  },
  {
    key: 'audit:read',
    module: 'audit',
    action: 'read',
    scope: 'all',
    description: 'Consultar registros de auditoría',
  },
];

export const BASE_ROLE_PERMISSIONS: Readonly<
  Record<string, readonly string[]>
> = {
  customer: [
    'cart:manage:own',
    'addresses:manage:own',
    'orders:create:own',
    'orders:read:own',
  ],
  catalog_manager: [
    'ui:admin:access',
    'ui:catalog:view',
    'products:read',
    'products:create',
    'products:update',
    'products:delete',
    'inventory:update',
    'categories:manage',
    'brands:manage',
  ],
  order_manager: [
    'ui:admin:access',
    'ui:orders:view',
    'ui:coupons:view',
    'orders:read:all',
    'orders:update:status',
    'coupons:manage',
  ],
  support_agent: [
    'ui:admin:access',
    'ui:orders:view',
    'ui:customers:view',
    'orders:read:all',
    'users:read',
  ],
  super_admin: BASE_PERMISSIONS.map((p) => p.key),
};
