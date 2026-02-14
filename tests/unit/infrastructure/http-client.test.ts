import axios from 'axios';
import { HTTPClient } from '../../../src/infrastructure/http-client';
import { ConfigurationService } from '../../../src/infrastructure/configuration-service';
import { ServiceErrorClass } from '../../../src/domain/models/service-error';
import { ErrorCode } from '../../../src/domain/enums/error-code.enum';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockIsAxiosError = (value: boolean) => {
  (axios.isAxiosError as unknown as jest.Mock) = jest.fn().mockReturnValue(value);
};

describe('HTTPClient', () => {
  let httpClient: HTTPClient;
  let configService: ConfigurationService;
  let mockAxiosInstance: any;

  beforeEach(() => {
    process.env.UPS_CLIENT_ID = 'test_id';
    process.env.UPS_CLIENT_SECRET = 'test_secret';
    process.env.UPS_RATING_API_URL = 'https://test.ups.com/rating';
    process.env.UPS_AUTH_URL = 'https://test.ups.com/oauth';
    process.env.REQUEST_TIMEOUT_MS = '5000';
    process.env.MAX_RETRY_ATTEMPTS = '3';

    configService = new ConfigurationService();

    mockAxiosInstance = {
      post: jest.fn(),
      get: jest.fn()
    };

    mockedAxios.create = jest.fn().mockReturnValue(mockAxiosInstance);

    httpClient = new HTTPClient(configService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('successful requests', () => {
    it('should return data from successful POST request', async () => {
      const url = 'https://api.example.com/endpoint';
      const requestData = { key: 'value' };
      const responseData = { result: 'success' };
      mockAxiosInstance.post.mockResolvedValue({ data: responseData });

      const result = await httpClient.post(url, requestData);

      expect(result).toEqual(responseData);
      expect(mockAxiosInstance.post).toHaveBeenCalledWith(url, requestData, { headers: undefined });
    });

    it('should return data from successful GET request', async () => {
      const url = 'https://api.example.com/endpoint';
      const responseData = { result: 'success' };
      mockAxiosInstance.get.mockResolvedValue({ data: responseData });

      const result = await httpClient.get(url);

      expect(result).toEqual(responseData);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(url, { headers: undefined });
    });

    it('should pass custom headers to POST request', async () => {
      const url = 'https://api.example.com/endpoint';
      const requestData = { key: 'value' };
      const headers = { Authorization: 'Bearer token123' };
      const responseData = { result: 'success' };
      mockAxiosInstance.post.mockResolvedValue({ data: responseData });

      await httpClient.post(url, requestData, headers);
      expect(mockAxiosInstance.post).toHaveBeenCalledWith(url, requestData, { headers });
    });

    it('should pass custom headers to GET request', async () => {
      const url = 'https://api.example.com/endpoint';
      const headers = { Authorization: 'Bearer token123' };
      const responseData = { result: 'success' };
      mockAxiosInstance.get.mockResolvedValue({ data: responseData });

      await httpClient.get(url, headers);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(url, { headers });
    });
  });

  describe('timeout errors', () => {
    it('should throw TIMEOUT_ERROR when request times out', async () => {
      const url = 'https://api.example.com/endpoint';
      const timeoutError = {
        code: 'ECONNABORTED',
        message: 'timeout of 5000ms exceeded',
        isAxiosError: true
      };
      mockAxiosInstance.post.mockRejectedValue(timeoutError);
      mockIsAxiosError(true);
      await expect(httpClient.post(url, {})).rejects.toThrow(ServiceErrorClass);
      
      try {
        await httpClient.post(url, {});
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.TIMEOUT_ERROR);
        expect(serviceError.message).toContain('timeout');
      }
    });
  });

  describe('network errors', () => {
    it('should throw NETWORK_ERROR when network fails', async () => {
      const url = 'https://api.example.com/endpoint';
      const networkError = {
        message: 'Network Error',
        isAxiosError: true,
        response: undefined
      };
      mockAxiosInstance.get.mockRejectedValue(networkError);
      mockIsAxiosError(true);

      try {
        await httpClient.get(url);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.NETWORK_ERROR);
        expect(serviceError.message).toContain('Network Error');
      }
    });

    it('should retry network errors with exponential backoff', async () => {
      const url = 'https://api.example.com/endpoint';
      const networkError = {
        message: 'Network Error',
        isAxiosError: true,
        response: undefined,
        code: 'ENOTFOUND'
      };
      mockAxiosInstance.post
        .mockRejectedValueOnce(networkError)
        .mockRejectedValueOnce(networkError)
        .mockResolvedValueOnce({ data: { success: true } });
      mockIsAxiosError(true);

      const result = await httpClient.post(url, {});
      expect(result).toEqual({ success: true });
      expect(mockAxiosInstance.post).toHaveBeenCalledTimes(3);
    });
  });

  describe('HTTP status code errors', () => {
    it('should throw VALIDATION_ERROR for 4xx client errors', async () => {
      const url = 'https://api.example.com/endpoint';
      const clientError = {
        message: 'Bad Request',
        isAxiosError: true,
        response: {
          status: 400,
          data: { error: 'Invalid input' }
        }
      };
      mockAxiosInstance.post.mockRejectedValue(clientError);
      mockIsAxiosError(true);

      try {
        await httpClient.post(url, {});
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.VALIDATION_ERROR);
        expect(serviceError.details?.statusCode).toBe(400);
      }
    });

    it('should throw AUTHENTICATION_ERROR for 401 status', async () => {
      const url = 'https://api.example.com/endpoint';
      const authError = {
        message: 'Unauthorized',
        isAxiosError: true,
        response: {
          status: 401,
          data: { error: 'Invalid credentials' }
        }
      };
      mockAxiosInstance.get.mockRejectedValue(authError);
      mockIsAxiosError(true);
    
      try {
        await httpClient.get(url);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.AUTHENTICATION_ERROR);
        expect(serviceError.details?.statusCode).toBe(401);
      }
    });

    it('should throw RATE_LIMIT_ERROR for 429 status', async () => { 
      const url = 'https://api.example.com/endpoint';
      const rateLimitError = {
        message: 'Too Many Requests',
        isAxiosError: true,
        response: {
          status: 429,
          headers: { 'retry-after': '60' },
          data: { error: 'Rate limit exceeded' }
        }
      };
      mockAxiosInstance.post.mockRejectedValue(rateLimitError);
      mockIsAxiosError(true);

      try {
        await httpClient.post(url, {});
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.RATE_LIMIT_ERROR);
        expect(serviceError.details?.statusCode).toBe(429);
        expect(serviceError.details?.retryAfter).toBe(60);
      }
    });

    it('should throw CARRIER_ERROR for 5xx server errors', async () => {
      const url = 'https://api.example.com/endpoint';
      const serverError = {
        message: 'Internal Server Error',
        isAxiosError: true,
        response: {
          status: 500,
          data: { error: 'Server error' }
        }
      };
      mockAxiosInstance.get.mockRejectedValue(serverError);
      mockIsAxiosError(true);

      try {
        await httpClient.get(url);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.code).toBe(ErrorCode.CARRIER_ERROR);
        expect(serviceError.details?.statusCode).toBe(500);
      }
    });
  });

  describe('retry logic', () => {
    it('should retry 5xx errors once', async () => { 
      const url = 'https://api.example.com/endpoint';
      const serverError = {
        message: 'Internal Server Error',
        isAxiosError: true,
        response: {
          status: 500,
          data: { error: 'Server error' }
        }
      };
      mockAxiosInstance.post
        .mockRejectedValueOnce(serverError)
        .mockResolvedValueOnce({ data: { success: true } });
      mockIsAxiosError(true);
      const result = await httpClient.post(url, {});
      expect(result).toEqual({ success: true });
      expect(mockAxiosInstance.post).toHaveBeenCalledTimes(2);
    });

    it('should not retry 4xx client errors', async () => {
      const url = 'https://api.example.com/endpoint';
      const clientError = {
        message: 'Bad Request',
        isAxiosError: true,
        response: {
          status: 400,
          data: { error: 'Invalid input' }
        }
      };
      mockAxiosInstance.post.mockRejectedValue(clientError);
      mockIsAxiosError(true);

      try {
        await httpClient.post(url, {});
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect(mockAxiosInstance.post).toHaveBeenCalledTimes(1);
      }
    });

    it('should not retry timeout errors', async () => {
      const url = 'https://api.example.com/endpoint';
      const timeoutError = {
        code: 'ECONNABORTED',
        message: 'timeout exceeded',
        isAxiosError: true
      };
      mockAxiosInstance.get.mockRejectedValue(timeoutError);
      mockIsAxiosError(true);

      try {
        await httpClient.get(url);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect(mockAxiosInstance.get).toHaveBeenCalledTimes(1);
      }
    });

    it('should stop retrying after max attempts', async () => {  
      const url = 'https://api.example.com/endpoint';
      const networkError = {
        message: 'Network Error',
        isAxiosError: true,
        response: undefined,
        code: 'ENOTFOUND'
      };
      mockAxiosInstance.post.mockRejectedValue(networkError);
      mockIsAxiosError(true);

      try {
        await httpClient.post(url, {});
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        expect(mockAxiosInstance.post).toHaveBeenCalledTimes(3); // max attempts
      }
    });
  });

  describe('error details preservation', () => {
    it('should preserve original error in details', async () => {
      const url = 'https://api.example.com/endpoint';
      const originalError = {
        message: 'Network Error',
        isAxiosError: true,
        response: undefined
      };
      mockAxiosInstance.post.mockRejectedValue(originalError);
      mockIsAxiosError(true);

      try {
        await httpClient.post(url, {});
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.details?.originalError).toBeDefined();
      }
    });

    it('should include timestamp in error', async () => {
      const url = 'https://api.example.com/endpoint';
      const error = {
        message: 'Error',
        isAxiosError: true,
        response: undefined
      };
      mockAxiosInstance.get.mockRejectedValue(error);
      mockIsAxiosError(true);

      try {
        await httpClient.get(url);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceErrorClass);
        const serviceError = error as ServiceErrorClass;
        expect(serviceError.timestamp).toBeInstanceOf(Date);
      }
    });
  });
});