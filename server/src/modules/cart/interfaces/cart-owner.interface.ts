import { Request } from 'express';

export type CartOwner =
  | { type: 'user'; userId: number }
  | { type: 'guest'; sessionId: string; isNewSession?: boolean };

export interface CartRequest extends Request {
  cartOwner?: CartOwner;
}
