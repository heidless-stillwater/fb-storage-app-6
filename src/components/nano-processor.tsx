
"use client";

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { storage, db } from '@/lib/firebase';
import { ref, listAll, getDownloadURL, getMetadata, uploadBytes, uploadString } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import type { AppFile } from '@/app/page';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileIcon } from '@/components/file-icon';
import { formatBytes } from '@/lib/utils';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Wand2, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { transformImage } from '@/app/actions';


const styleOptions = [
    'gothic style',
    'art deco style',
    'minimalistic style',
    'van gogh style',
    'rembrandt style',
    'cartoon style',
    'pop art style',
    'cosy & comfortable style'
];

export function NanoProcessor() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [files, setFiles] = useState<AppFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  const [selectedFile, setSelectedFile] = useState<AppFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transformedImageUrl, setTransformedImageUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New state for the upload form
  const [prompt, setPrompt] = useState<string>('van gogh style');
  const [selectedStyle, setSelectedStyle] = useState<string>('van gogh style');
  const [imageToUpload, setImageToUpload] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [testMode, setTestMode] = useState(true);
  const [imageToUploadPreview, setImageToUploadPreview] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const fetchFiles = async () => {
        setIsLoadingFiles(true);
        const storageRef = ref(storage, `users/${user.uid}/files`);
        try {
          const res = await listAll(storageRef);
          const filesData = await Promise.all(
            res.items
              .filter(itemRef => !itemRef.name.endsWith('.DS_Store'))
              .map(async (itemRef) => {
                const metadata = await getMetadata(itemRef);
                if (!metadata.contentType?.startsWith('image/')) {
                  return null;
                }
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
          setFiles(filesData.filter((file): file is AppFile => file !== null).sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime()));
        } catch (error) {
          console.error("Error fetching files:", error);
          toast({
            title: "Error",
            description: "Could not fetch your image files.",
            variant: "destructive"
          });
        } finally {
          setIsLoadingFiles(false);
        }
      };
      fetchFiles();
    }
  }, [user, toast]);
  
  useEffect(() => {
    setPrompt(selectedStyle);
  }, [selectedStyle]);

  const handleFileSelect = (file: File | null) => {
    setImageToUpload(file);
    setSelectedFile(null); // Deselect any file from storage
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToUploadPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImageToUploadPreview(null);
    }
  };

  const handleFileFromStorageSelect = (file: AppFile) => {
    setSelectedFile(file);
    setImageToUpload(null);
    setImageToUploadPreview(null);
  };

  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
  };

  const handleUpload = async () => {
    if (!imageToUpload || !user) {
        toast({ title: "Upload Error", description: "No file selected or user not authenticated.", variant: "destructive" });
        return;
    }
    setIsUploading(true);
    setTransformedImageUrl(null);
    toast({ title: "Uploading Image...", description: "Please wait while your image is uploaded." });

    const originalFileName = imageToUpload.name;
    const timestamp = Date.now();
    const originalFilePath = `user-uploads/${user.uid}/${timestamp}-original-${originalFileName}`;
    const originalStorageRef = ref(storage, originalFilePath);

    try {
        const uploadResult = await uploadBytes(originalStorageRef, imageToUpload);
        const originalImageUrl = await getDownloadURL(uploadResult.ref);

        toast({ title: "Upload Successful!", description: "Now starting transformation..." });
        
        let transformedImageResult: string;
        
        if (testMode) {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 512;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = '#ADD8E6'; // lightblue
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#000000';
                ctx.font = '20px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(prompt, canvas.width / 2, canvas.height / 2);
            }
            transformedImageResult = canvas.toDataURL('image/png');
        } else {
             const originalImageDataUri = await fileToDataUri(imageToUpload);
             const nanoPrompt = `Assume image is of a room in a domestic house. Decorate & Furnish this room in a style specified by the prompt: ${prompt}.`;
             transformedImageResult = await transformImage({
                imageDataUri: originalImageDataUri,
                prompt: nanoPrompt,
            });
        }
        
        const transformedFilePath = `user-uploads/${user.uid}/${timestamp}-transformed-${originalFileName}.png`;
        const transformedStorageRef = ref(storage, transformedFilePath);
        await uploadString(transformedStorageRef, transformedImageResult, 'data_url');
        const newTransformedImageUrl = await getDownloadURL(transformedStorageRef);
        
        setTransformedImageUrl(newTransformedImageUrl);

        await addDoc(collection(db, "nanoRecords"), {
            userId: user.uid,
            originalImageUrl: originalImageUrl,
            transformedImageUrl: newTransformedImageUrl,
            originalFileName: originalFileName,
            timestamp: serverTimestamp(),
        });
        
        toast({ title: "Transformation Complete!", description: "Your image has been processed and saved." });

    } catch (error: any) {
        console.error("Processing failed:", error);
        toast({ title: "Processing Failed", description: error.message || "There was an error transforming your image.", variant: "destructive" });
    } finally {
        setIsUploading(false);
    }
  };


  const handleTransform = async () => {
    if (!selectedFile) {
        toast({ title: "No image selected", description: "Please select an image to transform.", variant: "destructive" });
        return;
    }
    setIsProcessing(true);
    toast({ title: "Starting Transformation", description: "This will take a moment..." });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setTransformedImageUrl(selectedFile.url); 
    setIsProcessing(false);
     toast({ title: "Transformation Complete!", description: "Your image has been processed." });
  };
  
  const currentPreviewUrl = selectedFile?.url || imageToUploadPreview;


  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Upload and Transform New Image</CardTitle>
          <CardDescription>Upload an image from your device to transform it.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <Label htmlFor="image-upload">Image File</Label>
                    <Input 
                      id="image-upload" 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef}
                      onChange={(e) => handleFileSelect(e.target.files?.[0] || null)} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="style-select">Style Preset</Label>
                     <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                        <SelectTrigger id="style-select">
                            <SelectValue placeholder="Select a style" />
                        </SelectTrigger>
                        <SelectContent>
                            {styleOptions.map(style => (
                                <SelectItem key={style} value={style}>{style.charAt(0).toUpperCase() + style.slice(1)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                 </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="prompt-input">Prompt</Label>
                <Input id="prompt-input" type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Describe the transformation..." />
            </div>
             <div className="flex items-center space-x-2">
                <Checkbox id="test-mode" checked={testMode} onCheckedChange={(checked) => setTestMode(checked as boolean)} />
                <Label htmlFor="test-mode">Test mode</Label>
            </div>
            <Button onClick={handleUpload} disabled={!imageToUpload || isUploading}>
                {isUploading ? 'Processing...' : <><Upload className="mr-2 h-4 w-4" /> Upload & Transform</>}
            </Button>
        </CardContent>
      </Card>
      
      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <h3 className="text-lg font-semibold mb-4 border-b pb-2">Or Select From Storage</h3>
          <ScrollArea className="h-96 w-full rounded-md border">
              <div className="p-4">
                  {isLoadingFiles ? (
                      <div className="space-y-4">
                          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                      </div>
                  ) : files.length > 0 ? (
                      files.map((file) => (
                          <div
                              key={file.id}
                              className={`flex items-center gap-4 p-2 rounded-lg cursor-pointer transition-colors ${selectedFile?.id === file.id ? 'bg-muted' : 'hover:bg-muted/50'}`}
                              onClick={() => handleFileFromStorageSelect(file)}
                          >
                              <FileIcon fileType={file.type} className="h-6 w-6 text-muted-foreground" />
                              <div className="flex-1 truncate">
                                  <p className="text-sm font-medium truncate">{file.name}</p>
                                  <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                              </div>
                          </div>
                      ))
                  ) : (
                      <p className="text-sm text-center text-muted-foreground py-10">No images found in your storage.</p>
                  )}
              </div>
          </ScrollArea>
        </div>

        <div className="md:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <h4 className="text-md font-semibold">Selected/Original Image</h4>
                  <div className="aspect-video w-full bg-muted rounded-lg flex items-center justify-center">
                      {currentPreviewUrl ? (
                          <Image src={currentPreviewUrl} alt="Original image preview" width={400} height={225} className="rounded-lg object-contain h-full w-full" />
                      ) : (
                          <p className="text-sm text-muted-foreground">Select or upload an image</p>
                      )}
                  </div>
              </div>
              <div className="space-y-2">
                  <h4 className="text-md font-semibold">Transformed Image</h4>
                  <div className="aspect-video w-full bg-muted rounded-lg flex items-center justify-center">
                       {isUploading ? (
                          <Skeleton className="h-full w-full" />
                       ) : transformedImageUrl ? (
                          <Image src={transformedImageUrl} alt="Transformed image" width={400} height={225} className="rounded-lg object-contain h-full w-full" />
                      ) : (
                          <p className="text-sm text-muted-foreground">Awaiting transformation</p>
                      )}
                  </div>
              </div>
          </div>
          <Button onClick={handleTransform} disabled={!selectedFile || isProcessing} className="w-full">
              <Wand2 className="mr-2 h-4 w-4" />
              {isProcessing ? 'Processing...' : 'Transform Selected Image'}
          </Button>
        </div>
      </div>
    </div>
  );
}

    