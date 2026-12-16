import {
  Injectable,
  PipeTransform,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { ZodType, ZodTypeDef } from 'zod';

@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T, ZodTypeDef, unknown>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const flattened = result.error.flatten();
      const errors: Record<string, string[]> = {};

      for (const [field, messages] of Object.entries(flattened.fieldErrors)) {
        if (Array.isArray(messages) && messages.length > 0) {
          errors[field] = messages.map(String);
        }
      }

      if (flattened.formErrors.length > 0) {
        errors._root = flattened.formErrors;
      }

      throw new UnprocessableEntityException({
        statusCode: 422,
        message: 'Validation failed',
        errors,
      });
    }

    return result.data;
  }
}
