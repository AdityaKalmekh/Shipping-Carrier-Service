import { ErrorCode } from '../enums/error-code.enum';
import { CarrierType } from '../enums/carrier-type.enum';

export interface ServiceError {
  code: ErrorCode;
  message: string;
  details?: {
    originalError?: unknown;
    statusCode?: number;
    carrierErrorCode?: string;
    validationErrors?: Array<{ field: string; message: string; code: string }>;
    retryAfter?: number;
    supportedCarriers?: CarrierType[];
    requestedCarrier?: string;
    [key: string]: unknown;
  };
  carrier?: CarrierType;
  timestamp: Date;
}

export class ServiceErrorClass extends Error {
  public readonly code: ErrorCode;
  public readonly details?: ServiceError['details'];
  public readonly carrier?: CarrierType;
  public readonly timestamp: Date;

  constructor(error: ServiceError) {
    super(error.message);
    this.name = 'ServiceError';
    this.code = error.code;
    this.details = error.details;
    this.carrier = error.carrier;
    this.timestamp = error.timestamp;
    
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): ServiceError {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      carrier: this.carrier,
      timestamp: this.timestamp
    };
  }
}