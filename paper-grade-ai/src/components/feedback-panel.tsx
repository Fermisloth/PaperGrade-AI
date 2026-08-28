import React from "react";
import { Rubric } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface FeedbackPanelProps {
  rubric: Rubric;
  onHover: (index: number | null) => void;
}

export function FeedbackPanel({ rubric, onHover }: FeedbackPanelProps) {
  const categories = [
    { name: "Structure", data: rubric.structure },
    { name: "Grammar", data: rubric.grammar },
    { name: "Argument", data: rubric.argument },
    { name: "Evidence", data: rubric.evidence },
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold mb-4">Rubric Feedback</h3>
      {categories.map((cat, idx) => (
        <Card 
          key={cat.name}
          onMouseEnter={() => onHover(idx)}
          onMouseLeave={() => onHover(null)}
          className="transition-all hover:shadow-md cursor-default border-l-4 border-l-primary"
        >
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">{cat.name}</CardTitle>
              <span className="font-bold text-lg">{cat.data.score}/10</span>
            </div>
            <Progress value={cat.data.score * 10} className="h-2 mt-2" />
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{cat.data.feedback}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
