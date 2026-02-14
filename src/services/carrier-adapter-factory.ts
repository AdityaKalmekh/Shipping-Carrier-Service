import { ICarrierAdapter } from '../domain/interfaces/carrier-adapter.interface';
import { IHTTPClient } from '../domain/interfaces/http-client.interface';
import { IAuthManager } from '../domain/interfaces/auth-manager.interface';
import { CarrierType } from '../domain/enums/carrier-type.enum';
import { ErrorCode } from '../domain/enums/error-code.enum';
import { ServiceErrorClass } from '../domain/models/service-error';
import { ConfigurationService } from '../infrastructure/configuration-service';
import { ValidationService } from '../validation/validation-service';
import { UPSRatingAdapter } from '../adapters/ups/ups-rating-adapter';
import { UPSTransformer } from '../adapters/ups/ups-transformer';

// Factory for instantiating carrier adapters with their dependencies.
export class CarrierAdapterFactory {
  private httpClient: IHTTPClient;
  private authManager: IAuthManager;
  private configService: ConfigurationService;
  private validationService: ValidationService;

  constructor(
    httpClient: IHTTPClient,
    authManager: IAuthManager,
    configService: ConfigurationService,
    validationService: ValidationService
  ) {
    this.httpClient = httpClient;
    this.authManager = authManager;
    this.configService = configService;
    this.validationService = validationService;
  }

  createAdapter(carrierType: CarrierType): ICarrierAdapter {
    switch (carrierType) {
      case CarrierType.UPS:
        return this.createUPSAdapter();
      
      case CarrierType.FEDEX:
      case CarrierType.USPS:
      case CarrierType.DHL:
        throw new ServiceErrorClass({
          code: ErrorCode.CONFIGURATION_ERROR,
          message: `Carrier type ${carrierType} is not yet supported`,
          details: {
            supportedCarriers: [CarrierType.UPS],
            requestedCarrier: carrierType
          },
          timestamp: new Date()
        });
      
      default:
        throw new ServiceErrorClass({
          code: ErrorCode.CONFIGURATION_ERROR,
          message: `Unknown carrier type: ${carrierType}`,
          details: {
            supportedCarriers: [CarrierType.UPS],
            requestedCarrier: carrierType
          },
          timestamp: new Date()
        });
    }
  }

  private createUPSAdapter(): ICarrierAdapter {
    const transformer = new UPSTransformer();
    
    return new UPSRatingAdapter(
      this.httpClient,
      this.authManager,
      this.configService,
      transformer,
      this.validationService
    );
  }
}
