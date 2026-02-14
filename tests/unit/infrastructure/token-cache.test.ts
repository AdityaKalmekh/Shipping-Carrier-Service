import { TokenCache } from '../../../src/infrastructure/token-cache';

describe('TokenCache', () => {
  let tokenCache: TokenCache;

  beforeEach(() => {
    tokenCache = new TokenCache(300); // 5 minute buffer
  });

  describe('isValid', () => {
    it('should return false when no token is cached', () => {
      expect(tokenCache.isValid()).toBe(false);
    });

    it('should return true when token is cached and not expired', () => {
      tokenCache.set('valid-token', 3600); // 1 hour
      expect(tokenCache.isValid()).toBe(true);
    });

    it('should return false when token is expired', () => {
      tokenCache.set('expired-token', 0); // Already expired
      expect(tokenCache.isValid()).toBe(false);
    });

    it('should return false when token is within buffer period', () => {
      tokenCache.set('expiring-soon-token', 200); // 200 seconds (less than 300 second buffer)
      expect(tokenCache.isValid()).toBe(false);
    });

    it('should return true when token expires beyond buffer period', () => {
      tokenCache.set('valid-token', 400); // 400 seconds (more than 300 second buffer)
      expect(tokenCache.isValid()).toBe(true);
    });
  });

  describe('get', () => {
    it('should return null when no token is cached', () => {
      expect(tokenCache.get()).toBeNull();
    });

    it('should return the cached token when valid', () => {
      const token = 'test-access-token';
      tokenCache.set(token, 3600);
      expect(tokenCache.get()).toBe(token);
    });

    it('should return null when token is expired', () => {
      tokenCache.set('expired-token', 0);
      expect(tokenCache.get()).toBeNull();
    });

    it('should return null when token is within buffer period', () => {
      tokenCache.set('expiring-soon-token', 200);
      expect(tokenCache.get()).toBeNull();
    });
  });

  describe('set', () => {
    it('should store token with correct expiry time', () => {
      const token = 'new-token';
      tokenCache.set(token, 3600);
      
      expect(tokenCache.get()).toBe(token);
      expect(tokenCache.isValid()).toBe(true);
    });

    it('should overwrite existing token', () => {
      tokenCache.set('old-token', 3600);
      tokenCache.set('new-token', 3600);
      
      expect(tokenCache.get()).toBe('new-token');
    });

    it('should handle zero expiry time', () => {
      tokenCache.set('instant-expire-token', 0);
      expect(tokenCache.isValid()).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear the cached token', () => {
      tokenCache.set('token-to-clear', 3600);
      expect(tokenCache.isValid()).toBe(true);
      
      tokenCache.clear();
      
      expect(tokenCache.isValid()).toBe(false);
      expect(tokenCache.get()).toBeNull();
    });

    it('should be safe to call when no token is cached', () => {
      expect(() => tokenCache.clear()).not.toThrow();
      expect(tokenCache.get()).toBeNull();
    });
  });

  describe('custom buffer', () => {
    it('should respect custom buffer time', () => {
      const customCache = new TokenCache(60); // 1 minute buffer
      customCache.set('token', 90); // 90 seconds
      
      expect(customCache.isValid()).toBe(true);
    });

    it('should use default buffer when not specified', () => {
      const defaultCache = new TokenCache();
      defaultCache.set('token', 400); // 400 seconds
      
      expect(defaultCache.isValid()).toBe(true);
    });
  });
});