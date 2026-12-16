import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: number;
    permVersion: number;
    permissions?: string[];
  };
}
