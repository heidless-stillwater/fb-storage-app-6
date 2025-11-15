"use client";

import { File, FileText, FileImage, FileVideo, FileArchive, Music } from 'lucide-react';

export function FileIcon({ filename }: { filename: string }) {
  const extension = filename.split('.').pop()?.toLowerCase();

  const iconProps = { className: "h-5 w-5 flex-shrink-0 text-muted-foreground" };

  switch (extension) {
    case 'txt':
    case 'md':
    case 'doc':
    case 'docx':
    case 'pdf':
      return <FileText {...iconProps} />;
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'svg':
    case 'webp':
      return <FileImage {...iconProps} />;
    case 'mp4':
    case 'mov':
    case 'avi':
    case 'mkv':
      return <FileVideo {...iconProps} />;
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return <FileArchive {...iconProps} />;
    case 'mp3':
    case 'wav':
    case 'flac':
      return <Music {...iconProps} />;
    default:
      return <File {...iconProps} />;
  }
}
