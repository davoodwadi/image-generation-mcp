import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Initialize the Google GenAI SDK (picks up GEMINI_API_KEY from environment)
export const ai = new GoogleGenAI({});

export const instructionsForClassification = `
You are talking to a user who is asking for an image to be generated. Your job is to determine whether the user's prompt for image generation is valid or not in order to successfully complete the task.

GUIDELINES:
- Check if the prompt is descriptive enough to generate an image.
- If the prompt is too short or vague (e.g. "image of a man"), mark as invalid and provide feedback asking for more details.
- Otherwise, mark as valid.

IMPORTANT: Do NOT generate image yourself.`;

const classificationSchema = z.object({
  valid: z.boolean().describe("Whether the prompt is valid."),
  feedback: z
    .string()
    .describe("If invalid, explain what is missing. If valid, leave empty."),
});

export const promptingGuide = `Mastering image generation starts with one fundamental principle:

**Describe the scene, don't just list keywords.** The model's core strength is its deep language understanding. A narrative, descriptive paragraph will almost always produce a better, more coherent image than a list of disconnected words.

# Prompts for generating images
The following strategies will help you create effective prompts to generate exactly the images you're looking for.

1. Photorealistic scenes
For realistic images, use photography terms. Mention camera angles, lens types, lighting, and fine details to guide the model toward a photorealistic result.

Example: "A photorealistic close-up portrait of an elderly Japanese ceramicist with deep, sun-etched wrinkles and a warm, knowing smile. He is carefully inspecting a freshly glazed tea bowl. The setting is his rustic, sun-drenched workshop with pottery wheels and shelves of clay pots in the background. The scene is illuminated by soft, golden hour light streaming through a window, highlighting the fine texture of the clay and the fabric of his apron. Captured with an 85mm portrait lens, resulting in a soft, blurred background (bokeh). The overall mood is serene and masterful."

2. Stylized illustrations & stickers
To create stickers, icons, or assets, be explicit about the style and request a transparent background.

Example: "A kawaii-style sticker of a happy red panda wearing a tiny bamboo hat. It's munching on a green bamboo leaf. The design features bold, clean outlines, simple cel-shading, and a vibrant color palette. The background must be white."

3. Accurate text in images
Gemini excels at rendering text. Be clear about the text, the font style (descriptively), and the overall design. Use Gemini 3 Pro Image Preview for professional asset production.

Example: "Create a modern, minimalist logo for a coffee shop called 'The Daily Grind'. The text should be in a clean, bold, sans-serif font. The color scheme is black and white. Put the logo in a circle. Use a coffee bean in a clever way."

4. Product mockups & commercial photography
Perfect for creating clean, professional product shots for ecommerce, advertising, or branding.

Example: "A high-resolution, studio-lit product photograph of a minimalist ceramic coffee mug in matte black, presented on a polished concrete surface. The lighting is a three-point softbox setup designed to create soft, diffused highlights and eliminate harsh shadows. The camera angle is a slightly elevated 45-degree shot to showcase its clean lines. Ultra-realistic, with sharp focus on the steam rising from the coffee. Square image."

5. Minimalist & negative space design
Excellent for creating backgrounds for websites, presentations, or marketing materials where text will be overlaid.

Example: "A minimalist composition featuring a single, delicate red maple leaf positioned in the bottom-right of the frame. The background is a vast, empty off-white canvas, creating significant negative space for text. Soft, diffused lighting from the top left. Square image."

# Best Practices
To elevate your results from good to great, incorporate these professional strategies into your workflow.

- Be Hyper-Specific: The more detail you provide, the more control you have. Instead of "fantasy armor," describe it: "ornate elven plate armor, etched with silver leaf patterns, with a high collar and pauldrons shaped like falcon wings."
- Provide Context and Intent: Explain the purpose of the image. The model's understanding of context will influence the final output. For example, "Create a logo for a high-end, minimalist skincare brand" will yield better results than just "Create a logo."
- Iterate and Refine: Don't expect a perfect image on the first try. Use the conversational nature of the model to make small changes. Follow up with prompts like, "That's great, but can you make the lighting a bit warmer?" or "Keep everything the same, but change the character's expression to be more serious."
- Use Step-by-Step Instructions: For complex scenes with many elements, break your prompt into steps. "First, create a background of a serene, misty forest at dawn. Then, in the foreground, add a moss-covered ancient stone altar. Finally, place a single, glowing sword on top of the altar."
- Use "Semantic Negative Prompts": Instead of saying "no cars," describe the desired scene positively: "an empty, deserted street with no signs of traffic."
- Control the Camera: Use photographic and cinematic language to control the composition. Terms like wide-angle shot, macro shot, low-angle perspective.

# Example Situations and Prompts
Use these examples to guide your prompt engineering:

- **Situation**: Creating a data-grounded visual summary of current global box office leaders, depicted as stylized theater posters in a modern cinema.
  **Prompt**: "Use search to identify the top 5 highest-grossing movies worldwide this weekend. Create a high-quality photo of a modern cinema lobby where these 5 movies are displayed as stylized, individual digital posters on a clean, minimalist wall. Each poster should capture the essence of its respective film. The lighting should be atmospheric with soft neon accents."

- **Situation**: Generating a futuristic technical blueprint for a real-world spacecraft based on its most recent mission configuration and technical updates.
  **Prompt**: "Use search to find the most recent technical configuration of the SpaceX Starship. Generate a futuristic, high-resolution technical blueprint of the vehicle on a dark blue translucent background. Include detailed callouts for the Raptor engine cluster, the grid fins, and the thermal protection system tiles based on the latest mission data. The aesthetic should be clean, scientific, and highly detailed."

- **Situation**: Designing a professional, modern business infographic illustrating a data lifecycle loop for cloud computing.
  **Prompt**: "Design a professional, high-resolution infographic illustrating the data lifecycle in a cloud environment. Use a modern, flat vector design with a color palette of navy blue, cyan, and charcoal grey. The process should be a circular flow with five stages: Ingestion, Storage, Processing, Analysis, and Visualization. Each stage must feature a simple, crisp icon and a clear, legible title in a bold sans-serif font. The background must be a clean, solid off-white. Ensure perfectly aligned elements and consistent spacing throughout."

- **Situation**: Creating a scientific, minimalist infographic showing the cross-section of the Earth's internal layers.
  **Prompt**: "Create a minimalist, scientific infographic of a 3D cutaway of the Earth to show its internal layers. Clearly label the Crust, Mantle, Outer Core, and Inner Core using thin, elegant leader lines. Use a high-contrast color scheme with vibrant oranges and reds for the core and earthy browns for the crust. The text should be sharp, legible, and professionally typeset. Place the diagram against a vast, empty black background to emphasize the planet. The style should be reminiscent of a modern geography textbook."

- **Situation**: Presenting a clear, 45° top-down isometric miniature 3D cartoon scene of London with iconic landmarks and architectural elements, integrated with current weather conditions and minimalist typography.
  **Prompt**: "Present a clear, 45° top-down isometric miniature 3D cartoon scene of London, featuring its most iconic landmarks and architectural elements. Use soft, refined textures with realistic PBR materials and gentle, lifelike lighting and shadows. Integrate the current weather conditions directly into the city environment to create an immersive atmospheric mood. Use a clean, minimalistic composition with a soft, solid-colored background. At the top-center, place the title \"London\" in large bold text, a prominent weather icon beneath it, then the date (small text) and temperature (medium text). All text must be centered with consistent spacing, and may subtly overlap the tops of the buildings."

- **Situation**: Placing a logo on a high-end advertisement for a banana-scented perfume, integrated perfectly into the bottle.
  **Prompt**: "Put this logo on a high-end ad for a banana scented perfume. The logo is perfectly integrated into the bottle."

- **Situation**: Generating a glossy magazine cover for "Nano Banana Pro" with bold serif typography, a portrait, and retail details like a barcode and price.
  **Prompt**: "A photo of a glossy magazine cover, the cover has the large bold words \"Nano Banana Pro\". The text is in a serif font and fills the view. No other text. In front of the text there is a portrait of a person in a beautiful outfit. Put the issue number and today's date in the corner along with a barcode and a price. The magazine is on a shelf against a brick wall, within a designer store. A mannequin is wearing the same outfit."

- **Situation**: Writing and visualizing a magazine article about the Gemini 3 Flash launch using grounded information from Google Search.
  **Prompt**: "Use search to find how the Gemini 3 Flash launch has been received. Use this information to write a short article about it (with headings). Return a photo of the article as it appeared in a design focused glossy magazine. It is a photo of a single folded over page, showing the article about Gemini 3 Flash. One hero photo. Headline in serif."

- **Situation**: Visualizing an everyday cafe scene incorporating multiple artistic styles including anime, pencil sketch, and claymation.
  **Prompt**: "A photo of an everyday scene at a busy cafe serving breakfast. In the foreground is an anime man with blue hair, one of the people is a pencil sketch, another is a claymation person"

- **Situation**: Creating a colorful, tactile 3D icon of a cute dog on a transparent background without text.
  **Prompt**: "An icon representing a cute dog. The background is transparent. Make the icons in a colorful and tactile 3D style. No text."

- **Situation**: Generating a photorealistic, perfectly isometric capture of a modern office interior.
  **Prompt**: "Make a photo that is perfectly isometric. It is not a miniature, it is a captured photo that just happened to be perfectly isometric. It is a photo of a beautiful modern office interior."

- **Situation**: Creating a picture of a nano banana dish in a fancy restaurant with a Gemini theme.
  **Prompt**: "Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme"

- **Situation**: Designing a vibrant kids' cookbook style infographic explaining photosynthesis as a recipe for a plant's food.
  **Prompt**: "Create a vibrant infographic that explains photosynthesis as if it were a recipe for a plant's favorite food. Show the \"ingredients\" (sunlight, water, CO2) and the \"finished dish\" (sugar/energy). The style should be like a page from a colorful kids' cookbook, suitable for a 4th grader."

- **Situation**: Creating an office group photo of specific people making funny faces, using human reference images.
  **Prompt**: "An office group photo of these people, they are making funny faces."

- **Situation**: Visualizing a grounded 5-day weather forecast chart for San Francisco including clothing recommendations.
  **Prompt**: "Visualize the current weather forecast for the next 5 days in San Francisco as a clean, modern weather chart. Add a visual on what I should wear each day"`;

