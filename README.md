# Carrier Integration Service

TypeScript service for fetching shipping rates from multiple carriers. Currently supports UPS Rating API with OAuth 2.0.

## Quick Start

```bash
npm install

## Usage

```typescript
import { CarrierIntegrationService, WeightUnit, DimensionUnit } from 'carrier-integration-service';

const service = new CarrierIntegrationService();

const rates = await service.getRates({
  origin: { street1: '123 Main St', city: 'New York', state: 'NY', postalCode: '10001', country: 'US' },
  destination: { street1: '456 Oak Ave', city: 'Los Angeles', state: 'CA', postalCode: '90001', country: 'US' },
  packages: [{ weight: 10, weightUnit: WeightUnit.LBS, length: 12, width: 8, height: 6, dimensionUnit: DimensionUnit.IN }]
});
```

## Configuration

Required environment variables:

```bash
UPS_CLIENT_ID=your_client_id
UPS_CLIENT_SECRET=your_client_secret
UPS_RATING_API_URL=https://onlinetools.ups.com/api/rating/v1/Rate
UPS_AUTH_URL=https://onlinetools.ups.com/security/v1/oauth/token
```

Get credentials at [developer.ups.com](https://developer.ups.com).

## Architecture

Layered architecture with adapter pattern for extensibility:

- **Domain Layer**: Carrier-agnostic models (`RateRequest`, `RateResponse`)
- **Adapter Layer**: Carrier-specific implementations (`UPSRatingAdapter`)
- **Infrastructure**: HTTP client, OAuth manager, configuration
- **Validation**: Zod schemas with runtime validation

All errors are normalized to `ServiceError` with specific error codes.

## Testing

```bash
npm test                 # All tests
npm run test:unit        # Unit tests only
npm run test:coverage    # With coverage report
```

Coverage: 97.89% lines, 92.63% branches.

## Adding a Carrier

1. Implement `ICarrierAdapter` interface
2. Create transformer for carrier-specific format
3. Add to `CarrierAdapterFactory`
4. Add configuration variables
5. Write tests

Example structure:

```typescript
export class FedExRatingAdapter implements ICarrierAdapter {
  async getRates(request: RateRequest): Promise<RateResponse[]> {
    const fedexRequest = this.transformer.transformRateRequest(request);
    const token = await this.authManager.getAccessToken();
    const response = await this.httpClient.post(url, fedexRequest, { Authorization: `Bearer ${token}` });
    return this.transformer.parseRateResponse(response);
  }
}
```

## Project Structure

```
src/
├── domain/          # Models, interfaces, enums
├── adapters/        # Carrier-specific implementations
├── infrastructure/  # HTTP, auth, config
├── validation/      # Zod schemas
└── services/        # Main service and factory
└──index.ts          # Public API exports 

tests/
├── unit/           # Component tests
├── property/       # Property-based tests
└── integration/    # End-to-end tests
```

## License

MIT