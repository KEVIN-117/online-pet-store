import { z } from 'zod';

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido.'),
    password: z.string().min(1, 'La contraseña es obligatoria.'),
  })
  .strip();

export type LoginDto = z.infer<typeof loginSchema>;
