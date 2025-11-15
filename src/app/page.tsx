
"use client";

import { useState, useRef, useEffect } from "react";
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, File as FileIconLucide, LogOut, MessageSquare, Wand2 } from "lucide-react";
import { FileList } from "@/components/file-list";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { storage } from "@/lib/firebase";
import { ref, uploadBytesResumable, getDownloadURL, listAll, deleteObject, getMetadata } from "firebase/storage";
import { useRouter } from "next/navigation";
import { downloadFileAction } from '@/app/actions';


export type AppFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadDate: Date;
  url: string;
  uploading?: boolean;
  progress?: number;
};

// Helper function to trigger download from base64 data
const downloadFromBase64 = (base64Data: string, contentType: string, fileName: string) => {
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: contentType });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
};


export default function Home() {
  const [files, setFiles] = useState<AppFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isDownloading, setIsDownloading] = useState<string | null>(null);
  
  useEffect(() => {
    if (user) {
      const fetchFiles = async () => {
        const storageRef = ref(storage, `users/${user.uid}/files`);
        try {
          const res = await listAll(storageRef);
          const filesData = await Promise.all(
            res.items.map(async (itemRef) => {
              const metadata = await getMetadata(itemRef);
              const url = await getDownloadURL(itemRef);
              return {
                id: itemRef.fullPath,
                name: metadata.name,
                size: metadata.size,
                type: metadata.contentType || "unknown",
                uploadDate: new Date(metadata.timeCreated),
                url: url,
              };
            })
          );
          setFiles(filesData.sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime()));
        } catch (error) {
          console.error("Error fetching files:", error);
          toast({
            title: "Error",
            description: "Could not fetch your files.",
            variant: "destructive"
          });
        }
      };
      fetchFiles();
    }
  }, [user, toast]);


  if (!user) {
    // This case is handled by the AuthProvider, but as a fallback.
    return null;
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles || !user) return;

    let fileCounter = 0;
    const newFiles: (AppFile & { file: File })[] = Array.from(selectedFiles).map((file) => {
        const uniqueId = `uploading-${file.name}-${Date.now()}-${fileCounter++}`;
        return {
          id: uniqueId,
          name: file.name,
          size: file.size,
          type: file.type || "unknown",
          uploadDate: new Date(),
          file: file,
          url: "",
          uploading: true,
          progress: 0,
        };
    });

    setFiles((prevFiles) => [...newFiles, ...prevFiles]);

    newFiles.forEach((newFile) => {
      const storageRef = ref(storage, `users/${user.uid}/files/${newFile.name}`);
      const uploadTask = uploadBytesResumable(storageRef, newFile.file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setFiles((prevFiles) =>
            prevFiles.map((f) =>
              f.id === newFile.id ? { ...f, progress: progress } : f
            )
          );
        },
        (error) => {
          console.error("Upload error", error);
          toast({
            title: "Upload Failed",
            description: `${newFile.name} could not be uploaded.`,
            variant: "destructive"
          });
          setFiles((prevFiles) => prevFiles.filter((f) => f.id !== newFile.id));
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            const metadata = await getMetadata(uploadTask.snapshot.ref);
            
            setFiles((prevFiles) =>
                prevFiles.map((f) =>
                    f.id === newFile.id
                        ? {
                            ...f,
                            id: uploadTask.snapshot.ref.fullPath, // Update ID to the permanent one
                            url: downloadURL,
                            size: metadata.size,
                            type: metadata.contentType || "unknown",
                            uploadDate: new Date(metadata.timeCreated),
                            uploading: false,
                            progress: 100,
                          }
                        : f
                ).sort((a,b) => b.uploadDate.getTime() - a.uploadDate.getTime())
            );

            toast({
              title: "File Uploaded",
              description: `${newFile.name} has been successfully uploaded.`,
            });
          } catch (error) {
              console.error("Upload completion error", error);
              toast({
                title: "Upload Failed",
                description: `There was an error finalizing the upload for ${newFile.name}.`,
                variant: "destructive"
              });
              setFiles((prevFiles) => prevFiles.filter((f) => f.id !== newFile.id));
          }
        }
      );
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDeleteFile = async (id: string) => {
    const fileToDelete = files.find(f => f.id === id);
    if (!fileToDelete) return;

    const storageRef = ref(storage, id);

    try {
      await deleteObject(storageRef);
      setFiles((prevFiles) => prevFiles.filter((file) => file.id !== id));
      toast({
        title: "File Deleted",
        description: `"${fileToDelete.name}" has been removed.`,
      });
    } catch (error) {
      console.error("Delete error", error);
      toast({
        title: "Delete Failed",
        description: "Could not delete the file.",
        variant: "destructive"
      });
    }
  };

  const handleDownloadFile = async (file: AppFile) => {
    if (isDownloading === file.id) return;
    setIsDownloading(file.id);
    toast({ title: "Preparing download...", description: file.name });
    try {
      const { data, contentType } = await downloadFileAction(file.url);
      downloadFromBase64(data, contentType, file.name);
    } catch (error: any) {
      console.error("Download failed:", error);
      toast({
        title: "Download Failed",
        description: error.message || "Could not download the file.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(null);
    }
  };


  const handleSignOut = async () => {
    await signOut();
  };
  
  const handleContactClick = () => {
    router.push('/contact');
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 sm:p-8">
      <div className="w-full max-w-4xl">
        <Card className="shadow-xl rounded-xl overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b">
            <div className="flex-grow">
              <CardTitle className="text-2xl font-headline">File Storage</CardTitle>
              <CardDescription>Upload, manage, and download your files. Signed in as {user.email}</CardDescription>
            </div>
            <div className="flex gap-2">
              <Link href="/nano-and-display" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
                  <Wand2 className="mr-2 h-4 w-4" />
                  Transform
              </Link>
              <Button type="button" variant="outline" onClick={handleContactClick}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Contact
              </Button>
              <Button onClick={handleUploadClick}>
                <UploadCloud className="mr-2 h-4 w-4" />
                Upload File
              </Button>
               <Button variant="outline" onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              multiple
            />
          </CardHeader>
          <CardContent className="p-0">
            {files.length > 0 ? (
              <FileList 
                files={files} 
                onDelete={handleDeleteFile} 
                onDownload={handleDownloadFile}
                isDownloadingId={isDownloading} 
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-4 rounded-lg py-12 text-center">
                <FileIconLucide className="h-16 w-16 text-muted-foreground/50" />
                <h3 className="text-xl font-semibold text-muted-foreground">No files uploaded yet</h3>
                <p className="text-sm text-muted-foreground/80">Click "Upload File" to get started.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