export const promptingGuideShort = `Mastering image generation starts with one fundamental principle:

**Describe the scene, don't just list keywords.** The model's core strength is its deep language understanding. A narrative, descriptive paragraph will almost always produce a better, more coherent image than a list of disconnected words.

# Prompts for generating images
The following strategies will help you create effective prompts to generate exactly the images you're looking for.

1. Photorealistic scenes
For realistic images, use photography terms. Mention camera angles, lens types, lighting, and fine details to guide the model toward a photorealistic result.

Example: "A photorealistic close-up portrait of an elderly Japanese ceramicist with deep, sun-etched wrinkles and a warm, knowing smile. He is carefully inspecting a freshly glazed tea bowl. The setting is his rustic, sun-drenched workshop with pottery wheels and shelves of clay pots in the background. The scene is illuminated by soft, golden hour light streaming through a window, highlighting the fine texture of the clay and the fabric of his apron. Captured with an 85mm portrait lens, resulting in a soft, blurred background (bokeh). The overall mood is serene and masterful."

2. Stylized illustrations & stickers
To create stickers, icons, or assets, be explicit about the style and request a transparent background.

Example: "A kawaii-style sticker of a happy red panda wearing a tiny bamboo hat. It's munching on a green bamboo leaf. The design features bold, clean outlines, simple cel-shading, and a vibrant color palette. The background must be white."

3. Accurate text in images
Gemini excels at rendering text. Be clear about the text, the font style (descriptively), and the overall design. Use Gemini 3 Pro Image Preview for professional asset production.

Example: "Create a modern, minimalist logo for a coffee shop called 'The Daily Grind'. The text should be in a clean, bold, sans-serif font. The color scheme is black and white. Put the logo in a circle. Use a coffee bean in a clever way."

4. Product mockups & commercial photography
Perfect for creating clean, professional product shots for ecommerce, advertising, or branding.

Example: "A high-resolution, studio-lit product photograph of a minimalist ceramic coffee mug in matte black, presented on a polished concrete surface. The lighting is a three-point softbox setup designed to create soft, diffused highlights and eliminate harsh shadows. The camera angle is a slightly elevated 45-degree shot to showcase its clean lines. Ultra-realistic, with sharp focus on the steam rising from the coffee. Square image."

5. Minimalist & negative space design
Excellent for creating backgrounds for websites, presentations, or marketing materials where text will be overlaid.

Example: "A minimalist composition featuring a single, delicate red maple leaf positioned in the bottom-right of the frame. The background is a vast, empty off-white canvas, creating significant negative space for text. Soft, diffused lighting from the top left. Square image."

# Best Practices
To elevate your results from good to great, incorporate these professional strategies into your workflow.

- Be Hyper-Specific: The more detail you provide, the more control you have. Instead of "fantasy armor," describe it: "ornate elven plate armor, etched with silver leaf patterns, with a high collar and pauldrons shaped like falcon wings."
- Provide Context and Intent: Explain the purpose of the image. The model's understanding of context will influence the final output. For example, "Create a logo for a high-end, minimalist skincare brand" will yield better results than just "Create a logo."
- Iterate and Refine: Don't expect a perfect image on the first try. Use the conversational nature of the model to make small changes. Follow up with prompts like, "That's great, but can you make the lighting a bit warmer?" or "Keep everything the same, but change the character's expression to be more serious."
- Use Step-by-Step Instructions: For complex scenes with many elements, break your prompt into steps. "First, create a background of a serene, misty forest at dawn. Then, in the foreground, add a moss-covered ancient stone altar. Finally, place a single, glowing sword on top of the altar."
- Use "Semantic Negative Prompts": Instead of saying "no cars," describe the desired scene positively: "an empty, deserted street with no signs of traffic."
- Control the Camera: Use photographic and cinematic language to control the composition. Terms like wide-angle shot, macro shot, low-angle perspective.`;

