import { addressSchema, packageSchema, rateRequestSchema } from '../../../src/validation/schemas';
import { WeightUnit, DimensionUnit } from '../../../src/domain/enums/units.enum';
import { ServiceLevel } from '../../../src/domain/enums/service-level.enum';

describe('Validation Schemas', () => {
  describe('addressSchema', () => {
    it('should validate a valid address', () => {
      const validAddress = {
        street1: '123 Main St',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
      };

      const result = addressSchema.safeParse(validAddress);
      expect(result.success).toBe(true);
    });

    it('should fail when required fields are missing', () => {
      const invalidAddress = {
        street1: '123 Main St',
        city: 'New York',
        // missing state, postalCode, country
      };

      const result = addressSchema.safeParse(invalidAddress);
      expect(result.success).toBe(false);
    });

    it('should allow optional fields', () => {
      const addressWithOptional = {
        street1: '123 Main St',
        street2: 'Apt 4B',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
        residential: true,
      };

      const result = addressSchema.safeParse(addressWithOptional);
      expect(result.success).toBe(true);
    });
  });

  describe('packageSchema', () => {
    it('should validate a valid package', () => {
      const validPackage = {
        weight: 10,
        weightUnit: WeightUnit.LBS,
        length: 12,
        width: 8,
        height: 6,
        dimensionUnit: DimensionUnit.IN,
      };

      const result = packageSchema.safeParse(validPackage);
      expect(result.success).toBe(true);
    });

    it('should fail when weight is not positive', () => {
      const invalidPackage = {
        weight: -5,
        weightUnit: WeightUnit.LBS,
        length: 12,
        width: 8,
        height: 6,
        dimensionUnit: DimensionUnit.IN,
      };

      const result = packageSchema.safeParse(invalidPackage);
      expect(result.success).toBe(false);
    });

    it('should fail when dimensions are not positive', () => {
      const invalidPackage = {
        weight: 10,
        weightUnit: WeightUnit.LBS,
        length: 0,
        width: 8,
        height: 6,
        dimensionUnit: DimensionUnit.IN,
      };

      const result = packageSchema.safeParse(invalidPackage);
      expect(result.success).toBe(false);
    });
  });

  describe('rateRequestSchema', () => {
    it('should validate a valid rate request', () => {
      const validRequest = {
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

      const result = rateRequestSchema.safeParse(validRequest);
      expect(result.success).toBe(true);
    });

    it('should fail when packages array is empty', () => {
      const invalidRequest = {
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

      const result = rateRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it('should allow optional service level', () => {
      const requestWithServiceLevel = {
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

      const result = rateRequestSchema.safeParse(requestWithServiceLevel);
      expect(result.success).toBe(true);
    });
  });
});