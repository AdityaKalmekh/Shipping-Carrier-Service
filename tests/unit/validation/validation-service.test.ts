import { ValidationService } from '../../../src/validation/validation-service';
import { RateRequest } from '../../../src/domain/models';
import { WeightUnit, DimensionUnit } from '../../../src/domain/enums/units.enum';
import { ServiceLevel } from '../../../src/domain/enums/service-level.enum';

describe('ValidationService', () => {
  let validationService: ValidationService;

  beforeEach(() => {
    validationService = new ValidationService();
  });

  describe('validateRateRequest', () => {
    it('should return valid: true for a valid rate request', () => {
      const validRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [
          {
            weight: 10,
            weightUnit: WeightUnit.LBS,
            length: 12,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const result = validationService.validateRateRequest(validRequest);

      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
    });

    it('should return field-level errors when origin address is missing required fields', () => {
      const invalidRequest: any = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [
          {
            weight: 10,
            weightUnit: WeightUnit.LBS,
            length: 12,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const result = validationService.validateRateRequest(invalidRequest);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors!.length).toBeGreaterThan(0);
      
      const fieldNames = result.errors!.map(e => e.field);
      expect(fieldNames.some(f => f.includes('origin'))).toBe(true);
    });

    it('should return field-level errors when packages array is empty', () => {
      const invalidRequest: any = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [],
      };

      const result = validationService.validateRateRequest(invalidRequest);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors!.length).toBeGreaterThan(0);
      
      const packagesError = result.errors!.find(e => e.field === 'packages');
      expect(packagesError).toBeDefined();
      expect(packagesError!.message).toContain('At least one package is required');
    });

    it('should return field-level errors when package weight is negative', () => {
      const invalidRequest: any = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [
          {
            weight: -5,
            weightUnit: WeightUnit.LBS,
            length: 12,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const result = validationService.validateRateRequest(invalidRequest);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors!.length).toBeGreaterThan(0);
      
      const weightError = result.errors!.find(e => e.field.includes('weight'));
      expect(weightError).toBeDefined();
    });

    it('should return field-level errors when package dimensions are invalid', () => {
      const invalidRequest: any = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [
          {
            weight: 10,
            weightUnit: WeightUnit.LBS,
            length: 0,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
      };

      const result = validationService.validateRateRequest(invalidRequest);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors!.length).toBeGreaterThan(0);
      
      const dimensionError = result.errors!.find(e => e.field.includes('length'));
      expect(dimensionError).toBeDefined();
    });

    it('should validate request with optional service level', () => {
      const validRequest: RateRequest = {
        origin: {
          street1: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        destination: {
          street1: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US',
        },
        packages: [
          {
            weight: 10,
            weightUnit: WeightUnit.LBS,
            length: 12,
            width: 8,
            height: 6,
            dimensionUnit: DimensionUnit.IN,
          },
        ],
        serviceLevel: ServiceLevel.GROUND,
      };

      const result = validationService.validateRateRequest(validRequest);

      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
    });

    it('should return multiple field-level errors when multiple fields are invalid', () => {
      const invalidRequest: any = {
        origin: {
          street1: '123 Main St',
        },
        destination: {
          street1: '456 Oak Ave',
        },
        packages: [],
      };

      const result = validationService.validateRateRequest(invalidRequest);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors!.length).toBeGreaterThan(3); // Multiple errors expected
      
      result.errors!.forEach(error => {
        expect(error.field).toBeDefined();
        expect(error.message).toBeDefined();
        expect(error.code).toBeDefined();
      });
    });
  });
});