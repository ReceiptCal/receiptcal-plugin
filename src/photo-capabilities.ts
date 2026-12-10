import type { Capability, JsonObject, ToolAnnotations } from "./types.js";
import { UPLOADED_IMAGE_SCHEMA } from "./uploaded-image.js";

const stageWrite: ToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

const object = (properties: Record<string, JsonObject>, required: string[] = []): JsonObject => ({
  type: "object",
  properties,
  ...(required.length > 0 ? { required } : {}),
  additionalProperties: false,
});

/**
 * Photos the user attaches in hosts that pass files to remote tools
 * (ChatGPT `openai/fileParams`). Elsewhere the assistant reads the photo and
 * uses analyze_receipt_text or log_recognized_food.
 */
export const PHOTO_CAPABILITIES: Capability[] = [
  {
    name: "analyze_receipt_image",
    title: "Prepare receipt photo analysis",
    description: "Stage analysis of a receipt photo the user attached in the chat (PNG, JPEG, HEIC or WebP, under 4 MB). Analysis records are stored by ReceiptCal. If the host cannot pass files to tools, use analyze_receipt_text with the receipt's text instead.",
    inputSchema: object({ image: UPLOADED_IMAGE_SCHEMA }, ["image"]),
    annotations: stageWrite,
    execution: "prepare",
    confirmationPrompt: "Upload this receipt photo to ReceiptCal and store its analysis?",
    transport: { kind: "uploaded_image", target: "receipt" },
    fileParams: ["image"],
  },
  {
    name: "log_meal_photo",
    title: "Prepare meal photo log",
    description: "Stage logging a meal from a food photo the user attached in the chat (under 4 MB). ReceiptCal recognizes the food and estimates nutrition with labelled provenance, the same as a camera scan in the app. If the host cannot pass files to tools, name the foods and use log_recognized_food instead.",
    inputSchema: object({
      image: UPLOADED_IMAGE_SCHEMA,
      captured_at: { type: "string", maxLength: 40, description: "When the photo was taken (ISO 8601), if known." },
    }, ["image"]),
    annotations: stageWrite,
    execution: "prepare",
    confirmationPrompt: "Log the meal in this photo to ReceiptCal?",
    transport: { kind: "uploaded_image", target: "meal" },
    fileParams: ["image"],
  },
];
