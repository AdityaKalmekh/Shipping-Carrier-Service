import { CarrierAdapterFactory } from '../../../src/services/carrier-adapter-factory';
import { CarrierType } from '../../../src/domain/enums/carrier-type.enum';
import { ErrorCode } from '../../../src/domain/enums/error-code.enum';
import { ServiceErrorClass } from '../../../src/domain/models/service-error';
import { IHTTPClient } from '../../../src/domain/interfaces/http-client.interface';
import { IAuthManager } from '../../../src/domain/interfaces/auth-manager.interface';
import { ConfigurationService } from '../../../src/infrastructure/configuration-service';
import { ValidationService } from '../../../src/validation/validation-service';
import { UPSRatingAdapter } from '../../../src/adapters/ups/ups-rating-adapter';

describe('CarrierAdapterFactory', () => {
  let factory: CarrierAdapterFactory;
  let mockHttpClient: jest.Mocked<IHTTPClient>;
  let mockAuthManager: jest.Mocked<IAuthManager>;
  let mockConfigService: jest.Mocked<ConfigurationService>;
  let mockValidationService: jest.Mocked<ValidationService>;

  beforeEach(() => {
    // Create mock dependencies
    mockHttpClient = {
      post: jest.fn(),
      get: jest.fn()
    } as jest.Mocked<IHTTPClient>;

    mockAuthManager = {
      getAccessToken: jest.fn(),
      refreshToken: jest.fn(),
      clearCache: jest.fn()
    } as jest.Mocked<IAuthManager>;

    mockConfigService = {
      getUpsClientId: jest.fn(),
      getUpsClientSecret: jest.fn(),
      getUpsRatingApiUrl: jest.fn(),
      getUpsAuthUrl: jest.fn(),
      getRequestTimeoutMs: jest.fn(),
      getMaxRetryAttempts: jest.fn(),
      getTokenCacheBufferSeconds: jest.fn()
    } as unknown as jest.Mocked<ConfigurationService>;

    mockValidationService = {
      validateRateRequest: jest.fn()
    } as unknown as jest.Mocked<ValidationService>;

    factory = new CarrierAdapterFactory(
      mockHttpClient,
      mockAuthManager,
      mockConfigService,
      mockValidationService
    );
  });

  describe('createAdapter', () => {
    it('should create UPSRatingAdapter for CarrierType.UPS', () => {
      const adapter = factory.createAdapter(CarrierType.UPS);
      
      expect(adapter).toBeInstanceOf(UPSRatingAdapter);
    });

    it('should throw ServiceError for unsupported CarrierType.FEDEX', () => {
      expect(() => factory.createAdapter(CarrierType.FEDEX)).toThrow(ServiceErrorClass);
      
      try {
        factory.createAdapter(CarrierType.FEDEX);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect((error as ServiceErrorClass).message).toContain('FEDEX');
        expect((error as ServiceErrorClass).message).toContain('not yet supported');
        expect((error as ServiceErrorClass).details?.supportedCarriers).toEqual([CarrierType.UPS]);
        expect((error as ServiceErrorClass).details?.requestedCarrier).toBe(CarrierType.FEDEX);
      }
    });

    it('should throw ServiceError for unsupported CarrierType.USPS', () => {
      expect(() => factory.createAdapter(CarrierType.USPS)).toThrow(ServiceErrorClass);
      
      try {
        factory.createAdapter(CarrierType.USPS);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect((error as ServiceErrorClass).message).toContain('USPS');
        expect((error as ServiceErrorClass).message).toContain('not yet supported');
      }
    });

    it('should throw ServiceError for unsupported CarrierType.DHL', () => {
      expect(() => factory.createAdapter(CarrierType.DHL)).toThrow(ServiceErrorClass);
      
      try {
        factory.createAdapter(CarrierType.DHL);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect((error as ServiceErrorClass).message).toContain('DHL');
        expect((error as ServiceErrorClass).message).toContain('not yet supported');
      }
    });

    it('should throw ServiceError for unknown carrier type', () => {
      const unknownCarrier = 'UNKNOWN' as CarrierType;
      
      expect(() => factory.createAdapter(unknownCarrier)).toThrow(ServiceErrorClass);
      
      try {
        factory.createAdapter(unknownCarrier);
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect((error as ServiceErrorClass).code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect((error as ServiceErrorClass).message).toContain('Unknown carrier type');
        expect((error as ServiceErrorClass).message).toContain('UNKNOWN');
      }
    });

    it('should create new UPSRatingAdapter instance on each call', () => {
      const adapter1 = factory.createAdapter(CarrierType.UPS);
      const adapter2 = factory.createAdapter(CarrierType.UPS);
      
      expect(adapter1).toBeInstanceOf(UPSRatingAdapter);
      expect(adapter2).toBeInstanceOf(UPSRatingAdapter);
      expect(adapter1).not.toBe(adapter2); // Different instances
    });
  });
});