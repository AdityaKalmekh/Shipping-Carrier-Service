import { CarrierIntegrationService } from '../../../src/services/carrier-integration-service';
import { CarrierAdapterFactory } from '../../../src/services/carrier-adapter-factory';
import { ValidationService } from '../../../src/validation/validation-service';
import { ICarrierAdapter } from '../../../src/domain/interfaces/carrier-adapter.interface';
import { RateRequest, RateResponse, ServiceErrorClass } from '../../../src/domain/models';
import { CarrierType } from '../../../src/domain/enums/carrier-type.enum';
import { ErrorCode } from '../../../src/domain/enums/error-code.enum';
import { WeightUnit, DimensionUnit, Currency } from '../../../src/domain/enums/units.enum';

describe('CarrierIntegrationService', () => {
  let service: CarrierIntegrationService;
  let mockFactory: jest.Mocked<CarrierAdapterFactory>;
  let mockValidationService: jest.Mocked<ValidationService>;
  let mockAdapter: jest.Mocked<ICarrierAdapter>;
  let consoleErrorSpy: jest.SpyInstance;

  const validRateRequest: RateRequest = {
    origin: {
      street1: '123 Main St',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98101',
      country: 'US'
    },
    destination: {
      street1: '456 Oak Ave',
      city: 'Portland',
      state: 'OR',
      postalCode: '97201',
      country: 'US'
    },
    packages: [
      {
        weight: 10,
        weightUnit: WeightUnit.LBS,
        length: 12,
        width: 8,
        height: 6,
        dimensionUnit: DimensionUnit.IN
      }
    ]
  };

  const mockRateResponse: RateResponse = {
    carrier: CarrierType.UPS,
    serviceLevel: '03',
    serviceName: 'UPS Ground',
    totalCost: 15.50,
    currency: Currency.USD,
    transitDays: 3
  };

  beforeEach(() => {
    mockAdapter = {
      getRates: jest.fn(),
      validateRequest: jest.fn()
    } as jest.Mocked<ICarrierAdapter>;

    mockFactory = {
      createAdapter: jest.fn().mockReturnValue(mockAdapter)
    } as unknown as jest.Mocked<CarrierAdapterFactory>;

    mockValidationService = {
      validateRateRequest: jest.fn()
    } as unknown as jest.Mocked<ValidationService>;

    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    service = new CarrierIntegrationService(mockFactory, mockValidationService);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('getRates', () => {
    it('should successfully return rates for valid request', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      mockAdapter.getRates.mockResolvedValue([mockRateResponse]);

      const result = await service.getRates(validRateRequest);

      expect(mockValidationService.validateRateRequest).toHaveBeenCalledWith(validRateRequest);
      expect(mockFactory.createAdapter).toHaveBeenCalledWith(CarrierType.UPS);
      expect(mockAdapter.getRates).toHaveBeenCalledWith(validRateRequest);
      expect(result).toEqual([mockRateResponse]);
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('should use specified carrier type', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      mockAdapter.getRates.mockResolvedValue([mockRateResponse]);

      await service.getRates(validRateRequest, CarrierType.FEDEX);
      expect(mockFactory.createAdapter).toHaveBeenCalledWith(CarrierType.FEDEX);
    });

    it('should default to UPS when no carrier type specified', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      mockAdapter.getRates.mockResolvedValue([mockRateResponse]);

      await service.getRates(validRateRequest);
      expect(mockFactory.createAdapter).toHaveBeenCalledWith(CarrierType.UPS);
    });

    it('should throw validation error and log when request is invalid', async () => {
      const validationErrors = [
        { field: 'origin.postalCode', message: 'Invalid postal code', code: 'invalid_string' }
      ];
      mockValidationService.validateRateRequest.mockReturnValue({
        valid: false,
        errors: validationErrors
      });

      await expect(service.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);

      try {
        await service.getRates(validRateRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.VALIDATION_ERROR);
        expect((error as ServiceErrorClass).message).toBe('Rate request validation failed');
        expect((error as ServiceErrorClass).details?.validationErrors).toEqual(validationErrors);
      }

      expect(mockValidationService.validateRateRequest).toHaveBeenCalledWith(validRateRequest);
      expect(mockFactory.createAdapter).not.toHaveBeenCalled();
      expect(mockAdapter.getRates).not.toHaveBeenCalled();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Validation error:',
        expect.objectContaining({
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Rate request validation failed'
        })
      );
    });

    it('should re-throw ServiceError from adapter and log it', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      const adapterError = new ServiceErrorClass({
        code: ErrorCode.AUTHENTICATION_ERROR,
        message: 'Failed to authenticate with carrier',
        carrier: CarrierType.UPS,
        timestamp: new Date()
      });
      mockAdapter.getRates.mockRejectedValue(adapterError);
      await expect(service.getRates(validRateRequest)).rejects.toThrow(adapterError);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Service error:',
        expect.objectContaining({
          code: ErrorCode.AUTHENTICATION_ERROR,
          message: 'Failed to authenticate with carrier'
        })
      );
    });

    it('should normalize non-ServiceError to ServiceError and log it', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      const unexpectedError = new Error('Unexpected error');
      mockAdapter.getRates.mockRejectedValue(unexpectedError);

      await expect(service.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);

      try {
        await service.getRates(validRateRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CARRIER_ERROR);
        expect((error as ServiceErrorClass).message).toBe('Unexpected error');
        expect((error as ServiceErrorClass).carrier).toBe(CarrierType.UPS);
        expect((error as ServiceErrorClass).details?.originalError).toBe(unexpectedError);
      }

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Unexpected error:',
        expect.objectContaining({
          code: ErrorCode.CARRIER_ERROR,
          message: 'Unexpected error'
        })
      );
    });

    it('should normalize unknown error types to ServiceError', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      const unknownError = 'string error';
      mockAdapter.getRates.mockRejectedValue(unknownError);

      await expect(service.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);

      try {
        await service.getRates(validRateRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CARRIER_ERROR);
        expect((error as ServiceErrorClass).message).toBe('Unknown error occurred');
        expect((error as ServiceErrorClass).details?.originalError).toBe(unknownError);
      }
    });

    it('should handle factory errors and normalize them', async () => {
      mockValidationService.validateRateRequest.mockReturnValue({ valid: true });
      const factoryError = new Error('Factory failed to create adapter');
      mockFactory.createAdapter.mockImplementation(() => {
        throw factoryError;
      });

      await expect(service.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);

      try {
        await service.getRates(validRateRequest);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CARRIER_ERROR);
        expect((error as ServiceErrorClass).message).toBe('Factory failed to create adapter');
      }
    });
  });
});