import React from "react";
import { BatchResult } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface BatchResultsTableProps {
  results: BatchResult[];
  onViewDetails: (index: number) => void;
  onReset: () => void;
}

function scoreColor(score: number): string {
  if (score >= 7) return "text-green-600";
  if (score >= 4) return "text-yellow-600";
  return "text-red-600";
}

export function BatchResultsTable({ results, onViewDetails, onReset }: BatchResultsTableProps) {
  const overallAvg = results.length > 0
    ? results.reduce((sum, r) => sum + r.avgScore, 0) / results.length
    : 0;

  const handleDownloadCSV = () => {
    const headers = ["Filename", "Structure", "Grammar", "Argument", "Evidence", "Overall Average"];
    
    const rows = results.map(r => {
      const rubric = r.gradingResponse.rubric;
      // Escaping filename quotes just in case
      const escapedFilename = r.filename.replace(/"/g, '""');
      return [
        `"${escapedFilename}"`,
        rubric.structure.score,
        rubric.grammar.score,
        rubric.argument.score,
        rubric.evidence.score,
        r.avgScore.toFixed(2)
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `grading_results_${Date.now()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Batch Results</h2>
          <p className="text-sm text-muted-foreground">
            {results.length} papers graded · Average: {overallAvg.toFixed(1)}/10
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handleDownloadCSV}>
            Download CSV
          </Button>
          <Button variant="outline" onClick={onReset}>
            Grade New Batch
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Filename</TableHead>
              <TableHead className="text-center">Structure</TableHead>
              <TableHead className="text-center">Grammar</TableHead>
              <TableHead className="text-center">Argument</TableHead>
              <TableHead className="text-center">Evidence</TableHead>
              <TableHead className="text-center">Overall</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((result, idx) => {
              const r = result.gradingResponse.rubric;
              return (
                <TableRow key={idx}>
                  <TableCell className="font-medium">{idx + 1}</TableCell>
                  <TableCell className="font-medium max-w-[200px] truncate" title={result.filename}>
                    {result.filename}
                  </TableCell>
                  <TableCell className={`text-center font-semibold ${scoreColor(r.structure.score)}`}>
                    {r.structure.score}
                  </TableCell>
                  <TableCell className={`text-center font-semibold ${scoreColor(r.grammar.score)}`}>
                    {r.grammar.score}
                  </TableCell>
                  <TableCell className={`text-center font-semibold ${scoreColor(r.argument.score)}`}>
                    {r.argument.score}
                  </TableCell>
                  <TableCell className={`text-center font-semibold ${scoreColor(r.evidence.score)}`}>
                    {r.evidence.score}
                  </TableCell>
                  <TableCell className={`text-center font-bold ${scoreColor(result.avgScore)}`}>
                    {result.avgScore.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => onViewDetails(idx)}>
                      View Details
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
