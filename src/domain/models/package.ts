import { WeightUnit, DimensionUnit } from '../enums/units.enum';

export interface Package {
  weight: number;
  weightUnit: WeightUnit;
  length: number;
  width: number;
  height: number;
  dimensionUnit: DimensionUnit;
}