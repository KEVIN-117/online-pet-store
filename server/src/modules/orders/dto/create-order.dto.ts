import { z } from 'zod';

export const shippingAddressSchema = z
  .object({
    firstName: z
      .string({ required_error: 'El nombre es requerido.' })
      .trim()
      .min(1, 'El nombre es requerido.')
      .max(80, 'El nombre no puede superar 80 caracteres.'),
    lastName: z
      .string({ required_error: 'El apellido es requerido.' })
      .trim()
      .min(1, 'El apellido es requerido.')
      .max(80, 'El apellido no puede superar 80 caracteres.'),
    email: z
      .string({ required_error: 'El correo es requerido.' })
      .trim()
      .email('Ingresa un correo electrónico válido.'),
    phone: z
      .string({ required_error: 'El teléfono es requerido.' })
      .trim()
      .min(6, 'El teléfono debe tener al menos 6 caracteres.')
      .max(30, 'El teléfono no puede superar 30 caracteres.'),
    city: z
      .string({ required_error: 'La ciudad es requerida.' })
      .trim()
      .min(1, 'La ciudad es requerida.')
      .max(80, 'La ciudad no puede superar 80 caracteres.'),
    address: z
      .string({ required_error: 'La dirección es requerida.' })
      .trim()
      .min(3, 'La dirección debe tener al menos 3 caracteres.')
      .max(200, 'La dirección no puede superar 200 caracteres.'),
    references: z
      .string()
      .trim()
      .max(200, 'Las referencias no pueden superar 200 caracteres.')
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
  })
  .strip();

export const createOrderSchema = z
  .object({
    shippingAddress: shippingAddressSchema,
    paymentMethod: z.enum(['card', 'qr', 'transfer', 'cash_on_delivery'], {
      errorMap: () => ({
        message:
          'El método de pago debe ser card, qr, transfer o cash_on_delivery.',
      }),
    }),
    acceptTerms: z.literal(true, {
      errorMap: () => ({
        message: 'Debes aceptar los términos y condiciones para continuar.',
      }),
    }),
  })
  .strip();

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
