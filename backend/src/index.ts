import { createServer } from "./app.js";

const PORT = Number(process.env.PORT) || 3000;

const server = createServer();

server.listen(PORT, () => {
  console.log(`backend listening on http://localhost:${PORT}`);
});

export default server;
