"use client";

import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { GradingResponse, BatchResult } from "@/types";

interface BatchUploaderProps {
  onBatchComplete: (results: BatchResult[]) => void;
}

export default function BatchUploader({ onBatchComplete }: BatchUploaderProps) {
  const [processing, setProcessing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fileToBase64 = (file: File): Promise<string> => {
    return file.arrayBuffer().then((buf) => {
      const uint8 = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < uint8.length; i++) {
        binary += String.fromCharCode(uint8[i]);
      }
      return btoa(binary);
    });
  };

  const fileToPreview = async (file: File): Promise<string> => {
    const mimeType = file.type;
    if (mimeType === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer();
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
      const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d")!;
      await page.render({ canvasContext: ctx, viewport } as any).promise;
      return canvas.toDataURL("image/png");
    } else {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });
    }
  };

  const processFiles = async (files: File[]) => {
    setProcessing(true);
    setError(null);
    setTotalFiles(files.length);
    const results: BatchResult[] = [];

    for (let i = 0; i < files.length; i++) {
      setCurrentIndex(i + 1);
      const file = files[i];
      try {
        const base64Data = await fileToBase64(file);
        const previewDataUrl = await fileToPreview(file);
        const mimeType = file.type;

        const res = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfBase64: base64Data, mimeType }),
        });

        if (!res.ok) throw new Error(`Failed to grade ${file.name}`);
        const gradingResponse: GradingResponse = await res.json();

        const { structure, grammar, argument, evidence } = gradingResponse.rubric;
        const avgScore = (structure.score + grammar.score + argument.score + evidence.score) / 4;

        results.push({
          filename: file.name,
          mimeType,
          base64Data,
          previewDataUrl,
          gradingResponse,
          avgScore,
        });
      } catch (err) {
        console.error(`Error grading ${file.name}:`, err);
        // Continue with remaining files
      }
    }

    setProcessing(false);
    onBatchComplete(results);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      processFiles(acceptedFiles);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: true,
  });

  const progressPercent = totalFiles > 0 ? (currentIndex / totalFiles) * 100 : 0;

  return (
    <Card className="w-full h-full flex flex-col items-center justify-center bg-muted/10 border-dashed border-2">
      <CardContent className="w-full h-full p-0 flex items-center justify-center">
        {processing ? (
          <div className="flex flex-col items-center justify-center p-8 w-full max-w-md">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-6" />
            <p className="text-lg font-medium mb-2">
              Grading paper {currentIndex} of {totalFiles}
            </p>
            <Progress value={progressPercent} className="h-3 w-full mb-2" />
            <p className="text-sm text-muted-foreground">
              {Math.round(progressPercent)}% complete
            </p>
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`w-full h-full flex flex-col items-center justify-center cursor-pointer p-8 text-center transition-colors ${
              isDragActive ? "bg-muted/30" : ""
            }`}
          >
            <input {...getInputProps()} />
            <div className="mb-4 text-4xl text-muted-foreground">📚</div>
            <p className="text-lg font-medium">
              {isDragActive
                ? "Drop files here..."
                : "Drag & drop multiple essays (PDF, JPG, PNG)"}
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              Select multiple files for batch grading
            </p>
            <Button variant="outline" className="mt-6 pointer-events-none">
              Browse Files
            </Button>
          </div>
        )}
        {error && (
          <p className="text-destructive text-sm mt-4">{error}</p>
        )}
      </CardContent>
    </Card>
  );
}
