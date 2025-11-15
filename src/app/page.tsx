"use client";

import { useState, useEffect } from "react";
import type { FileItem } from "@/types";
import { FileList } from "@/components/file-list";
import { Button } from "@/components/ui/button";
import { UploadCloud, File as FileIconLucide, FolderClosed } from "lucide-react";
import { UploadDialog } from "@/components/upload-dialog";

const initialFiles: FileItem[] = [
  { id: "1", name: "Project-Alpha-Specification.pdf", size: 1204288, uploadedAt: new Date("2023-10-26T10:00:00Z") },
  { id: "2", name: "marketing-campaign-assets.zip", size: 15728640, uploadedAt: new Date("2023-10-25T15:30:00Z") },
  { id: "3", name: "Website-Homepage-Design.png", size: 892416, uploadedAt: new Date("2023-10-25T11:45:00Z") },
  { id: "4", name: "Q4-Financial-Report.docx", size: 450560, uploadedAt: new Date("2023-10-24T09:00:00Z") },
  { id: "5", name: "Client-Meeting-Notes.txt", size: 5120, uploadedAt: new Date("2023-10-23T14:00:00Z") },
];

export default function Home() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setFiles(initialFiles);
    setIsClient(true);
  }, []);


  const handleFileUpload = (file: File) => {
    const newFile: FileItem = {
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      uploadedAt: new Date(),
    };
    setFiles((prevFiles) => [newFile, ...prevFiles]);
  };

  const handleFileDelete = (fileId: string) => {
    setFiles((prevFiles) => prevFiles.filter((file) => file.id !== fileId));
  };
  
  if (!isClient) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary p-2 rounded-lg">
                <FolderClosed className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">Cloud File Storage</h1>
            </div>
            <UploadDialog onFileUpload={handleFileUpload}>
              <Button>
                <UploadCloud className="mr-2 h-4 w-4" />
                Upload File
              </Button>
            </UploadDialog>
          </div>
        </div>
      </header>
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {files.length > 0 ? (
          <FileList files={files} onDelete={handleFileDelete} />
        ) : (
          <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="rounded-full bg-secondary p-6">
              <FileIconLucide className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="mt-6 text-2xl font-semibold">No files yet</h2>
            <p className="mt-2 text-muted-foreground">Start by uploading your first file.</p>
            <UploadDialog onFileUpload={handleFileUpload}>
              <Button className="mt-6">
                <UploadCloud className="mr-2 h-4 w-4" />
                Upload File
              </Button>
            </UploadDialog>
          </div>
        )}
      </main>
    </div>
  );
}
