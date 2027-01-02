export interface TokenStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class TokenStorage {
  private static readonly ACCESS_KEY = "opsx_access_token";
  private static readonly REFRESH_KEY = "opsx_refresh_token";

  static create(): TokenStorage {
    return new TokenStorage(localStorage);
  }

  static createNull(): TokenStorage {
    return new TokenStorage(new InMemoryTokenStore());
  }

  private constructor(private readonly _store: TokenStore) {}

  getAccessToken(): string | null {
    return this._store.getItem(TokenStorage.ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return this._store.getItem(TokenStorage.REFRESH_KEY);
  }

  setAccessToken(token: string): void {
    this._store.setItem(TokenStorage.ACCESS_KEY, token);
  }

  setRefreshToken(token: string): void {
    this._store.setItem(TokenStorage.REFRESH_KEY, token);
  }

  clear(): void {
    this._store.removeItem(TokenStorage.ACCESS_KEY);
    this._store.removeItem(TokenStorage.REFRESH_KEY);
  }
}

class InMemoryTokenStore implements TokenStore {
  private readonly _store = new Map<string, string>();

  getItem(key: string): string | null {
    return this._store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this._store.set(key, value);
  }

  removeItem(key: string): void {
    this._store.delete(key);
  }
}
