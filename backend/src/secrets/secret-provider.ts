import type { SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const SECRET_NAME_PREFIX = "opsx-sample-store";

// Embedded stub for offline/test use. Lives in production code, not test files.
class StubbedSecretsManagerClient {
  private readonly secrets: Record<string, string>;
  private readonly shouldThrow: boolean;

  constructor(secrets: Record<string, string> = {}, shouldThrow = false) {
    this.secrets = secrets;
    this.shouldThrow = shouldThrow;
  }

  async send(_command: unknown): Promise<{ SecretString?: string }> {
    if (this.shouldThrow) {
      throw new Error("vault unreachable");
    }
    return { SecretString: JSON.stringify(this.secrets) };
  }
}

export class SecretProvider {
  private readonly client: SecretsManagerClient;

  static create(
    region = process.env.AWS_REGION ?? "us-east-1",
  ): SecretProvider {
    const client = new SecretsManagerClient({ region });
    return new SecretProvider(client);
  }

  static createNull(
    secrets: Record<string, string> = {},
    shouldThrow = false,
  ): SecretProvider {
    return new SecretProvider(
      new StubbedSecretsManagerClient(secrets, shouldThrow) as unknown as SecretsManagerClient,
    );
  }

  constructor(client: SecretsManagerClient) {
    this.client = client;
  }

  async fetch(environment: string): Promise<Record<string, string>> {
    const command = new GetSecretValueCommand({
      SecretId: `${SECRET_NAME_PREFIX}/${environment}`,
    });
    const response = await this.client.send(command);
    if (!response.SecretString) {
      return {};
    }
    return JSON.parse(response.SecretString) as Record<string, string>;
  }

  inject(secrets: Record<string, string>): void {
    for (const [key, value] of Object.entries(secrets)) {
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  }
}
