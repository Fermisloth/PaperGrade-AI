import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton() {
  return (
    <div className="w-full h-full flex flex-col space-y-6 p-6 bg-card border rounded-xl shadow-sm animate-pulse">
      <div className="space-y-2">
        <Skeleton className="h-6 w-1/4 bg-muted/60" />
        <Skeleton className="h-4 w-1/2 bg-muted/60" />
      </div>
      <div className="flex-1 w-full bg-muted/30 rounded-lg min-h-[300px] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-muted-foreground">AI is reading handwriting & rubric constraints...</p>
        </div>
      </div>
    </div>
  );
}
