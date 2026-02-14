import { ConfigurationService } from '../../../src/infrastructure/configuration-service';
import { ServiceErrorClass } from '../../../src/domain/models/service-error';
import { ErrorCode } from '../../../src/domain/enums/error-code.enum';

describe('ConfigurationService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('successful configuration loading', () => {
    it('should load all required environment variables', () => {
      process.env.UPS_CLIENT_ID = 'test_client_id';
      process.env.UPS_CLIENT_SECRET = 'test_client_secret';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';
      process.env.REQUEST_TIMEOUT_MS = '5000';
      process.env.MAX_RETRY_ATTEMPTS = '2';
      process.env.TOKEN_CACHE_BUFFER_SECONDS = '60';
      process.env.LOG_LEVEL = 'debug';

      const config = new ConfigurationService();

      expect(config.getUpsClientId()).toBe('test_client_id');
      expect(config.getUpsClientSecret()).toBe('test_client_secret');
      expect(config.getUpsRatingApiUrl()).toBe('https://test.ups.com/rating');
      expect(config.getUpsAuthUrl()).toBe('https://test.ups.com/oauth');
      expect(config.getRequestTimeoutMs()).toBe(5000);
      expect(config.getMaxRetryAttempts()).toBe(2);
      expect(config.getTokenCacheBufferSeconds()).toBe(60);
      expect(config.getLogLevel()).toBe('debug');
    });

    it('should use default values for optional configuration', () => {
      process.env.UPS_CLIENT_ID = 'test_client_id';
      process.env.UPS_CLIENT_SECRET = 'test_client_secret';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';

      const config = new ConfigurationService();

      expect(config.getRequestTimeoutMs()).toBe(30000);
      expect(config.getMaxRetryAttempts()).toBe(3);
      expect(config.getTokenCacheBufferSeconds()).toBe(300);
      expect(config.getLogLevel()).toBe('info');
    });
  });

  describe('missing required variables', () => {
    it('should throw CONFIGURATION_ERROR when UPS_CLIENT_ID is missing', () => {
      process.env.UPS_CLIENT_SECRET = 'test_secret';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';

      expect(() => new ConfigurationService()).toThrow(ServiceErrorClass);
      
      try {
        new ConfigurationService();
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect(serviceError.message).toContain('UPS_CLIENT_ID');
      }
    });

    it('should throw CONFIGURATION_ERROR when UPS_CLIENT_SECRET is missing', () => {
      process.env.UPS_CLIENT_ID = 'test_id';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';

      try {
        new ConfigurationService();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect(serviceError.message).toContain('UPS_CLIENT_SECRET');
      }
    });

    it('should throw CONFIGURATION_ERROR when UPS_RATING_API_URL is missing', () => {
      process.env.UPS_CLIENT_ID = 'test_id';
      process.env.UPS_CLIENT_SECRET = 'test_secret';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';

      try {
        new ConfigurationService();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect(serviceError.message).toContain('UPS_RATING_API_URL');
      }
    });

    it('should throw CONFIGURATION_ERROR when UPS_AUTH_URL is missing', () => {
      process.env.UPS_CLIENT_ID = 'test_id';
      process.env.UPS_CLIENT_SECRET = 'test_secret';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';

      try {
        new ConfigurationService();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect(serviceError.message).toContain('UPS_AUTH_URL');
      }
    });

    it('should list all missing variables in error message', () => {
      delete process.env.UPS_CLIENT_ID;
      delete process.env.UPS_CLIENT_SECRET;
      delete process.env.UPS_RATING_API_URL;
      delete process.env.UPS_AUTH_URL;

      try {
        new ConfigurationService();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CONFIGURATION_ERROR);
        expect(serviceError.message).toContain('UPS_CLIENT_ID');
        expect(serviceError.message).toContain('UPS_CLIENT_SECRET');
        expect(serviceError.message).toContain('UPS_RATING_API_URL');
        expect(serviceError.message).toContain('UPS_AUTH_URL');
        expect(serviceError.details?.originalError).toEqual({
          missingVariables: ['UPS_CLIENT_ID', 'UPS_CLIENT_SECRET', 'UPS_RATING_API_URL', 'UPS_AUTH_URL']
        });
      }
    });
  });

  describe('type-safe getters', () => {
    beforeEach(() => {
      process.env.UPS_CLIENT_ID = 'test_id';
      process.env.UPS_CLIENT_SECRET = 'test_secret';
      process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
      process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';
    });

    it('should return string values for credential getters', () => {
      const config = new ConfigurationService();
      
      expect(typeof config.getUpsClientId()).toBe('string');
      expect(typeof config.getUpsClientSecret()).toBe('string');
      expect(typeof config.getUpsRatingApiUrl()).toBe('string');
      expect(typeof config.getUpsAuthUrl()).toBe('string');
    });

    it('should return number values for numeric configuration', () => {
      const config = new ConfigurationService();
      
      expect(typeof config.getRequestTimeoutMs()).toBe('number');
      expect(typeof config.getMaxRetryAttempts()).toBe('number');
      expect(typeof config.getTokenCacheBufferSeconds()).toBe('number');
    });

    it('should parse numeric environment variables correctly', () => {
      process.env.REQUEST_TIMEOUT_MS = '15000';
      process.env.MAX_RETRY_ATTEMPTS = '5';
      process.env.TOKEN_CACHE_BUFFER_SECONDS = '120';

      const config = new ConfigurationService();
      
      expect(config.getRequestTimeoutMs()).toBe(15000);
      expect(config.getMaxRetryAttempts()).toBe(5);
      expect(config.getTokenCacheBufferSeconds()).toBe(120);
    });
  });
});