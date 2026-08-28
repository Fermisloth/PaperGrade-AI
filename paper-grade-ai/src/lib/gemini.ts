import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GradingResponse } from "@/types";
import { SAMPLE_ESSAY_GRADING } from "@/lib/demo-data";

// Track current key index for round-robin rotation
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

  // Fallback to old env name if neither of the new ones are defined
  if (keys.length === 0 && process.env.GEMINI_API_KEY) {
    keys.push(process.env.GEMINI_API_KEY);
  }

  if (keys.length === 0) {
    console.error("No Gemini API keys configured. Falling back to demo mode payload.");
    return SAMPLE_ESSAY_GRADING;
  }

  // Choose index for round-robin rotation
  let chosenIndex = keyIndex;
  keyIndex = (keyIndex + 1) % keys.length;

  let lastError: any = null;

  // Try the keys sequentially on 429
  for (let attempt = 0; attempt < keys.length; attempt++) {
    const activeKey = keys[chosenIndex];
    const aiInstance = new GoogleGenAI({ apiKey: activeKey });

    try {
      const response = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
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

      if (response.text) {
        const parsed = JSON.parse(response.text) as GradingResponse;
        return parsed;
      }
      throw new Error("Empty response from Gemini");
    } catch (error: any) {
      lastError = error;
      console.error(`Gemini API Call failed with key index ${chosenIndex} (Attempt ${attempt + 1}/${keys.length}):`, error);

      // Simple 429 detection check
      const errStr = String(error?.message || error || "");
      const isRateLimit = error?.status === 429 || 
                          error?.statusCode === 429 || 
                          errStr.includes("429") || 
                          errStr.toLowerCase().includes("quota");

      if (isRateLimit && keys.length > 1 && attempt < keys.length - 1) {
        // Move index to the other key and retry
        chosenIndex = (chosenIndex + 1) % keys.length;
        console.warn(`Rate limit (429) hit. Retrying with key index ${chosenIndex}...`);
        continue;
      }
      
      // If it's not a retryable 429 rate limit or we have run out of keys, break out and fall back to demo
      break;
    }
  }

  console.error("Gemini API failures exhausted, falling back to demo payload. Last Error:", lastError);
  return SAMPLE_ESSAY_GRADING;
}
