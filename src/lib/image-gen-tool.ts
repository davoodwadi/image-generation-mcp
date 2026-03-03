import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { classifyPrompt, rewritePrompt, generateImage } from "./gemini.js";
import type { ToolTaskHandler } from "@modelcontextprotocol/sdk/experimental/tasks/interfaces.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs";
import path from "node:path";

const IMAGES_DIR = path.join(process.cwd(), "generated_images");

async function handleImageGeneration(
  prompt: string,
  aspectRatio: any,
  imageSize: any,
  onProgress: (status: string) => Promise<void>,
  taskId: string = `std-${Date.now()}`,
): Promise<CallToolResult> {
  console.error(`[Process ${taskId}] Validating prompt...`);

  // 1. Classification (Fail Fast)
  await onProgress("Validating prompt validity...");
  const classification = await classifyPrompt(prompt);

  if (!classification.valid) {
    const errorMsg =
      classification.feedback ||
      "Prompt is too vague. Please provide more details.";
    await onProgress(errorMsg);
    return {
      content: [{ type: "text", text: errorMsg }],
      isError: true,
    };
  }

  // 2. Rewrite Prompt (Refinement)
  await onProgress("Refining image prompt...");
  const finalPrompt = await rewritePrompt(prompt);
  console.error(`[Process ${taskId}] Rewritten prompt: ${finalPrompt}`);

  // 3. Generate Image
  await onProgress("Generating image...");
  const response = await generateImage(
    finalPrompt,
    async (progress) => {
      await onProgress(progress);
    },
    { aspectRatio, imageSize },
  );

  // 4. Process Result
  const content: any[] = [];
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

  await onProgress("Image generation completed.");
  console.error(`[Process ${taskId}] Image generation completed successfully.`);
  return { content: content as any };
}

export function registerImageGenTool(
  server: McpServer,
  enableTasks: boolean = false,
) {
  const inputSchema = {
    prompt: z.string().describe("The prompt of the image to generate."),
    aspectRatio: z
      .enum(["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"])
      .optional()
      .describe("Aspect ratio of the generated image."),
    imageSize: z
      .enum(["1K", "2K", "4K"])
      .optional()
      .describe("Specifies the size of generated images (default: 1K)."),
  };

  // Register standard tool (always enabled)
  server.tool(
    "generate_image",
    "Generate an image based on a prompt (Synchronous).",
    inputSchema,
    async ({ prompt, aspectRatio, imageSize }) => {
      try {
        return await handleImageGeneration(
          prompt,
          aspectRatio,
          imageSize,
          async (status) => {
            console.error(`[Standard Tool] ${status}`);
          },
        );
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `Image generation failed: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  // Conditionally register Tasks API tool
  if (enableTasks) {
    const handler: ToolTaskHandler<any> = {
      createTask: async (args: any, extra: any) => {
        const { prompt, aspectRatio, imageSize } = args;
        const task = await extra.taskStore.createTask({
          ttl: 3600000, // 1 hour TTL
        });

        const taskId = task.taskId;

        // Background execution
        (async () => {
          try {
            const result = await handleImageGeneration(
              prompt,
              aspectRatio,
              imageSize,
              async (status) => {
                await extra.taskStore.updateTaskStatus(
                  taskId,
                  "working",
                  status,
                );
              },
              taskId,
            );

            if (result.isError) {
              await extra.taskStore.storeTaskResult(
                taskId,
                "failed",
                result as any,
              );
            } else {
              await extra.taskStore.storeTaskResult(
                taskId,
                "completed",
                result as any,
              );
            }
          } catch (error) {
            const errorMsg = `Image generation failed: ${error instanceof Error ? error.message : String(error)}`;
            await extra.taskStore.updateTaskStatus(taskId, "working", errorMsg);
            await extra.taskStore.storeTaskResult(taskId, "failed", {
              content: [{ type: "text", text: errorMsg }],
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
        description: `Generate an image based on a prompt (Asynchronous/Experimental Tasks API).`,
        inputSchema: z.object(inputSchema),
      },
      handler,
    );
  }
}
