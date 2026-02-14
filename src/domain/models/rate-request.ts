import { Address } from './address';
import { Package } from './package';
import { ServiceLevel } from '../enums/service-level.enum';

export interface RateRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: ServiceLevel;
  shipDate?: Date;
}
