# Google Image Generation MCP Server

A Model Context Protocol (MCP) server that provides image generation capabilities using Google's Gemini models. This server includes a robust pipeline for validating and enhancing prompts before generating images.

## Features

- **Evaluate**: Checks if the user's prompt is descriptive enough for high-quality image generation.
- **Enhance**: Automatically rewrites and improves prompts to follow best practices for image generation models.
- **Execute**: Uses the `gemini-3-pro-image-preview` model to generate images.
- **Task-Based Workflow**: Implements the MCP Tasks interface for handling long-running operations.

## Prerequisites

- Node.js (v18 or higher recommended)
- [Bun](https://bun.sh/) (used for building and running)
- A Google Cloud Project with the Gemini API enabled
- An API Key for the Gemini API

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd google-image-generation-mcp
   ```

2. Install dependencies:
   ```bash
   bun install
   ```

3. Build the project:
   ```bash
   bun run build
   ```

## Configuration

You need to set the `GOOGLE_API_KEY` environment variable.

Additionally, you can enable the experimental **Tasks API** by setting `ENABLE_TASKS=true`. By default, the server uses the standard MCP Tools API.

- `GOOGLE_API_KEY`: Your Google Gemini API key.
- `ENABLE_TASKS`: (Optional) Set to `true` to enable the experimental Tasks API for asynchronous image generation.

### Using with Claude Desktop

Add the following configuration to your `claude_desktop_config.json` file (typically located at `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS or `%APPDATA%\Claude\claude_desktop_config.json` on Windows):

```json
{
  "mcpServers": {
    "google-image-generation": {
      "command": "bun",
      "args": ["run", "/absolute/path/to/google-image-generation-mcp/build/index.js"],
      "env": {
        "GOOGLE_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

Make sure to replace `/absolute/path/to/google-image-generation-mcp` with the actual path to your cloned repository.

## Usage

This server exposes an MCP Tool named `generate_image` that can be used by MCP clients (like Claude).

By default, this tool uses the standard MCP Tools API (synchronous). If you enable the Tasks API (`ENABLE_TASKS=true`), an additional experimental version of `generate_image` will be available that supports asynchronous execution and status polling.

When you ask the model to generate an image, the server will:
1.  **Evaluate** your prompt to ensure it's detailed enough.
2.  **Enhance** your prompt to optimize it for the image generation model.
3.  **Execute** the refined prompt to generate the image.

The tool uses the `gemini-3-pro-image-preview` model and requires a descriptive prompt. If your prompt is too vague, the tool will return an error suggesting you provide more details.

## Output

Generated images are saved in the `generated_images` directory within the server's working directory. The tool returns both the base64-encoded image data and the file path to the saved image.

## How it Works

The server follows the **Triple E (EEE) Workflow** to ensure high-quality image generation:

![workflow](/assets/workflow-diagram.png)

1.  **Evaluate**: A fast check using `gemini-3-flash-preview` to determine if the prompt is descriptive enough. If not, it returns feedback asking for more details.
2.  **Enhance**: If valid, the prompt is rewritten by an expert prompt engineer model (also `gemini-3-flash-preview`) to include details about lighting, composition, and style based on established best practices.
3.  **Execute**: The refined prompt is sent to `gemini-3-pro-image-preview` to generate the final image.

## Models Used

-   **Evaluate & Enhance**: `gemini-3-flash-preview` - Selected for speed and reasoning capabilities.
-   **Execute**: `gemini-3-pro-image-preview` - Google's state-of-the-art image generation model.

## Development

To run the server in development mode (if you have a setup that supports it) or to rebuild:

```bash
bun run build
bun run start
```

## License

ISC
