import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { server } from "./index.js";
const app = express();
app.use(express.json());
app.get("/", (_req, res) => res.json({ status: "ok", server: "1xbet-mcp", endpoint: "/mcp" }));
app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => transport.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.listen(Number(process.env.PORT) || 3000, "0.0.0.0");
