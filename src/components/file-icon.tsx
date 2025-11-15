"use client"

import {
  File,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FileSpreadsheet,
  FileCode,
} from "lucide-react";

interface FileIconProps {
  fileType: string;
  className?: string;
}

export function FileIcon({ fileType, className = "h-10 w-10 text-primary" }: FileIconProps) {
  if (fileType.startsWith("image/")) {
    return <FileImage className={className} />;
  }
  if (fileType.startsWith("video/")) {
    return <FileVideo className={className} />;
  }
  if (fileType.startsWith("audio/")) {
    return <FileAudio className={className} />;
  }
  if (fileType.includes("zip") || fileType.includes("archive") || fileType.includes("rar")) {
    return <FileArchive className={className} />;
  }
  if (fileType.includes("spreadsheet") || fileType.includes("excel") || fileType.includes("csv")) {
    return <FileSpreadsheet className={className} />;
  }
  if (fileType.includes("javascript") || fileType.includes("typescript") || fileType.includes("html") || fileType.includes("css") || fileType.includes("json")) {
    return <FileCode className={className} />;
  }
  if (fileType.startsWith("text/") || fileType.includes("pdf") || fileType.includes("document")) {
    return <FileText className={className} />;
  }

  return <File className={className} />;
}
