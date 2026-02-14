
// These types represent the UPS-specific API request and response formats for the UPS Rating API. They are used internally by the UPS adapter to
// transform domain models to/from UPS formats.

export const UPS_SERVICE_CODES = {
  GROUND: '03',
  TWO_DAY: '02',
  NEXT_DAY: '01',
  THREE_DAY: '12',
  NEXT_DAY_AIR_SAVER: '13',
  NEXT_DAY_AIR_EARLY: '14',
  WORLDWIDE_EXPRESS: '07',
  WORLDWIDE_EXPEDITED: '08',
  STANDARD: '11',
  WORLDWIDE_SAVER: '65',
} as const;

export interface UPSAddress {
  AddressLine?: string[];
  City: string;
  StateProvinceCode: string;
  PostalCode: string;
  CountryCode: string;
}

export interface UPSPackage {
  PackagingType: {
    Code: string;
  };
  Dimensions: {
    UnitOfMeasurement: {
      Code: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
  PackageWeight: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
}

export interface UPSRateRequest {
  RateRequest: {
    Request: {
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: {
      Shipper: {
        Address: UPSAddress;
      };
      ShipTo: {
        Address: UPSAddress;
      };
      ShipFrom: {
        Address: UPSAddress;
      };
      Service?: {
        Code: string;
      };
      Package: UPSPackage[];
    };
  };
}

export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: Array<{
        Code: string;
        Description: string;
      }>;
    };
    RatedShipment: Array<{
      Service: {
        Code: string;
      };
      TotalCharges: {
        CurrencyCode: string;
        MonetaryValue: string;
      };
      TimeInTransit?: {
        ServiceSummary: {
          EstimatedArrival: {
            Date: string;
          };
        };
      };
    }>;
  };
}

export interface UPSErrorResponse {
  response: {
    errors: Array<{
      code: string;
      message: string;
    }>;
  };
}
