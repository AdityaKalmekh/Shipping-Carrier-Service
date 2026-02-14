import { z } from 'zod';
import { addressSchema } from './address.schema';
import { packageSchema } from './package.schema';
import { ServiceLevel } from '../../domain/enums/service-level.enum';

export const rateRequestSchema = z.object({
  origin: addressSchema,
  destination: addressSchema,
  packages: z.array(packageSchema).min(1, 'At least one package is required'),
  serviceLevel: z.nativeEnum(ServiceLevel).optional(),
  shipDate: z.date().optional(),
});

export type RateRequestSchema = z.infer<typeof rateRequestSchema>;