"use client";

import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface PdfUploaderProps {
  onUploadReady: (base64Data: string, previewDataUrl: string, mimeType: string) => void;
}

export default function PdfUploader({ onUploadReady }: PdfUploaderProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const mimeType = file.type;
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      // Manual base64 encoding (works in browser without Node Buffer)
      let binary = "";
      for (let i = 0; i < uint8.length; i++) {
        binary += String.fromCharCode(uint8[i]);
      }
      const base64Data = btoa(binary);

      let previewDataUrl = "";

      if (mimeType === "application/pdf") {
        // Dynamically import pdfjs-dist at runtime to avoid webpack bundling crash
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdfDocument = await loadingTask.promise;
        const page = await pdfDocument.getPage(1);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Failed to get 2d context");
        await page.render({ canvasContext: context, viewport } as any).promise;
        previewDataUrl = canvas.toDataURL("image/png");
      } else if (mimeType.startsWith("image/")) {
        previewDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        });
      } else {
        throw new Error("Unsupported file type");
      }

      onUploadReady(base64Data, previewDataUrl, mimeType);
    } catch (err) {
      console.error(err);
      setError("Failed to process the file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      processFile(acceptedFiles[0]);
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
    multiple: false,
  });

  return (
    <Card className="w-full h-full flex flex-col items-center justify-center bg-muted/10 border-dashed border-2">
      <CardContent className="w-full h-full p-0 flex items-center justify-center">
        <div
          {...getRootProps()}
          className={`w-full h-full flex flex-col items-center justify-center cursor-pointer p-8 text-center transition-colors ${
            isDragActive ? "bg-muted/30" : ""
          } ${loading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <input {...getInputProps()} />
          {loading ? (
            <div className="text-muted-foreground animate-pulse text-lg flex flex-col items-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
              Processing file...
            </div>
          ) : (
            <>
              <div className="mb-4 text-4xl text-muted-foreground">📄</div>
              <p className="text-lg font-medium">
                {isDragActive
                  ? "Drop the file here..."
                  : "Drag & drop a student essay (PDF, JPG, PNG)"}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Files up to 10MB
              </p>
              <Button variant="outline" className="mt-6 pointer-events-none">
                Browse Files
              </Button>
            </>
          )}
          {error && (
            <p className="text-destructive text-sm mt-4">{error}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
