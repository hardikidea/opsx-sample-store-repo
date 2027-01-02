import { createServer } from "./app.js";
import { DatabaseBootstrap } from "./db/database-bootstrap.js";
import { HttpsGuard } from "./https-guard.js";
import { SecretsManagerClient } from "@aws-sdk/client-secrets-manager";
import { SecretProvider } from "./secrets/secret-provider.js";
import { StartupLoader } from "./secrets/startup-loader.js";

const PORT = Number(process.env.PORT) || 3000;

HttpsGuard.create().ensure();

const client = new SecretsManagerClient({ region: process.env.AWS_REGION ?? "us-east-1" });
const provider = new SecretProvider(client);
const loader = new StartupLoader(provider);

await loader.loadSecrets();

await DatabaseBootstrap.create().bootstrap();

const server = createServer();

server.listen(PORT, () => {
  console.log(`backend listening on http://localhost:${PORT}`);
});

export default server;
