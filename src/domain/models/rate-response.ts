import { CarrierType } from '../enums/carrier-type.enum';
import { Currency } from '../enums/units.enum';

export interface RateResponse {
  carrier: CarrierType;
  serviceLevel: string;
  serviceName: string;
  totalCost: number;
  currency: Currency;
  estimatedDeliveryDate?: Date;
  transitDays?: number;
}