"use client";

import { useState, useRef, useCallback, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, CheckCircle, XCircle, File as FileIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatBytes } from "@/lib/utils";

type UploadDialogProps = {
  children: ReactNode;
  onFileUpload: (file: File) => void;
};

export function UploadDialog({ children, onFileUpload }: UploadDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setSelectedFile(null);
    setUploadProgress(0);
    setIsUploading(false);
    setIsSuccess(false);
    setIsOpen(false);
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setIsSuccess(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setIsSuccess(false);
      setUploadProgress(0);
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(true);
  }, []);
  
  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 10;
      });
    }, 150);

    setTimeout(() => {
      clearInterval(interval);
      setUploadProgress(100);
      setIsUploading(false);
      setIsSuccess(true);
      onFileUpload(selectedFile);
      toast({
        title: "Upload Successful",
        description: `"${selectedFile.name}" has been uploaded.`,
      });
      setTimeout(() => {
        resetState();
      }, 1000);
    }, 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isUploading && setIsOpen(open)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent 
        className="sm:max-w-[480px]" 
        onInteractOutside={(e) => { if(isUploading) e.preventDefault(); }}
        >
        <DialogHeader>
          <DialogTitle>Upload a File</DialogTitle>
          <DialogDescription>
            Select a file from your device to upload to your cloud storage.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          {!selectedFile ? (
            <div
              className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragOver ? 'border-primary bg-accent/20' : 'border-border hover:border-primary/50'}`}
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <UploadCloud className="h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-sm font-semibold text-foreground">
                Drag & drop a file here or click to select
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Max file size: 50MB
              </p>
              <Input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileChange}
                disabled={isUploading}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 rounded-md border bg-secondary/50">
                <FileIcon className="h-8 w-8 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(selectedFile.size)}</p>
                </div>
                 {!isUploading && !isSuccess && (
                  <Button variant="ghost" size="icon" onClick={() => setSelectedFile(null)}>
                    <XCircle className="h-5 w-5 text-muted-foreground hover:text-destructive" />
                  </Button>
                )}
              </div>
              
              {(isUploading || isSuccess) && (
                <div className="space-y-2">
                    <Progress value={uploadProgress} className="h-2" />
                    <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>{isSuccess ? 'Completed' : `Uploading... ${uploadProgress}%`}</span>
                        {isSuccess && <CheckCircle className="h-4 w-4 text-green-500"/>}
                    </div>
                </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isUploading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!selectedFile || isUploading || isSuccess}>
            {isUploading ? 'Uploading...' : isSuccess ? 'Done' : 'Upload'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
