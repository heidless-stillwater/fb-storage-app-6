
"use client";

import { Progress } from "@/components/ui/progress";

interface UploadProgressProps {
  value: number;
}

export function UploadProgress({ value }: UploadProgressProps) {
  return (
    <div className="w-full space-y-1">
        <Progress value={value} className="h-2" />
        <p className="text-xs text-muted-foreground text-right">{Math.round(value)}%</p>
    </div>
  );
}
