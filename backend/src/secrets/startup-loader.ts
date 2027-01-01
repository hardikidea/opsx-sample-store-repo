import { SecretProvider } from "./secret-provider.js";

export class StartupLoader {
  private readonly provider: SecretProvider;

  static create(): StartupLoader {
    return new StartupLoader(SecretProvider.create());
  }

  static createNull(
    secrets: Record<string, string> = {},
    shouldThrow = false,
  ): StartupLoader {
    return new StartupLoader(SecretProvider.createNull(secrets, shouldThrow));
  }

  constructor(provider: SecretProvider) {
    this.provider = provider;
  }

  async loadSecrets(): Promise<void> {
    const environment = process.env.ENVIRONMENT;
    if (!environment) {
      throw new Error("ENVIRONMENT is required to load secrets");
    }
    const secrets = await this.provider.fetch(environment);
    this.provider.inject(secrets);
  }
}
