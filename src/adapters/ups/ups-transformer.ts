import { RateRequest } from '../../domain/models/rate-request';
import { RateResponse } from '../../domain/models/rate-response';
import { Address } from '../../domain/models/address';
import { Package } from '../../domain/models/package';
import { ServiceLevel } from '../../domain/enums/service-level.enum';
import { CarrierType } from '../../domain/enums/carrier-type.enum';
import { Currency, WeightUnit, DimensionUnit } from '../../domain/enums/units.enum';
import {
  UPSRateRequest,
  UPSRateResponse,
  UPSAddress,
  UPSPackage,
  UPS_SERVICE_CODES,
} from './ups-models';

// Converts between domain models and UPS-specific request/response shapes.
export class UPSTransformer {
    transformRateRequest(request: RateRequest): UPSRateRequest {
    const upsRequest: UPSRateRequest = {
      RateRequest: {
        Request: {
          TransactionReference: {
            CustomerContext: 'Rating Request',
          },
        },
        Shipment: {
          Shipper: {
            Address: this.transformAddress(request.origin),
          },
          ShipTo: {
            Address: this.transformAddress(request.destination),
          },
          ShipFrom: {
            Address: this.transformAddress(request.origin),
          },
          Package: request.packages.map((pkg) => this.transformPackage(pkg)),
        },
      },
    };

    if (request.serviceLevel) {
      upsRequest.RateRequest.Shipment.Service = {
        Code: this.mapServiceLevelToUPSCode(request.serviceLevel),
      };
    }

    return upsRequest;
  }

  private transformAddress(address: Address): UPSAddress {
    const addressLines: string[] = [address.street1];
    if (address.street2) {
      addressLines.push(address.street2);
    }

    return {
      AddressLine: addressLines,
      City: address.city,
      StateProvinceCode: address.state,
      PostalCode: address.postalCode,
      CountryCode: address.country,
    };
  }

  private transformPackage(pkg: Package): UPSPackage {
    return {
      PackagingType: {
        Code: '02', // Customer supplied package
      },
      Dimensions: {
        UnitOfMeasurement: {
          Code: this.mapDimensionUnit(pkg.dimensionUnit),
        },
        Length: pkg.length.toString(),
        Width: pkg.width.toString(),
        Height: pkg.height.toString(),
      },
      PackageWeight: {
        UnitOfMeasurement: {
          Code: this.mapWeightUnit(pkg.weightUnit),
        },
        Weight: pkg.weight.toString(),
      },
    };
  }

  private mapServiceLevelToUPSCode(serviceLevel: ServiceLevel): string {
    const mapping: Record<ServiceLevel, string> = {
      [ServiceLevel.GROUND]: UPS_SERVICE_CODES.GROUND,
      [ServiceLevel.TWO_DAY]: UPS_SERVICE_CODES.TWO_DAY,
      [ServiceLevel.NEXT_DAY]: UPS_SERVICE_CODES.NEXT_DAY,
      [ServiceLevel.INTERNATIONAL]: UPS_SERVICE_CODES.WORLDWIDE_EXPRESS,
    };

    return mapping[serviceLevel];
  }

  private mapWeightUnit(unit: WeightUnit): string {
    const mapping: Record<WeightUnit, string> = {
      [WeightUnit.LBS]: 'LBS',
      [WeightUnit.KG]: 'KGS',
    };

    return mapping[unit];
  }

  private mapDimensionUnit(unit: DimensionUnit): string {
    const mapping: Record<DimensionUnit, string> = {
      [DimensionUnit.IN]: 'IN',
      [DimensionUnit.CM]: 'CM',
    };

    return mapping[unit];
  }

  parseRateResponse(upsResponse: UPSRateResponse): RateResponse[] {
    const ratedShipments = upsResponse.RateResponse.RatedShipment;

    return ratedShipments.map((shipment) => {
      const serviceCode = shipment.Service.Code;
      const serviceName = this.mapUPSCodeToServiceName(serviceCode);
      const totalCost = parseFloat(shipment.TotalCharges.MonetaryValue);
      const currency = this.mapCurrency(shipment.TotalCharges.CurrencyCode);

      const response: RateResponse = {
        carrier: CarrierType.UPS,
        serviceLevel: serviceCode,
        serviceName,
        totalCost,
        currency,
      };

      // Add estimated delivery date if available
      if (shipment.TimeInTransit?.ServiceSummary?.EstimatedArrival?.Date) {
        response.estimatedDeliveryDate = this.parseUPSDate(
          shipment.TimeInTransit.ServiceSummary.EstimatedArrival.Date
        );
      }

      return response;
    });
  }

  private mapUPSCodeToServiceName(code: string): string {
    const mapping: Record<string, string> = {
      '01': 'UPS Next Day Air',
      '02': 'UPS 2nd Day Air',
      '03': 'UPS Ground',
      '07': 'UPS Worldwide Express',
      '08': 'UPS Worldwide Expedited',
      '11': 'UPS Standard',
      '12': 'UPS 3 Day Select',
      '13': 'UPS Next Day Air Saver',
      '14': 'UPS Next Day Air Early',
      '65': 'UPS Worldwide Saver',
    };

    return mapping[code] || `UPS Service ${code}`;
  }

  private mapCurrency(currencyCode: string): Currency {
    const mapping: Record<string, Currency> = {
      USD: Currency.USD,
      CAD: Currency.CAD,
      EUR: Currency.EUR,
    };

    return mapping[currencyCode] || Currency.USD;
  }

  // UPS returns dates in YYYYMMDD format.
  private parseUPSDate(dateString: string): Date {
    const year = parseInt(dateString.substring(0, 4), 10);
    const month = parseInt(dateString.substring(4, 6), 10) - 1;
    const day = parseInt(dateString.substring(6, 8), 10);

    return new Date(year, month, day);
  }
}
