import { IAuthManager } from '../domain/interfaces/auth-manager.interface';
import { IHTTPClient } from '../domain/interfaces/http-client.interface';
import { ConfigurationService } from './configuration-service';
import { TokenCache } from './token-cache';
import { ErrorCode } from '../domain/enums/error-code.enum';
import { ServiceErrorClass } from '../domain/models/service-error';

interface UPSTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  issued_at: string;
  client_id: string;
  status: string;
}

// OAuth client-credentials auth manager for UPS with in-memory token caching.
export class UPSAuthManager implements IAuthManager {
  private tokenCache: TokenCache;
  private httpClient: IHTTPClient;
  private configService: ConfigurationService;
  
  // Used to dedupe concurrent token acquisition calls.
  private tokenAcquisitionPromise: Promise<string> | null = null;
  constructor(
    httpClient: IHTTPClient,
    configService: ConfigurationService,
    tokenCache?: TokenCache
  ) {
    this.httpClient = httpClient;
    this.configService = configService;
    this.tokenCache = tokenCache || new TokenCache(configService.getTokenCacheBufferSeconds());
  }

  async getAccessToken(): Promise<string> {
    const cachedToken = this.tokenCache.get();
    if (cachedToken) {
      return cachedToken;
    }

    if (this.tokenAcquisitionPromise) {
      return this.tokenAcquisitionPromise;
    }

    this.tokenAcquisitionPromise = this.acquireToken();
    
    try {
      const token = await this.tokenAcquisitionPromise;
      return token;
    } finally {
      this.tokenAcquisitionPromise = null;
    }
  }

  async refreshToken(): Promise<string> {
    this.tokenCache.clear();
    return this.getAccessToken();
  }

  clearCache(): void {
    this.tokenCache.clear();
  }

  private async acquireToken(): Promise<string> {
    try {
      const authUrl = this.configService.getUpsAuthUrl();
      const clientId = this.configService.getUpsClientId();
      const clientSecret = this.configService.getUpsClientSecret();

      const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      
      const requestBody = new URLSearchParams({
        grant_type: 'client_credentials'
      }).toString();

      const headers = {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      };

      const response = await this.httpClient.post<UPSTokenResponse>(
        authUrl,
        requestBody,
        headers
      );

      if (!response.access_token || !response.expires_in) {
        throw new ServiceErrorClass({
          code: ErrorCode.AUTHENTICATION_ERROR,
          message: 'Invalid OAuth token response from UPS',
          details: {
            originalError: { response }
          },
          timestamp: new Date()
        });
      }

      this.tokenCache.set(response.access_token, response.expires_in);

      return response.access_token;
    } catch (error) {
      if (error instanceof ServiceErrorClass) {
        if (error.code !== ErrorCode.AUTHENTICATION_ERROR) {
          throw new ServiceErrorClass({
            code: ErrorCode.AUTHENTICATION_ERROR,
            message: 'Failed to acquire OAuth token',
            details: {
              originalError: error
            },
            timestamp: new Date()
          });
        }
        throw error;
      }

      throw new ServiceErrorClass({
        code: ErrorCode.AUTHENTICATION_ERROR,
        message: error instanceof Error ? error.message : 'Failed to acquire OAuth token',
        details: {
          originalError: error
        },
        timestamp: new Date()
      });
    }
  }
}