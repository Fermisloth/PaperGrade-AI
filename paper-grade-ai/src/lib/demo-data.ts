import { GradingResponse } from "@/types";

export const SAMPLE_ESSAY_GRADING: GradingResponse = {
  textLines: [
    {
      content: "Symbolism plays a crucial role in Harper Lee's novel, To Kill a Mockingbird",
      boundingBox: { ymin: 19.5, xmin: 20, ymax: 27.5, xmax: 85 },
      confidence: "high"
    },
    {
      content: "mockingbird itself. [Insert a transition here]",
      boundingBox: { ymin: 35, xmin: 16, ymax: 39, xmax: 80 },
      confidence: "low"
    },
    {
      content: "definitioned in the fow enemies of symbolism",
      boundingBox: { ymin: 39.5, xmin: 16.5, ymax: 47, xmax: 85 },
      confidence: "low"
    },
    {
      content: "Boo Radley is the right now and symbolis in a symbolism",
      boundingBox: { ymin: 71, xmin: 16.5, ymax: 74.5, xmax: 87.5 },
      confidence: "low"
    }
  ],
  rubric: {
    structure: {
      score: 7,
      feedback: "Good intro! The overall flow is promising, but mock transitions are missing between paragraphs. Add a transition word/phrase to improve structure.",
      boundingBox: { ymin: 35, xmin: 16, ymax: 39, xmax: 80 }
    },
    grammar: {
      score: 5,
      feedback: "Frequent spelling errors like 'definitioned' or 'fow enemies'. Work on basic vocabulary and spelling corrections.",
      boundingBox: { ymin: 39.5, xmin: 16.5, ymax: 47, xmax: 85 }
    },
    argument: {
      score: 8,
      feedback: "Strong thesis concerning the role of symbolism. You've identified multiple key symbols like the mockingbird and Boo Radley effectively.",
      boundingBox: { ymin: 19.5, xmin: 20, ymax: 27.5, xmax: 85 }
    },
    evidence: {
      score: 6,
      feedback: "Points are illustrative but need to be explained further. Integrate specific quotes or references from the book to back up the assertions.",
      boundingBox: { ymin: 71, xmin: 16.5, ymax: 74.5, xmax: 87.5 }
    }
  }
};
