import { registerSchema } from './register.dto';
import { loginSchema } from './login.dto';

describe('Auth DTOs (Zod)', () => {
  describe('registerSchema', () => {
    it('normaliza email y acepta registro válido de 8+ caracteres', () => {
      const parsed = registerSchema.parse({
        name: '  Ana Pérez  ',
        email: '  Ana@PetShop.Local ',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      });

      expect(parsed).toEqual({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      });
    });

    it('C3: rechaza contraseña de 7 caracteres', () => {
      const result = registerSchema.safeParse({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: '1234567',
        passwordConfirmation: '1234567',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.password).toBeDefined();
      }
    });

    it('C3: rechaza cuando passwordConfirmation no coincide', () => {
      const result = registerSchema.safeParse({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'OtraClave123!',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.flatten().fieldErrors.passwordConfirmation,
        ).toBeDefined();
      }
    });

    it('C4: ignora/elimina campos role o roles enviados por el cliente', () => {
      const parsed = registerSchema.parse({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
        role: 'super_admin',
        roles: ['super_admin', 'admin'],
      });

      expect(parsed).not.toHaveProperty('role');
      expect(parsed).not.toHaveProperty('roles');
    });
  });

  describe('loginSchema', () => {
    it('normaliza el email y exige contraseña no vacía', () => {
      const parsed = loginSchema.parse({
        email: '  Ana@PetShop.Local ',
        password: 'Secret123!',
      });

      expect(parsed).toEqual({
        email: 'ana@petshop.local',
        password: 'Secret123!',
      });
    });

    it('rechaza correo inválido y contraseña vacía', () => {
      const result = loginSchema.safeParse({
        email: 'no-es-correo',
        password: '',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.email).toBeDefined();
        expect(result.error.flatten().fieldErrors.password).toBeDefined();
      }
    });
  });
});
