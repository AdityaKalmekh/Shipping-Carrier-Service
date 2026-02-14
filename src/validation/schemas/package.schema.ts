import { z } from 'zod';
import { WeightUnit, DimensionUnit } from '../../domain/enums/units.enum';

export const packageSchema = z.object({
  weight: z.number().positive('Weight must be positive'),
  weightUnit: z.nativeEnum(WeightUnit, {
    errorMap: () => ({ message: 'Invalid weight unit' }),
  }),
  length: z.number().positive('Length must be positive'),
  width: z.number().positive('Width must be positive'),
  height: z.number().positive('Height must be positive'),
  dimensionUnit: z.nativeEnum(DimensionUnit, {
    errorMap: () => ({ message: 'Invalid dimension unit' }),
  }),
});

export type PackageSchema = z.infer<typeof packageSchema>;