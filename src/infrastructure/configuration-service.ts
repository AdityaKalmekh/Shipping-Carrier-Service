import { ErrorCode } from '../domain/enums/error-code.enum';
import { ServiceErrorClass } from '../domain/models/service-error';

export interface Configuration {
  ups: {
    clientId: string;
    clientSecret: string;
    ratingApiUrl: string;
    authUrl: string;
  };
  service: {
    requestTimeoutMs: number;
    maxRetryAttempts: number;
    tokenCacheBufferSeconds: number;
  };
  logging: {
    logLevel: string;
  };
}

export class ConfigurationService {
  private config: Configuration;

  constructor() {
    this.config = this.loadConfiguration();
  }

  private loadConfiguration(): Configuration {
    const missingVars: string[] = [];

    const upsClientId = process.env.UPS_CLIENT_ID;
    const upsClientSecret = process.env.UPS_CLIENT_SECRET;
    const upsRatingApiUrl = process.env.UPS_RATING_API_URL;
    const upsAuthUrl = process.env.UPS_AUTH_URL;

    if (!upsClientId) missingVars.push('UPS_CLIENT_ID');
    if (!upsClientSecret) missingVars.push('UPS_CLIENT_SECRET');
    if (!upsRatingApiUrl) missingVars.push('UPS_RATING_API_URL');
    if (!upsAuthUrl) missingVars.push('UPS_AUTH_URL');

    const requestTimeoutMs = process.env.REQUEST_TIMEOUT_MS 
      ? parseInt(process.env.REQUEST_TIMEOUT_MS, 10) 
      : 30000;
    const maxRetryAttempts = process.env.MAX_RETRY_ATTEMPTS 
      ? parseInt(process.env.MAX_RETRY_ATTEMPTS, 10) 
      : 3;
    const tokenCacheBufferSeconds = process.env.TOKEN_CACHE_BUFFER_SECONDS 
      ? parseInt(process.env.TOKEN_CACHE_BUFFER_SECONDS, 10) 
      : 300;

    const logLevel = process.env.LOG_LEVEL || 'info';

    if (missingVars.length > 0) {
      throw new ServiceErrorClass({
        code: ErrorCode.CONFIGURATION_ERROR,
        message: `Missing required environment variables: ${missingVars.join(', ')}`,
        details: {
          originalError: { missingVariables: missingVars }
        },
        timestamp: new Date()
      });
    }

    return {
      ups: {
        clientId: upsClientId!,
        clientSecret: upsClientSecret!,
        ratingApiUrl: upsRatingApiUrl!,
        authUrl: upsAuthUrl!
      },
      service: {
        requestTimeoutMs,
        maxRetryAttempts,
        tokenCacheBufferSeconds
      },
      logging: {
        logLevel
      }
    };
  }

  getUpsClientId(): string {
    return this.config.ups.clientId;
  }

  getUpsClientSecret(): string {
    return this.config.ups.clientSecret;
  }

  getUpsRatingApiUrl(): string {
    return this.config.ups.ratingApiUrl;
  }

  getUpsAuthUrl(): string {
    return this.config.ups.authUrl;
  }

  getRequestTimeoutMs(): number {
    return this.config.service.requestTimeoutMs;
  }

  getMaxRetryAttempts(): number {
    return this.config.service.maxRetryAttempts;
  }

  getTokenCacheBufferSeconds(): number {
    return this.config.service.tokenCacheBufferSeconds;
  }

  getLogLevel(): string {
    return this.config.logging.logLevel;
  }

  getConfig(): Configuration {
    return { ...this.config };
  }
}