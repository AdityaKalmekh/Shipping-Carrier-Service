interface CachedToken {
  accessToken: string;
  expiresAt: Date;
}

// In-memory cache for OAuth access tokens with an early-expiry buffer.
export class TokenCache {
  private cache: CachedToken | null = null;
  private readonly bufferSeconds: number;

  constructor(bufferSeconds: number = 300) {
    this.bufferSeconds = bufferSeconds;
  }

  isValid(): boolean {
    if (!this.cache) {
      return false;
    }

    const now = new Date();
    const expiryWithBuffer = new Date(
      this.cache.expiresAt.getTime() - this.bufferSeconds * 1000
    );

    return now < expiryWithBuffer;
  }

  
  get(): string | null {
    if (!this.isValid()) {
      return null;
    }

    return this.cache!.accessToken;
  }

  set(accessToken: string, expiresInSeconds: number): void {
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
    
    this.cache = {
      accessToken,
      expiresAt,
    };
  }

  clear(): void {
    this.cache = null;
  }
}