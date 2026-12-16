import { z } from 'zod';

export const subscribeNewsletterSchema = z
  .object({
    email: z
      .string({ required_error: 'El correo electrónico es requerido.' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido.')
      .max(255, 'El correo electrónico no puede superar 255 caracteres.'),
  })
  .strip();

export type SubscribeNewsletterDto = z.infer<typeof subscribeNewsletterSchema>;
