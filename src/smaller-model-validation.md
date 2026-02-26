# Prompting deep research models

Image generation in Gemini follows a three step process:

Step 1:
Classifications: When you give a query for image generation, an intermediate model (like gemini-3-flash-preview) classifies the prompt as valid or invalid.
Invalid prompts contain a feedback key to be returned to the client.
Feedback would explain what is missing and what should be improved.

We need a system prompt for this classification using zod to generate true/false answers and the feedback. Refer to @google-api-rules for structured outputs in google genai.

If the prompt is valid, proceed.
if invalid, finish and return classifier's feedback to the client.

Step 2:
Prompt rewriting: An intermediate model (gemini-3-flash-preview) takes the prompt and produces a more detailed prompt.

Step 3:
Image generation: The detailed, expanded prompt is passed to the image generation model, which conducts the image and returns it.


Step 1: Ask clarifying questions from the mcpClient

```javascript
const instructionsForClasification = `
You are talking to a user who is asking for an image to be generated. Your job is to determine whether the user's prompt for image generation is valid or not in order to successfully complete the task.

GUIDELINES:
<to be filled>

IMPORTANT: Do NOT generate image yourself.
`;
// here, the instructions use the smaller model to ask the mcpClient clarifying questions

const prompt = "create photo of a man in space...";

// call gemini-3-flash-preview using the instructions as system prompt and the agent's prompt as user message...
```

If the classifier deems the prompt as valid, based on the prompt, enrich the prompt using `gemini-3-flash-preview`:

```javascript
const instructionsForFinalPrompt = `System prompt for the small model to improve the prompt from the client. Use prompting-guide.md to create this`;

// call the small model and ask it to create the final prompt based on the prompt by the mcpClient and the instructionsForFinalPrompt.
```

Pass the final prompt to the image generation model.