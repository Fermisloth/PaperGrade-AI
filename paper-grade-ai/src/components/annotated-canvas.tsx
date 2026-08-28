"use client";

import React, { useEffect, useRef, useState } from "react";
import { BoundingBox } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface BoxData {
  boundingBox: BoundingBox;
  confidence: "high" | "low";
}

interface AnnotatedCanvasProps {
  previewImage: string;
  boxes: (BoxData | null)[];
  highlightedIndex?: number | null;
  onReset: () => void;
}

export function AnnotatedCanvas({ previewImage, boxes, highlightedIndex, onReset }: AnnotatedCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  // Load image
  useEffect(() => {
    if (!previewImage) return;
    const img = new Image();
    img.src = previewImage;
    img.onload = () => {
      setImageObj(img);
    };
  }, [previewImage]);

  // Draw function
  const draw = () => {
    if (!canvasRef.current || !containerRef.current || !imageObj) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const containerWidth = containerRef.current.clientWidth;
    // Calculate aspect ratio
    const imgRatio = imageObj.width / imageObj.height;
    const canvasWidth = containerWidth;
    const canvasHeight = containerWidth / imgRatio;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Draw image
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(imageObj, 0, 0, canvasWidth, canvasHeight);

    // Draw boxes
    if (boxes && boxes.length > 0) {
      boxes.forEach((box, idx) => {
        if (!box) return;
        
        const { ymin, xmin, ymax, xmax } = box.boundingBox;
        
        // Convert 0-100 to pixels
        const x = (xmin / 100) * canvasWidth;
        const y = (ymin / 100) * canvasHeight;
        const w = ((xmax - xmin) / 100) * canvasWidth;
        const h = ((ymax - ymin) / 100) * canvasHeight;

        const isHighlighted = idx === highlightedIndex;

        ctx.beginPath();
        ctx.rect(x, y, w, h);
        
        // Stroke style based on confidence
        ctx.strokeStyle = box.confidence === "low" ? "rgba(255, 204, 0, 0.9)" : "rgba(0, 204, 102, 0.9)";
        ctx.lineWidth = isHighlighted ? 4 : 2;

        // Fill style
        ctx.fillStyle = box.confidence === "low" ? "rgba(255, 204, 0, 0.15)" : "rgba(0, 204, 102, 0.15)";
        ctx.fill();

        if (isHighlighted) {
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = 12;
        }

        ctx.stroke();
        
        // Reset shadow for next draw
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
      });
    }
  };

  // ResizeObserver for responsiveness
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(() => {
      window.requestAnimationFrame(() => {
        draw();
      });
    });
    resizeObserver.observe(containerRef.current);
    
    return () => resizeObserver.disconnect();
  }, [imageObj, boxes, highlightedIndex]);

  // Initial draw when image loads or dependencies change
  useEffect(() => {
    draw();
  }, [imageObj, boxes, highlightedIndex]);

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Document Preview</CardTitle>
        <Button variant="outline" onClick={onReset} size="sm">Grade Another Paper</Button>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-4 flex justify-center">
        <div ref={containerRef} className="w-full max-w-4xl relative rounded-md overflow-hidden bg-muted/10 flex items-center justify-center">
          {!imageObj && <p className="text-muted-foreground py-20 animate-pulse">Loading image...</p>}
          <canvas ref={canvasRef} className={`block w-full h-auto ${imageObj ? "opacity-100" : "opacity-0"}`} />
        </div>
      </CardContent>
    </Card>
  );
}
