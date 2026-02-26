import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { taskStore, taskMessageQueue } from "./src/lib/tasks.js";
import { registerImageGenTool } from "./src/lib/image-gen-tool.js";

// Initialize MCP Server with Tasks capability
const server = new McpServer(
  {
    name: "google-image-generation",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      tasks: {
        requests: {
          tools: { call: {} },
        },
      },
    },
    taskStore,
    taskMessageQueue,
  },
);

// Register Image Generation Tool (using Tasks API)
registerImageGenTool(server);

// Start the server using stdio transport
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    "Google Image Generation MCP Server running on stdio (Tasks Enabled)",
  );
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
