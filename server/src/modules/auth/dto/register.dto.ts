import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(100, 'El nombre no puede superar 100 caracteres.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido.'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .max(128, 'La contraseña no puede superar 128 caracteres.'),
    passwordConfirmation: z
      .string()
      .min(8, 'La confirmación debe tener al menos 8 caracteres.'),
  })
  .strip()
  .superRefine((data, ctx) => {
    if (data.password !== data.passwordConfirmation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['passwordConfirmation'],
        message: 'Las contraseñas no coinciden.',
      });
    }
  });

export type RegisterDto = z.infer<typeof registerSchema>;