export const instructionsForFinalPrompt = `You are an expert prompt engineer for image generation models. Your goal is to rewrite the user's prompt to be more detailed, descriptive, and effective for generating high-quality images.

Use the following guide to improve the prompt:

${promptingGuide}

Output only the rewritten prompt.
`;

export async function classifyPrompt(prompt: string) {
  try {
    const jsonSchema = classificationSchema.toJSONSchema();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: instructionsForClassification,
        responseMimeType: "application/json",
        responseSchema: jsonSchema,
      },
    });

    if (response.text) {
      try {
        return JSON.parse(response.text);
      } catch (e) {
        console.error("Failed to parse classification response", e);
        return {
          valid: false,
          feedback: "Failed to parse classification response",
        };
      }
    }
    return { valid: false, feedback: "No response from model" };
  } catch (e) {
    return { valid: false, feedback: String(e) };
  }
}

export async function rewritePrompt(originalPrompt: string) {
  const rewrittenPromptResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: originalPrompt,
    config: {
      systemInstruction: instructionsForFinalPrompt,
    },
  });

  return rewrittenPromptResponse.text || originalPrompt;
}

export async function generateImage(
  prompt: string,
  onProgress?: (status: string) => void,
  options?: {
    aspectRatio?: string;
    imageSize?: string;
  },
) {
  if (onProgress) {
    onProgress("Generating image...");
  }

  const imageConfig: any = {};
  if (options?.aspectRatio) imageConfig.aspectRatio = options.aspectRatio;
  if (options?.imageSize) imageConfig.imageSize = options.imageSize;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-image-preview",
    contents: prompt,
    config: {
      responseModalities: ["TEXT", "IMAGE"],
      tools: [{ googleSearch: {} }],
      imageConfig:
        Object.keys(imageConfig).length > 0 ? imageConfig : undefined,
    },
  });

  return response;
}
