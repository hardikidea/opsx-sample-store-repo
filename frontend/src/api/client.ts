import { TokenStorage } from "../auth/storage";

export interface CreateClientOptions {
  storage: TokenStorage;
  onRefreshFailure?: () => void;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const REFRESH_PATH = "/auth/refresh";
const defaultNavigateOnRefreshFailure = () => {
  window.location.href = "/login";
};

export function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 400:
        return "Invalid input.";
      case 409:
        return "Already exists.";
      case 404:
        return "Not found.";
      case 500:
        return "Server error. Try again later.";
      default:
        return fallback;
    }
  }
  return fallback;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly storage: TokenStorage;
  private readonly onRefreshFailure: () => void;
  private refreshing: Promise<string | null> | null = null;
  private readonly responses = new Map<string, Response>();

  private constructor(
    baseUrl: string,
    storage: TokenStorage,
    onRefreshFailure: () => void
  ) {
    this.baseUrl = baseUrl;
    this.storage = storage;
    this.onRefreshFailure = onRefreshFailure;
  }

  static create(baseUrl: string, options: CreateClientOptions): ApiClient {
    const { storage, onRefreshFailure } = options;
    return new ApiClient(
      baseUrl,
      storage,
      onRefreshFailure ?? defaultNavigateOnRefreshFailure
    );
  }

  static createNull(): ApiClient {
    return new ApiClient("http://localhost", TokenStorage.createNull(), () => {});
  }

  respondWith(method: string, path: string, response: Response): void {
    this.responses.set(`${method.toUpperCase()} ${path}`, response);
  }

  private stubbedResponse(pathKey: string): Response | undefined {
    const stored = this.responses.get(pathKey);
    if (!stored) return undefined;
    return stored.clone();
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    let accessToken = this.storage.getAccessToken();
    let retried = false;

    while (true) {
      const response = await this._fetch(method, path, body, accessToken);

      if (response.ok) {
        return (await response.json()) as T;
      }

      if (response.status === 401 && !retried) {
        retried = true;
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          accessToken = refreshed;
          continue;
        }
        this.storage.clear();
        this.onRefreshFailure();
        throw new ApiError(response.status, `request failed: ${response.status}`);
      }

      throw new ApiError(response.status, `request failed: ${response.status}`);
    }
  }

  private async _fetch(
    method: string,
    path: string,
    body?: unknown,
    accessToken?: string | null
  ): Promise<Response> {
    const stubbed = this.stubbedResponse(`${method.toUpperCase()} ${path}`);
    if (stubbed) return stubbed;

    return fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        "Content-Type": "application/json",
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshing) return this.refreshing;
    this.refreshing = this.doRefresh();
    const result = await this.refreshing;
    this.refreshing = null;
    return result;
  }

  private async doRefresh(): Promise<string | null> {
    const refreshToken = this.storage.getRefreshToken();
    if (!refreshToken) return null;
    const response = await fetch(`${this.baseUrl}${REFRESH_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { accessToken?: string };
    if (!data.accessToken) return null;
    this.storage.setAccessToken(data.accessToken);
    return data.accessToken;
  }
}
