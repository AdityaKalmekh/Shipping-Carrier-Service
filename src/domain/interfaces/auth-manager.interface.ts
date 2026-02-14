export interface IAuthManager {
  getAccessToken(): Promise<string>;
  refreshToken(): Promise<string>;
  clearCache(): void;
}
