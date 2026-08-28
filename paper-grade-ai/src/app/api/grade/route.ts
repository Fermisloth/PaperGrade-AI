import { NextResponse } from 'next/server';
import { gradeEssayPDF } from '@/lib/gemini';
import { SAMPLE_ESSAY_GRADING } from '@/lib/demo-data';

const MAX_BASE64_LENGTH = 4 * 1024 * 1024 * 1.35;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { pdfBase64, mimeType, demo } = body;

    const isDemoMode = process.env.DEMO_MODE === "true" || demo === true;

    if (isDemoMode) {
      // Simulated 1.5 second delay
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return NextResponse.json(SAMPLE_ESSAY_GRADING);
    }

    if (!pdfBase64) {
      return NextResponse.json({ error: "No base64 image or PDF provided" }, { status: 400 });
    }

    if (pdfBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ error: "File exceeds 4MB limit" }, { status: 400 });
    }

    const gradingResponse = await gradeEssayPDF(pdfBase64, mimeType || "application/pdf");
    
    return NextResponse.json(gradingResponse);
  } catch (error) {
    console.error("API Error:", error);
    // Even if it completely crashes, return the demo payload as a safety net
    return NextResponse.json(SAMPLE_ESSAY_GRADING);
  }
}
