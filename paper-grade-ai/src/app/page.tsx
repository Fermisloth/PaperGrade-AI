"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { AnnotatedCanvas, BoxData } from "@/components/annotated-canvas";
import { FeedbackPanel } from "@/components/feedback-panel";
import { BatchResultsTable } from "@/components/batch-results-table";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { GradingResponse, BatchResult } from "@/types";
import { Button } from "@/components/ui/button";

const PdfUploader = dynamic(() => import("@/components/pdf-uploader"), { ssr: false });
const BatchUploader = dynamic(() => import("@/components/batch-uploader"), { ssr: false });

type AppMode = "idle" | "single-result" | "batch-processing" | "batch-results" | "batch-detail";

export default function Home() {
  const [batchMode, setBatchMode] = useState(false);
  const [mode, setMode] = useState<AppMode>("idle");
  const [isDev, setIsDev] = useState(false);
  const [demoActive, setDemoActive] = useState(false);

  // Single mode state
  const [previewUrl, setPreviewUrl] = useState("");
  const [gradingResponse, setGradingResponse] = useState<GradingResponse | null>(null);
  const [gradeTimeMs, setGradeTimeMs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Batch mode state
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [selectedBatchIndex, setSelectedBatchIndex] = useState<number | null>(null);

  // Dev check and query param parser
  useEffect(() => {
    setIsDev(process.env.NODE_ENV === "development");
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "true") {
      setDemoActive(true);
    }
  }, []);

  // Update query params when demoActive changes
  const handleToggleDemo = () => {
    const nextState = !demoActive;
    setDemoActive(nextState);
    const params = new URLSearchParams(window.location.search);
    if (nextState) {
      params.set("demo", "true");
    } else {
      params.delete("demo");
    }
    const newRelativePathQuery = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.pushState(null, "", newRelativePathQuery);
    reset();
  };

  // Single upload handler
  const handleUpload = async (b64: string, preview: string, mime: string) => {
    const finalPreview = demoActive ? "/sample-essay.jpg" : preview;
    setPreviewUrl(finalPreview);
    setLoading(true);
    const startTime = Date.now();
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pdfBase64: b64, 
          mimeType: mime,
          demo: demoActive 
        }),
      });
      if (!res.ok) throw new Error("Grade request failed");
      const data: GradingResponse = await res.json();
      setGradingResponse(data);
      setGradeTimeMs(Date.now() - startTime);
      setMode("single-result");
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Batch complete handler
  const handleBatchComplete = (results: BatchResult[]) => {
    const processedResults = results.map(r => {
      if (demoActive) {
        return {
          ...r,
          previewDataUrl: "/sample-essay.jpg"
        };
      }
      return r;
    });
    setBatchResults(processedResults);
    setMode("batch-results");
  };

  const handleViewDetails = (index: number) => {
    setSelectedBatchIndex(index);
    setMode("batch-detail");
  };

  const handleBackToTable = () => {
    setSelectedBatchIndex(null);
    setHoveredIndex(null);
    setMode("batch-results");
  };

  const reset = () => {
    setPreviewUrl("");
    setGradingResponse(null);
    setGradeTimeMs(0);
    setLoading(false);
    setHoveredIndex(null);
    setBatchResults([]);
    setSelectedBatchIndex(null);
    setMode("idle");
  };

  const toggleBatchMode = () => {
    reset();
    setBatchMode((prev) => !prev);
  };

  let currentGrading: GradingResponse | null = null;
  let currentPreview = "";
  let rubricBoxes: (BoxData | null)[] = [];
  let avgScore = 0;

  if (mode === "single-result" && gradingResponse) {
    currentGrading = gradingResponse;
    currentPreview = previewUrl;
  } else if (mode === "batch-detail" && selectedBatchIndex !== null && batchResults[selectedBatchIndex]) {
    const entry = batchResults[selectedBatchIndex];
    currentGrading = entry.gradingResponse;
    currentPreview = entry.previewDataUrl;
  }

  if (currentGrading) {
    const { structure, grammar, argument, evidence } = currentGrading.rubric;
    const cats = [structure, grammar, argument, evidence];
    rubricBoxes = cats.map((cat) =>
      cat.boundingBox ? { boundingBox: cat.boundingBox, confidence: "high" as const } : null
    );
    const totalScore = cats.reduce((sum, cat) => sum + cat.score, 0);
    avgScore = totalScore / cats.length;
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-900 text-foreground font-sans">
      {/* Visual Header */}
      <header className="w-full bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-8 py-5 shadow-sm z-20 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-2xl">📝</span>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50">PaperGrade AI</h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl leading-relaxed">
            AI-powered grading for teachers who don&apos;t have time to grade 100 papers by hand
          </p>
        </div>

        {/* Global Action Banner */}
        {mode === "single-result" && currentGrading && (
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 border dark:border-slate-700 px-4 py-2 rounded-lg space-x-6">
            <h2 className="text-sm font-semibold">Overall: <span className="text-primary text-base font-bold">{avgScore.toFixed(1)}/10</span></h2>
            <span className="opacity-40 text-xs">|</span>
            <p className="text-xs text-muted-foreground">Graded in {(gradeTimeMs / 1000).toFixed(2)}s</p>
          </div>
        )}

        {mode === "batch-detail" && selectedBatchIndex !== null && batchResults[selectedBatchIndex] && (
          <div className="flex items-center space-x-3">
            <Button variant="outline" size="sm" onClick={handleBackToTable}>
              ← Back to Batch Results
            </Button>
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 border dark:border-slate-700 px-4 py-2 rounded-lg space-x-6">
              <h2 className="text-sm font-semibold truncate max-w-[150px]">{batchResults[selectedBatchIndex].filename}</h2>
              <span className="opacity-40 text-xs">|</span>
              <h2 className="text-sm font-semibold">Score: <span className="text-primary text-base font-bold">{batchResults[selectedBatchIndex].avgScore.toFixed(1)}/10</span></h2>
            </div>
          </div>
        )}
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Column (Canvas / Uploader) */}
        <main className="w-2/3 p-8 overflow-auto flex flex-col">
          {loading ? (
            <LoadingSkeleton />
          ) : (
            <>
              {mode === "idle" && !batchMode && (
                <PdfUploader onUploadReady={handleUpload} />
              )}
              {mode === "idle" && batchMode && (
                <BatchUploader onBatchComplete={handleBatchComplete} />
              )}
              {mode === "single-result" && currentGrading && (
                <AnnotatedCanvas
                  previewImage={currentPreview}
                  boxes={rubricBoxes}
                  highlightedIndex={hoveredIndex}
                  onReset={reset}
                />
              )}
              {mode === "batch-results" && (
                <BatchResultsTable
                  results={batchResults}
                  onViewDetails={handleViewDetails}
                  onReset={reset}
                />
              )}
              {mode === "batch-detail" && currentGrading && (
                <AnnotatedCanvas
                  previewImage={currentPreview}
                  boxes={rubricBoxes}
                  highlightedIndex={hoveredIndex}
                  onReset={handleBackToTable}
                />
              )}
            </>
          )}
        </main>

        {/* Right Column (Controls / Feedback Details) */}
        <aside className="w-1/3 p-8 border-l border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950/40 backdrop-blur-sm overflow-auto">
          {(mode === "single-result" || mode === "batch-detail") && currentGrading ? (
            <FeedbackPanel rubric={currentGrading.rubric} onHover={setHoveredIndex} />
          ) : (
            <div className="space-y-6">
              <h2 className="text-xl font-bold tracking-tight">AI Grading Controls</h2>

              {/* Mode Toggle card */}
              <div className="p-5 border rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{batchMode ? "Batch Mode" : "Single Mode"}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {batchMode ? "Process multiple papers in a single run" : "Focus on a single essay"}
                    </p>
                  </div>
                  <button
                    onClick={toggleBatchMode}
                    className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none ${
                      batchMode ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        batchMode ? "translate-x-6" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Dev Only Demo Toggle Switch */}
              {isDev && (
                <div className="p-5 border rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/30 text-card-foreground shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400">⚡ Demo Mode (Dev Only)</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Use local mockup image & mock response
                      </p>
                    </div>
                    <button
                      onClick={handleToggleDemo}
                      className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none ${
                        demoActive ? "bg-amber-600" : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                          demoActive ? "translate-x-6" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* Empty state context card */}
              <div className="p-5 border rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-semibold flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
                  <span>ℹ️</span> <span>How it works</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {batchMode
                    ? "Drag and drop multiple images or PDFs. The papers will be run through sequential evaluation pipelines to respect Gemini API free-tier quotas. You can then review overall metrics in a sheet and dive deep into highlights."
                    : "Drag and drop or select a student paper. The AI will extract handwriting segments, align them to a predefined scoring rubric, and render visual feedback layers directly onto the sheet."}
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
