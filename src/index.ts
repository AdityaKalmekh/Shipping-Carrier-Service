// Public API exports

export { CarrierIntegrationService } from './services';

export { Address } from './domain/models/address';
export { Package } from './domain/models/package';
export { RateRequest } from './domain/models/rate-request';
export { RateResponse } from './domain/models/rate-response';
export { ServiceError, ServiceErrorClass } from './domain/models/service-error';
export { ValidationResult, ValidationError } from './domain/models/validation-result';

export { ICarrierAdapter } from './domain/interfaces/carrier-adapter.interface';
export { IAuthManager } from './domain/interfaces/auth-manager.interface';
export { IHTTPClient } from './domain/interfaces/http-client.interface';

export { CarrierType } from './domain/enums/carrier-type.enum';
export { ErrorCode } from './domain/enums/error-code.enum';
export { ServiceLevel } from './domain/enums/service-level.enum';
export { WeightUnit, DimensionUnit, Currency } from './domain/enums/units.enum';

export { ValidationService } from './validation';
export { CarrierAdapterFactory } from './services/carrier-adapter-factory';
