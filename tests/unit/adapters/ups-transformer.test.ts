import { UPSTransformer } from '../../../src/adapters/ups/ups-transformer';
import { RateRequest } from '../../../src/domain/models/rate-request';
import { ServiceLevel } from '../../../src/domain/enums/service-level.enum';
import { WeightUnit, DimensionUnit, Currency } from '../../../src/domain/enums/units.enum';
import { CarrierType } from '../../../src/domain/enums/carrier-type.enum';
import { UPSRateResponse } from '../../../src/adapters/ups/ups-models';

describe('UPSTransformer', () => {
  let transformer: UPSTransformer;

  beforeEach(() => {
    transformer = new UPSTransformer();
  });

  describe('transformRateRequest', () => {
    it('should transform a basic rate request with single package', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5.5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Shipper.Address.City).toBe('San Francisco');
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.City).toBe('New York');
      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(1);
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('5.5');
    });

    it('should transform address with street2', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          street2: 'Suite 100',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Shipper.Address.AddressLine).toEqual([
        '123 Main St',
        'Suite 100',
      ]);
    });

    it('should transform address without street2', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Shipper.Address.AddressLine).toEqual(['123 Main St']);
    });

    it('should map ServiceLevel.GROUND to UPS code 03', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
        serviceLevel: ServiceLevel.GROUND,
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('03');
    });

    it('should map ServiceLevel.TWO_DAY to UPS code 02', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
        serviceLevel: ServiceLevel.TWO_DAY,
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('02');
    });

    it('should map ServiceLevel.NEXT_DAY to UPS code 01', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
        serviceLevel: ServiceLevel.NEXT_DAY,
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('01');
    });

    it('should map ServiceLevel.INTERNATIONAL to UPS code 07', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'Toronto',
          state: 'ON',
          postalCode: 'M5H 2N2',
          country: 'CA',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
        serviceLevel: ServiceLevel.INTERNATIONAL,
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('07');
    });

    it('should not include Service when serviceLevel is not specified', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Service).toBeUndefined();
    });

    it('should transform multiple packages', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
          {
            weight: 3,
            weightUnit: WeightUnit.LBS,
            length: 8,
            width: 6,
            height: 4,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(2);
      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe('5');
      expect(upsRequest.RateRequest.Shipment.Package[1].PackageWeight.Weight).toBe('3');
    });

    it('should map WeightUnit.KG to KGS', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 2.5,
            weightUnit: WeightUnit.KG,
            length: 25,
            width: 20,
            height: 15,
            dimensionUnit: DimensionUnit.CM,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Package[0].PackageWeight.UnitOfMeasurement.Code).toBe(
        'KGS'
      );
    });

    it('should map DimensionUnit.CM to CM', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 2.5,
            weightUnit: WeightUnit.KG,
            length: 25,
            width: 20,
            height: 15,
            dimensionUnit: DimensionUnit.CM,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Package[0].Dimensions.UnitOfMeasurement.Code).toBe(
        'CM'
      );
    });

    it('should set PackagingType.Code to 02 (customer supplied)', () => {
      const rateRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        destination: {
          street1: '456 Broadway',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        packages: [
          {
            weight: 5,
            weightUnit: WeightUnit.LBS,
            length: 10,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const upsRequest = transformer.transformRateRequest(rateRequest);

      expect(upsRequest.RateRequest.Shipment.Package[0].PackagingType.Code).toBe('02');
    });
  });

  describe('parseRateResponse', () => {
    it('should parse a basic UPS response with single rated shipment', () => {
      const upsResponse: UPSRateResponse = {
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
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses).toHaveLength(1);
      expect(rateResponses[0].carrier).toBe(CarrierType.UPS);
      expect(rateResponses[0].serviceLevel).toBe('03');
      expect(rateResponses[0].serviceName).toBe('UPS Ground');
      expect(rateResponses[0].totalCost).toBe(15.5);
      expect(rateResponses[0].currency).toBe(Currency.USD);
    });

    it('should parse multiple rated shipments', () => {
      const upsResponse: UPSRateResponse = {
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
            {
              Service: {
                Code: '01',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '45.00',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses).toHaveLength(3);
      expect(rateResponses[0].serviceName).toBe('UPS Ground');
      expect(rateResponses[1].serviceName).toBe('UPS 2nd Day Air');
      expect(rateResponses[2].serviceName).toBe('UPS Next Day Air');
    });

    it('should parse estimated delivery date when available', () => {
      const upsResponse: UPSRateResponse = {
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

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].estimatedDeliveryDate).toEqual(new Date(2024, 0, 15));
    });

    it('should handle response without estimated delivery date', () => {
      const upsResponse: UPSRateResponse = {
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
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].estimatedDeliveryDate).toBeUndefined();
    });

    it('should map all UPS service codes to readable names', () => {
      const serviceCodes = ['01', '02', '03', '07', '08', '11', '12', '13', '14', '65'];
      const expectedNames = [
        'UPS Next Day Air',
        'UPS 2nd Day Air',
        'UPS Ground',
        'UPS Worldwide Express',
        'UPS Worldwide Expedited',
        'UPS Standard',
        'UPS 3 Day Select',
        'UPS Next Day Air Saver',
        'UPS Next Day Air Early',
        'UPS Worldwide Saver',
      ];

      serviceCodes.forEach((code, index) => {
        const upsResponse: UPSRateResponse = {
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
                  Code: code,
                },
                TotalCharges: {
                  CurrencyCode: 'USD',
                  MonetaryValue: '15.50',
                },
              },
            ],
          },
        };

        const rateResponses = transformer.parseRateResponse(upsResponse);
        expect(rateResponses[0].serviceName).toBe(expectedNames[index]);
      });
    });

    it('should handle unknown service codes', () => {
      const upsResponse: UPSRateResponse = {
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
                Code: '99',
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '15.50',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].serviceName).toBe('UPS Service 99');
    });

    it('should map CAD currency', () => {
      const upsResponse: UPSRateResponse = {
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
                CurrencyCode: 'CAD',
                MonetaryValue: '20.00',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].currency).toBe(Currency.CAD);
    });

    it('should map EUR currency', () => {
      const upsResponse: UPSRateResponse = {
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
                Code: '07',
              },
              TotalCharges: {
                CurrencyCode: 'EUR',
                MonetaryValue: '30.00',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].currency).toBe(Currency.EUR);
    });

    it('should default to USD for unknown currency codes', () => {
      const upsResponse: UPSRateResponse = {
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
                CurrencyCode: 'GBP',
                MonetaryValue: '15.50',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].currency).toBe(Currency.USD);
    });

    it('should parse decimal costs correctly', () => {
      const upsResponse: UPSRateResponse = {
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
                MonetaryValue: '123.45',
              },
            },
          ],
        },
      };

      const rateResponses = transformer.parseRateResponse(upsResponse);

      expect(rateResponses[0].totalCost).toBe(123.45);
    });
  });
});
