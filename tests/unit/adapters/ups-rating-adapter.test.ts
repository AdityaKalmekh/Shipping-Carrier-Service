import { UPSRatingAdapter } from '../../../src/adapters/ups/ups-rating-adapter';
import { IHTTPClient } from '../../../src/domain/interfaces/http-client.interface';
import { IAuthManager } from '../../../src/domain/interfaces/auth-manager.interface';
import { ConfigurationService } from '../../../src/infrastructure/configuration-service';
import { ValidationService } from '../../../src/validation/validation-service';
import { UPSTransformer } from '../../../src/adapters/ups/ups-transformer';
import { RateRequest } from '../../../src/domain/models/rate-request';
import { ServiceErrorClass } from '../../../src/domain/models/service-error';
import { ErrorCode } from '../../../src/domain/enums/error-code.enum';
import { CarrierType } from '../../../src/domain/enums/carrier-type.enum';
import { WeightUnit, DimensionUnit, Currency } from '../../../src/domain/enums/units.enum';
import { ServiceLevel } from '../../../src/domain/enums/service-level.enum';
import { UPSRateResponse } from '../../../src/adapters/ups/ups-models';

describe('UPSRatingAdapter', () => {
  let adapter: UPSRatingAdapter;
  let mockHttpClient: jest.Mocked<IHTTPClient>;
  let mockAuthManager: jest.Mocked<IAuthManager>;
  let mockConfigService: jest.Mocked<ConfigurationService>;
  let mockValidationService: jest.Mocked<ValidationService>;
  let transformer: UPSTransformer;

  const validRateRequest: RateRequest = {
    origin: {
      street1: '123 Main St',
      city: 'Los Angeles',
      state: 'CA',
      postalCode: '90001',
      country: 'US'
    },
    destination: {
      street1: '456 Oak Ave',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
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

  const mockUPSResponse: UPSRateResponse = {
    RateResponse: {
      Response: {
        ResponseStatus: {
          Code: '1',
          Description: 'Success'
        }
      },
      RatedShipment: [
        {
          Service: {
            Code: '03'
          },
          TotalCharges: {
            CurrencyCode: 'USD',
            MonetaryValue: '15.50'
          },
          TimeInTransit: {
            ServiceSummary: {
              EstimatedArrival: {
                Date: '20240115'
              }
            }
          }
        }
      ]
    }
  };

  beforeEach(() => {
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
      getUpsRatingApiUrl: jest.fn().mockReturnValue('https://api.ups.com/rating'),
      getUpsClientId: jest.fn().mockReturnValue('test-client-id'),
      getUpsClientSecret: jest.fn().mockReturnValue('test-client-secret')
    } as unknown as jest.Mocked<ConfigurationService>;

    mockValidationService = {
      validateRateRequest: jest.fn().mockReturnValue({ valid: true })
    } as jest.Mocked<ValidationService>;

    transformer = new UPSTransformer();

    adapter = new UPSRatingAdapter(
      mockHttpClient,
      mockAuthManager,
      mockConfigService,
      transformer,
      mockValidationService
    );
  });

  describe('getRates', () => {
    it('should return normalized rate responses for successful request', async () => {
      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockResolvedValue(mockUPSResponse);

      const result = await adapter.getRates(validRateRequest);

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        carrier: CarrierType.UPS,
        serviceLevel: '03',
        serviceName: 'UPS Ground',
        totalCost: 15.50,
        currency: Currency.USD
      });
      expect(result[0].estimatedDeliveryDate).toBeInstanceOf(Date);
    });

    it('should validate request before making API call', async () => {
       
      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockResolvedValue(mockUPSResponse);

      await adapter.getRates(validRateRequest);
      expect(mockValidationService.validateRateRequest).toHaveBeenCalledWith(validRateRequest);
    });

    it('should throw VALIDATION_ERROR when request is invalid', async () => {
       
      mockValidationService.validateRateRequest.mockReturnValue({
        valid: false,
        errors: [
          { field: 'origin.postalCode', message: 'Required', code: 'invalid_type' }
        ]
      });

      await expect(adapter.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);
      await expect(adapter.getRates(validRateRequest)).rejects.toMatchObject({
        code: ErrorCode.VALIDATION_ERROR,
        carrier: CarrierType.UPS
      });

      expect(mockHttpClient.post).not.toHaveBeenCalled();
    });

    it('should call UPS API with correct authentication header', async () => {
       
      mockAuthManager.getAccessToken.mockResolvedValue('test-access-token');
      mockHttpClient.post.mockResolvedValue(mockUPSResponse);

      await adapter.getRates(validRateRequest);

      expect(mockHttpClient.post).toHaveBeenCalledWith(
        'https://api.ups.com/rating',
        expect.any(Object),
        expect.objectContaining({
          'Authorization': 'Bearer test-access-token',
          'Content-Type': 'application/json'
        })
      );
    });

    it('should handle request without service level (multi-service query)', async () => {
       
      const multiServiceResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            }
          },
          RatedShipment: [
            {
              Service: { Code: '03' },
              TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '15.50' }
            },
            {
              Service: { Code: '02' },
              TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '25.00' }
            },
            {
              Service: { Code: '01' },
              TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '45.00' }
            }
          ]
        }
      };

      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockResolvedValue(multiServiceResponse);

      const result = await adapter.getRates(validRateRequest);

      expect(result).toHaveLength(3);
      expect(result[0].serviceName).toBe('UPS Ground');
      expect(result[1].serviceName).toBe('UPS 2nd Day Air');
      expect(result[2].serviceName).toBe('UPS Next Day Air');
    });

    it('should handle request with service level (single-service query)', async () => {
       
      const requestWithServiceLevel: RateRequest = {
        ...validRateRequest,
        serviceLevel: ServiceLevel.GROUND
      };

      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockResolvedValue(mockUPSResponse);

      const result = await adapter.getRates(requestWithServiceLevel);

      expect(result).toHaveLength(1);
      expect(result[0].serviceLevel).toBe('03');
      expect(result[0].serviceName).toBe('UPS Ground');
    });

    it('should refresh token and retry on 401 error', async () => {
       
      const authError = new ServiceErrorClass({
        code: ErrorCode.AUTHENTICATION_ERROR,
        message: 'Unauthorized',
        details: { statusCode: 401 },
        timestamp: new Date()
      });

      mockAuthManager.getAccessToken.mockResolvedValueOnce('expired-token');
      mockAuthManager.refreshToken.mockResolvedValue('new-token');
      
      mockHttpClient.post
        .mockRejectedValueOnce(authError)
        .mockResolvedValueOnce(mockUPSResponse);

      const result = await adapter.getRates(validRateRequest);

      expect(mockAuthManager.refreshToken).toHaveBeenCalled();
      expect(mockHttpClient.post).toHaveBeenCalledTimes(2);
      expect(result).toHaveLength(1);
    });

    it('should throw error if token refresh also fails', async () => {
       
      const authError = new ServiceErrorClass({
        code: ErrorCode.AUTHENTICATION_ERROR,
        message: 'Unauthorized',
        details: { statusCode: 401 },
        timestamp: new Date()
      });

      mockAuthManager.getAccessToken.mockResolvedValue('expired-token');
      mockAuthManager.refreshToken.mockResolvedValue('new-token');
      
      mockHttpClient.post.mockRejectedValue(authError);

      await expect(adapter.getRates(validRateRequest)).rejects.toThrow(ServiceErrorClass);
      expect(mockAuthManager.refreshToken).toHaveBeenCalled();
    });

    it('should map UPS error response to CARRIER_ERROR', async () => {
       
      const upsError = {
        response: {
          errors: [
            {
              code: 'INVALID_ADDRESS',
              message: 'Invalid destination address'
            }
          ]
        }
      };

      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockRejectedValue(upsError);

      await expect(adapter.getRates(validRateRequest)).rejects.toMatchObject({
        code: ErrorCode.CARRIER_ERROR,
        message: 'Invalid destination address',
        carrier: CarrierType.UPS,
        details: {
          carrierErrorCode: 'INVALID_ADDRESS'
        }
      });
    });

    it('should handle parsing errors', async () => {
       
      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockRejectedValue(new SyntaxError('Unexpected token'));

      await expect(adapter.getRates(validRateRequest)).rejects.toMatchObject({
        code: ErrorCode.PARSING_ERROR,
        message: 'Failed to parse UPS API response',
        carrier: CarrierType.UPS
      });
    });

    it('should add carrier context to ServiceError without carrier', async () => {
       
      const errorWithoutCarrier = new ServiceErrorClass({
        code: ErrorCode.NETWORK_ERROR,
        message: 'Network failure',
        timestamp: new Date()
      });

      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockRejectedValue(errorWithoutCarrier);

      await expect(adapter.getRates(validRateRequest)).rejects.toMatchObject({
        code: ErrorCode.NETWORK_ERROR,
        carrier: CarrierType.UPS
      });
    });

    it('should handle generic errors', async () => {
       
      mockAuthManager.getAccessToken.mockResolvedValue('test-token');
      mockHttpClient.post.mockRejectedValue(new Error('Unknown error'));

      await expect(adapter.getRates(validRateRequest)).rejects.toMatchObject({
        code: ErrorCode.CARRIER_ERROR,
        message: 'Unknown error',
        carrier: CarrierType.UPS
      });
    });
  });

  describe('validateRequest', () => {
    it('should delegate to ValidationService', () => {
       
      const expectedResult = { valid: true };
      mockValidationService.validateRateRequest.mockReturnValue(expectedResult);

      const result = adapter.validateRequest(validRateRequest);

      expect(result).toBe(expectedResult);
      expect(mockValidationService.validateRateRequest).toHaveBeenCalledWith(validRateRequest);
    });

    it('should return validation errors when request is invalid', () => {
       
      const expectedResult = {
        valid: false,
        errors: [
          { field: 'packages', message: 'Required', code: 'invalid_type' }
        ]
      };
      mockValidationService.validateRateRequest.mockReturnValue(expectedResult);

      const result = adapter.validateRequest(validRateRequest);

      expect(result).toEqual(expectedResult);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
    });
  });
});