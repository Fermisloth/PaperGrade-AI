import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GradingResponse } from "@/types";
import { SAMPLE_ESSAY_GRADING } from "@/lib/demo-data";

let keyIndex = 0;

const boundingBoxSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ymin: { type: Type.NUMBER },
    xmin: { type: Type.NUMBER },
    ymax: { type: Type.NUMBER },
    xmax: { type: Type.NUMBER },
  },
  required: ["ymin", "xmin", "ymax", "xmax"],
};

const rubricCategorySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER, description: "Score from 0 to 10" },
    feedback: { type: Type.STRING },
    boundingBox: boundingBoxSchema,
  },
  required: ["score", "feedback"],
};

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    textLines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          content: { type: Type.STRING },
          boundingBox: boundingBoxSchema,
          confidence: { type: Type.STRING, enum: ["high", "low"] },
        },
        required: ["content", "boundingBox", "confidence"],
      },
    },
    rubric: {
      type: Type.OBJECT,
      properties: {
        structure: rubricCategorySchema,
        grammar: rubricCategorySchema,
        argument: rubricCategorySchema,
        evidence: rubricCategorySchema,
      },
      required: ["structure", "grammar", "argument", "evidence"],
    },
  },
  required: ["textLines", "rubric"],
};

export async function gradeEssayPDF(base64Data: string, mimeType: string = "application/pdf"): Promise<GradingResponse> {
  const keys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2
  ].filter(Boolean) as string[];

  if (keys.length === 0 && process.env.GEMINI_API_KEY) {
    keys.push(process.env.GEMINI_API_KEY);
  }

  if (keys.length === 0) {
    console.warn("[gemini.ts] No API keys defined in environment variables. Falling back immediately.");
    return SAMPLE_ESSAY_GRADING;
  }

  let chosenIndex = keyIndex;
  keyIndex = (keyIndex + 1) % keys.length;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const activeKey = keys[chosenIndex];
    console.log(`[gemini.ts] Attempting API call using key index ${chosenIndex} (key starting with: ${activeKey.substring(0, 8)}...)`);
    const aiInstance = new GoogleGenAI({ apiKey: activeKey, apiVersion: "v1" });

    try {
      const response = await aiInstance.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType
                }
              },
              { text: "Grade this essay." }
            ]
          }
        ],
        config: {
          systemInstruction: "Act as a strict but fair teacher grading a handwritten student essay submitted as a scanned file. Note explicitly that all bounding boxes should be relative to the first page/image only. Scale all bounding box coordinates [ymin, xmin, ymax, xmax] from 0 to 100 relative to page 1 dimensions.",
          responseMimeType: "application/json",
          responseSchema: responseSchema,
        }
      });

      console.log("[gemini.ts] Raw response text from Gemini API:", response.text);

      if (response.text) {
        try {
          const parsed = JSON.parse(response.text) as GradingResponse;
          return parsed;
        } catch (jsonErr) {
          console.error("[gemini.ts] JSON parsing error. Raw response failed validation/structure mapping. Error:", jsonErr);
          throw jsonErr;
        }
      }
      throw new Error("Empty response from Gemini");
    } catch (error: unknown) {
      const parsedError = error instanceof Error ? error : new Error(String(error));
      lastError = parsedError;
      console.error(`[gemini.ts] Error on key index ${chosenIndex} (Attempt ${attempt + 1}/${keys.length}):`, parsedError);

      const errStr = String(parsedError.message || parsedError);
      const isRateLimit = errStr.includes("429") || 
                          errStr.toLowerCase().includes("quota");

      if (isRateLimit && keys.length > 1 && attempt < keys.length - 1) {
        chosenIndex = (chosenIndex + 1) % keys.length;
        console.warn(`[gemini.ts] Rate limit (429) hit. Rotating key index to ${chosenIndex}...`);
        continue;
      }

      break;
    }
  }

  console.warn(`[gemini.ts] All API keys failed or non-retryable error hit. Falling back to SAMPLE_ESSAY_GRADING. Last error details:`, lastError);
  return SAMPLE_ESSAY_GRADING;
}
