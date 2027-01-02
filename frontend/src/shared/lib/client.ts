import { TokenStorage } from "../../features/auth";

export interface CreateClientOptions {
  storage: TokenStorage;
  onRefreshFailure?: () => void;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: { path: string[]; message: string }[];
  constructor(
    status: number,
    message: string,
    code?: string,
    details?: { path: string[]; message: string }[]
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const codeToMessage: Record<string, string> = {
  VALIDATION_ERROR: "Invalid input.",
  CONFLICT: "Already exists.",
  NOT_FOUND: "Not found.",
  UNAUTHORIZED: "Invalid credentials.",
  FORBIDDEN: "Forbidden.",
  INTERNAL_ERROR: "Server error. Try again later.",
};

const statusToMessage: Record<number, string> = {
  400: "Invalid input.",
  409: "Already exists.",
  404: "Not found.",
  500: "Server error. Try again later.",
};

export function formatApiError(
  err: unknown,
  fallback: string
): { message: string; details?: { path: string[]; message: string }[] } {
  if (err instanceof ApiError) {
    if (err.code && codeToMessage[err.code]) {
      return {
        message: codeToMessage[err.code] ?? fallback,
        ...(err.details ? { details: err.details } : {}),
      };
    }
    const message = statusToMessage[err.status] ?? fallback;
    return { message, ...(err.details && err.status === 400 ? { details: err.details } : {}) };
  }
  return { message: fallback };
}

const REFRESH_PATH = "/auth/refresh";
const defaultNavigateOnRefreshFailure = () => {
  window.location.href = "/login";
};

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
        throw await this.buildApiError(response);
      }

      throw await this.buildApiError(response);
    }
  }

  private async buildApiError(response: Response): Promise<ApiError> {
    let message = `request failed: ${response.status}`;
    let code: string | undefined;
    let details: { path: string[]; message: string }[] | undefined;
    try {
      const payload = (await response.json()) as {
        error?: string;
        code?: string;
        details?: { path: string[]; message: string }[];
      };
      if (payload.error) message = payload.error;
      code = payload.code;
      details = payload.details;
    } catch {
      // non-JSON error body; keep the default message
    }
    return new ApiError(response.status, message, code, details);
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
