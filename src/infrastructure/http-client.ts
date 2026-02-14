import axios, { AxiosError, AxiosInstance } from 'axios';
import { IHTTPClient } from '../domain/interfaces/http-client.interface';
import { ErrorCode } from '../domain/enums/error-code.enum';
import { ServiceErrorClass } from '../domain/models/service-error';
import { ConfigurationService } from './configuration-service';

// Thin wrapper around axios that adds retries and normalizes errors.
export class HTTPClient implements IHTTPClient {
  private axiosInstance: AxiosInstance;
  private maxRetryAttempts: number;

  constructor(configService: ConfigurationService) {
    this.maxRetryAttempts = configService.getMaxRetryAttempts();
    
    this.axiosInstance = axios.create({
      timeout: configService.getRequestTimeoutMs(),
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async post<T>(url: string, data: unknown, headers?: Record<string, string>): Promise<T> {
    return this.executeWithRetry(() => 
      this.axiosInstance.post<T>(url, data, { headers })
    );
  }

  async get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    return this.executeWithRetry(() => 
      this.axiosInstance.get<T>(url, { headers })
    );
  }

  private async executeWithRetry<T>(
    requestFn: () => Promise<{ data: T }>,
    attempt: number = 1
  ): Promise<T> {
    try {
      const response = await requestFn();
      return response.data;
    } catch (error) {
      const shouldRetry = this.shouldRetry(error, attempt);
      
      if (shouldRetry && attempt < this.maxRetryAttempts) {
        const delayMs = this.calculateBackoffDelay(attempt);
        await this.delay(delayMs);
        return this.executeWithRetry(requestFn, attempt + 1);
      }
      
      throw this.convertToServiceError(error);
    }
  }

  // Retry on network errors and the first 5xx response. Do not retry 4xx or timeouts.
  private shouldRetry(error: unknown, attempt: number): boolean {
    if (attempt >= this.maxRetryAttempts) {
      return false;
    }

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (!axiosError.response && axiosError.code !== 'ECONNABORTED') {
        return true;
      }
      
      if (axiosError.response && axiosError.response.status >= 500) {
        return attempt === 1;
      }
    }
    
    return false;
  }

  private calculateBackoffDelay(attempt: number): number {
    return Math.pow(2, attempt - 1) * 1000;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private convertToServiceError(error: unknown): ServiceErrorClass {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.code === 'ECONNABORTED') {
        return new ServiceErrorClass({
          code: ErrorCode.TIMEOUT_ERROR,
          message: 'Request timeout exceeded',
          details: {
            originalError: error,
            statusCode: undefined
          },
          timestamp: new Date()
        });
      }
      
      if (!axiosError.response) {
        return new ServiceErrorClass({
          code: ErrorCode.NETWORK_ERROR,
          message: axiosError.message || 'Network error occurred',
          details: {
            originalError: error
          },
          timestamp: new Date()
        });
      }
      
      const statusCode = axiosError.response.status;
      
      if (statusCode === 429) {
        const retryAfter = axiosError.response.headers['retry-after'];
        return new ServiceErrorClass({
          code: ErrorCode.RATE_LIMIT_ERROR,
          message: 'Rate limit exceeded',
          details: {
            originalError: error,
            statusCode,
            retryAfter: retryAfter ? parseInt(retryAfter, 10) : undefined
          },
          timestamp: new Date()
        });
      }
      
      if (statusCode === 401) {
        return new ServiceErrorClass({
          code: ErrorCode.AUTHENTICATION_ERROR,
          message: 'Authentication failed',
          details: {
            originalError: error,
            statusCode
          },
          timestamp: new Date()
        });
      }
      
      if (statusCode >= 400 && statusCode < 500) {
        return new ServiceErrorClass({
          code: ErrorCode.VALIDATION_ERROR,
          message: `Client error: ${axiosError.message}`,
          details: {
            originalError: error,
            statusCode
          },
          timestamp: new Date()
        });
      }
      
      if (statusCode >= 500) {
        return new ServiceErrorClass({
          code: ErrorCode.CARRIER_ERROR,
          message: `Server error: ${axiosError.message}`,
          details: {
            originalError: error,
            statusCode
          },
          timestamp: new Date()
        });
      }
    }
    
    return new ServiceErrorClass({
      code: ErrorCode.NETWORK_ERROR,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      details: {
        originalError: error
      },
      timestamp: new Date()
    });
  }
}