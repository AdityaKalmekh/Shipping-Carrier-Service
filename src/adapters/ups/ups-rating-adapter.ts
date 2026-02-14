import { ICarrierAdapter } from '../../domain/interfaces/carrier-adapter.interface';
import { IHTTPClient } from '../../domain/interfaces/http-client.interface';
import { IAuthManager } from '../../domain/interfaces/auth-manager.interface';
import { RateRequest } from '../../domain/models/rate-request';
import { RateResponse } from '../../domain/models/rate-response';
import { ValidationResult } from '../../domain/models/validation-result';
import { ServiceErrorClass } from '../../domain/models/service-error';
import { ErrorCode } from '../../domain/enums/error-code.enum';
import { CarrierType } from '../../domain/enums/carrier-type.enum';
import { ConfigurationService } from '../../infrastructure/configuration-service';
import { ValidationService } from '../../validation/validation-service';
import { UPSTransformer } from './ups-transformer';
import { UPSRateResponse, UPSErrorResponse } from './ups-models';

// Adapter for the UPS Rating API. Keeps UPS-specific shapes and errors out of the domain layer.
export class UPSRatingAdapter implements ICarrierAdapter {
  private httpClient: IHTTPClient;
  private authManager: IAuthManager;
  private configService: ConfigurationService;
  private validationService: ValidationService;
  private transformer: UPSTransformer;

  constructor(
    httpClient: IHTTPClient,
    authManager: IAuthManager,
    configService: ConfigurationService,
    transformer: UPSTransformer,
    validationService?: ValidationService
  ) {
    this.httpClient = httpClient;
    this.authManager = authManager;
    this.configService = configService;
    this.transformer = transformer;
    this.validationService = validationService || new ValidationService();
  }

  async getRates(request: RateRequest): Promise<RateResponse[]> {
    const validationResult = this.validateRequest(request);
    if (!validationResult.valid) {
      throw new ServiceErrorClass({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid rate request',
        details: {
          validationErrors: validationResult.errors
        },
        carrier: CarrierType.UPS,
        timestamp: new Date()
      });
    }

    const upsRequest = this.transformer.transformRateRequest(request);
    const accessToken = await this.authManager.getAccessToken();

    try {
      const response = await this.callUPSRatingAPI(upsRequest, accessToken);
      return this.transformer.parseRateResponse(response);
    } catch (error) {
      if (this.is401Error(error)) {
        return this.retryWithRefreshedToken(upsRequest);
      }
      
      throw this.handleUPSError(error);
    }
  }

  validateRequest(request: RateRequest): ValidationResult {
    return this.validationService.validateRateRequest(request);
  }

  private async callUPSRatingAPI(
    upsRequest: unknown,
    accessToken: string
  ): Promise<UPSRateResponse> {
    const url = this.configService.getUpsRatingApiUrl();
    
    const headers = {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    };

    return this.httpClient.post<UPSRateResponse>(url, upsRequest, headers);
  }

  private is401Error(error: unknown): boolean {
    if (error instanceof ServiceErrorClass) {
      return error.code === ErrorCode.AUTHENTICATION_ERROR && 
             error.details?.statusCode === 401;
    }
    return false;
  }

  private async retryWithRefreshedToken(upsRequest: unknown): Promise<RateResponse[]> {
    try {
      const newAccessToken = await this.authManager.refreshToken();
      const response = await this.callUPSRatingAPI(upsRequest, newAccessToken);
      return this.transformer.parseRateResponse(response);
    } catch (retryError) {
      throw this.handleUPSError(retryError);
    }
  }

  private handleUPSError(error: unknown): ServiceErrorClass {
    if (error instanceof ServiceErrorClass) {
      if (!error.carrier) {
        return new ServiceErrorClass({
          code: error.code,
          message: error.message,
          details: error.details,
          carrier: CarrierType.UPS,
          timestamp: error.timestamp
        });
      }
      return error;
    }

    if (this.isUPSErrorResponse(error)) {
      const firstError = error.response.errors[0];
      
      return new ServiceErrorClass({
        code: ErrorCode.CARRIER_ERROR,
        message: firstError.message || 'UPS API error',
        details: {
          originalError: error,
          carrierErrorCode: firstError.code
        },
        carrier: CarrierType.UPS,
        timestamp: new Date()
      });
    }

    if (error instanceof SyntaxError) {
      return new ServiceErrorClass({
        code: ErrorCode.PARSING_ERROR,
        message: 'Failed to parse UPS API response',
        details: {
          originalError: error
        },
        carrier: CarrierType.UPS,
        timestamp: new Date()
      });
    }

    return new ServiceErrorClass({
      code: ErrorCode.CARRIER_ERROR,
      message: error instanceof Error ? error.message : 'Unknown UPS error',
      details: {
        originalError: error
      },
      carrier: CarrierType.UPS,
      timestamp: new Date()
    });
  }

  private isUPSErrorResponse(error: unknown): error is UPSErrorResponse {
    return (
      typeof error === 'object' &&
      error !== null &&
      'response' in error &&
      typeof (error as any).response === 'object' &&
      'errors' in (error as any).response &&
      Array.isArray((error as any).response.errors) &&
      (error as any).response.errors.length > 0
    );
  }
}
