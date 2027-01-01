import { createServer } from "./app.js";
import { HttpsGuard } from "./https-guard.js";

const PORT = Number(process.env.PORT) || 3000;

HttpsGuard.create().ensure();

const server = createServer();

server.listen(PORT, () => {
  console.log(`backend listening on http://localhost:${PORT}`);
});

export default server;
