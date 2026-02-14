import { ZodError } from 'zod';
import { rateRequestSchema } from './schemas';
import { RateRequest, ValidationResult, ValidationError } from '../domain/models';

// Runtime validation using Zod schemas.
export class ValidationService {
  validateRateRequest(request: RateRequest): ValidationResult {
    try {
      rateRequestSchema.parse(request);
      return { valid: true };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: ValidationError[] = error.errors.map((zodError) => ({
          field: zodError.path.join('.'),
          message: zodError.message,
          code: zodError.code,
        }));

        return {
          valid: false,
          errors,
        };
      }

      throw error;
    }
  }
}