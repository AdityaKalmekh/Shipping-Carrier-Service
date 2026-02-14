import { RateRequest } from '../models/rate-request';
import { RateResponse } from '../models/rate-response';
import { ValidationResult } from '../models/validation-result';

export interface ICarrierAdapter {
  getRates(request: RateRequest): Promise<RateResponse[]>;
  validateRequest(request: RateRequest): ValidationResult;
}
