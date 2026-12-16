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
