import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  classifyPrompt,
  rewritePrompt,
  generateImage,
  promptingGuideShort,
} from "./gemini.js";
import type { ToolTaskHandler } from "@modelcontextprotocol/sdk/experimental/tasks/interfaces.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs";
import path from "node:path";

const IMAGES_DIR = path.join(process.cwd(), "generated_images");

export function registerImageGenTool(server: McpServer) {
  const inputSchema = z.object({
    prompt: z.string().describe("The prompt of the image to generate."),
    aspectRatio: z
      .enum(["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"])
      .optional()
      .describe("Aspect ratio of the generated image."),
    imageSize: z
      .enum(["1K", "2K", "4K"])
      .optional()
      .describe("Specifies the size of generated images (default: 1K)."),
  });

  const handler: ToolTaskHandler<any> = {
    createTask: async (args: any, extra: any) => {
      const { prompt, aspectRatio, imageSize } = args;
      // Create the task in the store
      const task = await extra.taskStore.createTask({
        ttl: 3600000, // 1 hour TTL
      });

      const taskId = task.taskId;

      // Start the long-running process in the background
      (async () => {
        try {
          console.error(`[Task ${taskId}] Validating prompt...`);

          // 1. Classification (Fail Fast)
          await extra.taskStore.updateTaskStatus(
            taskId,
            "working",
            "Validating prompt validity...",
          );
          const classification = await classifyPrompt(prompt);

          if (!classification.valid) {
            const errorMsg =
              classification.feedback ||
              "Prompt is too vague. Please provide more details.";

            await extra.taskStore.updateTaskStatus(taskId, "working", errorMsg);

            await extra.taskStore.storeTaskResult(taskId, "failed", {
              content: [
                {
                  type: "text",
                  text: errorMsg,
                },
              ],
              isError: true,
              _meta: {
                error: errorMsg,
              },
            } as any);
            return;
          }

          // 2. Rewrite Prompt (Refinement)
          await extra.taskStore.updateTaskStatus(
            taskId,
            "working",
            "Refining image prompt...",
          );
          const finalPrompt = await rewritePrompt(prompt);

          console.error(`[Task ${taskId}] Rewritten prompt: ${finalPrompt}`);

          // 3. Generate Image
          await extra.taskStore.updateTaskStatus(
            taskId,
            "working",
            "Generating image...",
          );

          const response = await generateImage(
            finalPrompt,
            async (progress) => {
              await extra.taskStore.updateTaskStatus(
                taskId,
                "working",
                progress,
              );
            },
            { aspectRatio, imageSize },
          );

          // 4. Process Result
          const content = [];
          if (!response.candidates || response.candidates.length === 0) {
            content.push({ type: "text", text: "No image generated." });
          } else {
            const candidate = response.candidates[0];
            const parts = candidate.content?.parts;
            const part = parts?.[0];

            if (part?.inlineData && part.inlineData.data) {
              const base64Data = part.inlineData.data;
              const mimeType = part.inlineData.mimeType || "image/png";

              if (!fs.existsSync(IMAGES_DIR)) {
                fs.mkdirSync(IMAGES_DIR, { recursive: true });
              }

              const extension = mimeType.split("/")[1] || "png";
              const filename = `image-${taskId}-${Date.now()}.${extension}`;
              const filePath = path.join(IMAGES_DIR, filename);

              fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));

              content.push({
                type: "text",
                text: `Image saved to: ${filePath}`,
              });

              content.push({
                type: "image",
                data: base64Data,
                mimeType: mimeType,
              });
            } else {
              content.push({ type: "text", text: "No image data returned." });
            }
          }

          await extra.taskStore.updateTaskStatus(
            taskId,
            "working",
            "Image generation completed.",
          );
          await extra.taskStore.storeTaskResult(taskId, "completed", {
            content: content,
          } as any);

          console.error(
            `[Task ${taskId}] Image generation completed successfully.`,
          );
        } catch (error) {
          const errorMsg = `Image generation failed: ${error instanceof Error ? error.message : String(error)}`;
          console.error(`[Task ${taskId}] Failed:`, error);

          await extra.taskStore.updateTaskStatus(taskId, "working", errorMsg);

          await extra.taskStore.storeTaskResult(taskId, "failed", {
            content: [
              {
                type: "text",
                text: errorMsg,
              },
            ],
            isError: true,
            _meta: {
              error: error instanceof Error ? error.stack : String(error),
            },
          } as any);
        }
      })();

      return { task };
    },
    getTask: async (_args: any, extra: any) => {
      const task = await extra.taskStore.getTask(extra.taskId);
      if (!task) throw new Error(`Task ${extra.taskId} not found`);
      return task;
    },
    getTaskResult: async (_args: any, extra: any) => {
      const result = await extra.taskStore.getTaskResult(extra.taskId);
      return result as CallToolResult;
    },
  };

  server.experimental.tasks.registerToolTask(
    "generate_image",
    {
      description: `Generate an image based on a prompt.

${promptingGuideShort}`,
      inputSchema,
    },
    handler,
  );
}
