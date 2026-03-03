import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { taskStore, taskMessageQueue } from "./src/lib/tasks.js";
import { registerImageGenTool } from "./src/lib/image-gen-tool.js";

const ENABLE_TASKS = process.env.ENABLE_TASKS === "true";

// Initialize MCP Server
const server = new McpServer(
  {
    name: "google-image-generation",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      ...(ENABLE_TASKS
        ? {
            tasks: {
              requests: {
                tools: { call: {} },
              },
            },
          }
        : {}),
    },
    ...(ENABLE_TASKS ? { taskStore, taskMessageQueue } : {}),
  },
);

// Register Image Generation Tool
registerImageGenTool(server, ENABLE_TASKS);

// Start the server using stdio transport
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `Google Image Generation MCP Server running on stdio (Tasks ${ENABLE_TASKS ? "Enabled" : "Disabled"})`,
  );
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
