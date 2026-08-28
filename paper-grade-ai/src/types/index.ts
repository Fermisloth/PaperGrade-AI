export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface TextLine {
  content: string;
  boundingBox: BoundingBox;
  confidence: "high" | "low";
}

export interface RubricCategory {
  score: number; // 0-10
  feedback: string;
  boundingBox?: BoundingBox;
}

export interface Rubric {
  structure: RubricCategory;
  grammar: RubricCategory;
  argument: RubricCategory;
  evidence: RubricCategory;
}

export interface GradingResponse {
  textLines: TextLine[];
  rubric: Rubric;
}

export interface BatchResult {
  filename: string;
  mimeType: string;
  base64Data: string;
  previewDataUrl: string;
  gradingResponse: GradingResponse;
  avgScore: number;
}
