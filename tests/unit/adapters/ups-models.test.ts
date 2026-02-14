import {
  UPS_SERVICE_CODES,
  UPSAddress,
  UPSPackage,
  UPSRateRequest,
  UPSRateResponse,
  UPSErrorResponse,
} from '../../../src/adapters/ups/ups-models';

describe('UPS Models', () => {
  describe('UPS_SERVICE_CODES', () => {
    it('should define correct service code mappings', () => {
      expect(UPS_SERVICE_CODES.GROUND).toBe('03');
      expect(UPS_SERVICE_CODES.TWO_DAY).toBe('02');
      expect(UPS_SERVICE_CODES.NEXT_DAY).toBe('01');
    });

    it('should include additional service codes', () => {
      expect(UPS_SERVICE_CODES.THREE_DAY).toBe('12');
      expect(UPS_SERVICE_CODES.NEXT_DAY_AIR_SAVER).toBe('13');
      expect(UPS_SERVICE_CODES.NEXT_DAY_AIR_EARLY).toBe('14');
      expect(UPS_SERVICE_CODES.WORLDWIDE_EXPRESS).toBe('07');
      expect(UPS_SERVICE_CODES.WORLDWIDE_EXPEDITED).toBe('08');
      expect(UPS_SERVICE_CODES.STANDARD).toBe('11');
      expect(UPS_SERVICE_CODES.WORLDWIDE_SAVER).toBe('65');
    });
  });

  describe('UPSAddress', () => {
    it('should accept valid address structure', () => {
      const address: UPSAddress = {
        AddressLine: ['123 Main St', 'Suite 100'],
        City: 'San Francisco',
        StateProvinceCode: 'CA',
        PostalCode: '94105',
        CountryCode: 'US',
      };

      expect(address.City).toBe('San Francisco');
      expect(address.StateProvinceCode).toBe('CA');
      expect(address.PostalCode).toBe('94105');
      expect(address.CountryCode).toBe('US');
      expect(address.AddressLine).toHaveLength(2);
    });

    it('should accept address without AddressLine', () => {
      const address: UPSAddress = {
        City: 'New York',
        StateProvinceCode: 'NY',
        PostalCode: '10001',
        CountryCode: 'US',
      };

      expect(address.AddressLine).toBeUndefined();
    });
  });

  describe('UPSPackage', () => {
    it('should accept valid package structure', () => {
      const pkg: UPSPackage = {
        PackagingType: {
          Code: '02',
        },
        Dimensions: {
          UnitOfMeasurement: {
            Code: 'IN',
          },
          Length: '10',
          Width: '8',
          Height: '6',
        },
        PackageWeight: {
          UnitOfMeasurement: {
            Code: 'LBS',
          },
          Weight: '5.5',
        },
      };

      expect(pkg.PackagingType.Code).toBe('02');
      expect(pkg.Dimensions.Length).toBe('10');
      expect(pkg.PackageWeight.Weight).toBe('5.5');
    });
  });

  describe('UPSRateRequest', () => {
    it('should accept valid rate request structure', () => {
      const request: UPSRateRequest = {
        RateRequest: {
          Request: {
            TransactionReference: {
              CustomerContext: 'test-transaction',
            },
          },
          Shipment: {
            Shipper: {
              Address: {
                City: 'San Francisco',
                StateProvinceCode: 'CA',
                PostalCode: '94105',
                CountryCode: 'US',
              },
            },
            ShipTo: {
              Address: {
                City: 'New York',
                StateProvinceCode: 'NY',
                PostalCode: '10001',
                CountryCode: 'US',
              },
            },
            ShipFrom: {
              Address: {
                City: 'San Francisco',
                StateProvinceCode: 'CA',
                PostalCode: '94105',
                CountryCode: 'US',
              },
            },
            Service: {
              Code: UPS_SERVICE_CODES.GROUND,
            },
            Package: [
              {
                PackagingType: {
                  Code: '02',
                },
                Dimensions: {
                  UnitOfMeasurement: {
                    Code: 'IN',
                  },
                  Length: '10',
                  Width: '8',
                  Height: '6',
                },
                PackageWeight: {
                  UnitOfMeasurement: {
                    Code: 'LBS',
                  },
                  Weight: '5.5',
                },
              },
            ],
          },
        },
      };

      expect(request.RateRequest.Shipment.Service?.Code).toBe('03');
      expect(request.RateRequest.Shipment.Package).toHaveLength(1);
    });

    it('should accept request without Service (multi-service query)', () => {
      const request: UPSRateRequest = {
        RateRequest: {
          Request: {},
          Shipment: {
            Shipper: {
              Address: {
                City: 'San Francisco',
                StateProvinceCode: 'CA',
                PostalCode: '94105',
                CountryCode: 'US',
              },
            },
            ShipTo: {
              Address: {
                City: 'New York',
                StateProvinceCode: 'NY',
                PostalCode: '10001',
                CountryCode: 'US',
              },
            },
            ShipFrom: {
              Address: {
                City: 'San Francisco',
                StateProvinceCode: 'CA',
                PostalCode: '94105',
                CountryCode: 'US',
              },
            },
            Package: [
              {
                PackagingType: {
                  Code: '02',
                },
                Dimensions: {
                  UnitOfMeasurement: {
                    Code: 'IN',
                  },
                  Length: '10',
                  Width: '8',
                  Height: '6',
                },
                PackageWeight: {
                  UnitOfMeasurement: {
                    Code: 'LBS',
                  },
                  Weight: '5.5',
                },
              },
            ],
          },
        },
      };

      expect(request.RateRequest.Shipment.Service).toBeUndefined();
    });
  });

  describe('UPSRateResponse', () => {
    it('should accept valid rate response structure', () => {
      const response: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success',
            },
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '15.50',
              },
              TimeInTransit: {
                ServiceSummary: {
                  EstimatedArrival: {
                    Date: '20240115',
                  },
                },
              },
            },
          ],
        },
      };

      expect(response.RateResponse.Response.ResponseStatus.Code).toBe('1');
      expect(response.RateResponse.RatedShipment).toHaveLength(1);
      expect(response.RateResponse.RatedShipment[0].TotalCharges.MonetaryValue).toBe('15.50');
    });

    it('should accept response with multiple rated shipments', () => {
      const response: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success',
            },
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '15.50',
              },
            },
            {
              Service: {
                Code: '02',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '25.75',
              },
            },
          ],
        },
      };

      expect(response.RateResponse.RatedShipment).toHaveLength(2);
    });

    it('should accept response with alerts', () => {
      const response: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success',
            },
            Alert: [
              {
                Code: 'WARNING',
                Description: 'Address validation warning',
              },
            ],
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '15.50',
              },
            },
          ],
        },
      };

      expect(response.RateResponse.Response.Alert).toHaveLength(1);
      expect(response.RateResponse.Response.Alert?.[0].Code).toBe('WARNING');
    });
  });

  describe('UPSErrorResponse', () => {
    it('should accept valid error response structure', () => {
      const errorResponse: UPSErrorResponse = {
        response: {
          errors: [
            {
              code: '250003',
              message: 'Invalid Access License number',
            },
          ],
        },
      };

      expect(errorResponse.response.errors).toHaveLength(1);
      expect(errorResponse.response.errors[0].code).toBe('250003');
      expect(errorResponse.response.errors[0].message).toBe('Invalid Access License number');
    });

    it('should accept error response with multiple errors', () => {
      const errorResponse: UPSErrorResponse = {
        response: {
          errors: [
            {
              code: '250003',
              message: 'Invalid Access License number',
            },
            {
              code: '250004',
              message: 'Invalid request',
            },
          ],
        },
      };

      expect(errorResponse.response.errors).toHaveLength(2);
    });
  });
});
