import { RateRequest, RateResponse, ServiceErrorClass } from '../domain/models';
import { ErrorCode } from '../domain/enums/error-code.enum';
import { CarrierType } from '../domain/enums/carrier-type.enum';
import { ValidationService } from '../validation/validation-service';
import { CarrierAdapterFactory } from './carrier-adapter-factory';

// Orchestrates validation, adapter selection, and error normalization.
export class CarrierIntegrationService {
  private factory: CarrierAdapterFactory;
  private validationService: ValidationService;

  constructor(
    factory: CarrierAdapterFactory,
    validationService: ValidationService
  ) {
    this.factory = factory;
    this.validationService = validationService;
  }

  async getRates(
    request: RateRequest,
    carrierType: CarrierType = CarrierType.UPS
  ): Promise<RateResponse[]> {
    try {
      const validationResult = this.validationService.validateRateRequest(request);
      
      if (!validationResult.valid) {
        const error = new ServiceErrorClass({
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Rate request validation failed',
          details: {
            validationErrors: validationResult.errors
          },
          timestamp: new Date()
        });
        
        console.error('Validation error:', error.toJSON());
        throw error;
      }

      const adapter = this.factory.createAdapter(carrierType);
      const rates = await adapter.getRates(request);

      return rates;

    } catch (error) {
      if (error instanceof ServiceErrorClass) {
        console.error('Service error:', error.toJSON());
        throw error;
      }

      const serviceError = new ServiceErrorClass({
        code: ErrorCode.CARRIER_ERROR,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        details: {
          originalError: error
        },
        carrier: carrierType,
        timestamp: new Date()
      });

      console.error('Unexpected error:', serviceError.toJSON());
      throw serviceError;
    }
  }
}
