
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Download, Loader2 } from 'lucide-react';
import { Lightbox } from '@/components/lightbox';
import { useToast } from '@/hooks/use-toast';
import { downloadFileAction } from '@/app/actions';

interface NanoRecord {
  id: string;
  originalImageUrl: string;
  transformedImageUrl: string;
  originalFileName: string;
  timestamp: {
    toDate: () => Date;
  };
}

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


export function NanoGallery() {
  const { user } = useAuth();
  const [records, setRecords] = useState<NanoRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const q = query(
      collection(db, "nanoRecords"),
      where("userId", "==", user.uid),
      orderBy("timestamp", "desc")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const recordsData: NanoRecord[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        recordsData.push({ id: doc.id, ...data } as NanoRecord);
      });
      setRecords(recordsData);
      setIsLoading(false);
    }, (err) => {
      console.error("Error fetching nano records:", err);
      setError("Failed to fetch gallery images. Please try again later.");
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDownload = async (e: React.MouseEvent, record: NanoRecord) => {
    e.stopPropagation(); // Prevent opening the lightbox
    if (isDownloading === record.id) return;

    setIsDownloading(record.id);
    toast({ title: "Preparing download...", description: `transformed-${record.originalFileName}.png` });

    try {
      const { data, contentType } = await downloadFileAction(record.transformedImageUrl);
      downloadFromBase64(data, contentType, `transformed-${record.originalFileName}.png`);
    } catch (error: any) {
        console.error("Download failed:", error);
        toast({
            title: "Download Failed",
            description: error.message || "Could not download the image.",
            variant: "destructive",
        });
    } finally {
        setIsDownloading(null);
    }
  };

  if (isLoading) {
    return (
      <section>
        <h2 className="text-2xl font-bold mb-4">Nano Gallery</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-2">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
        <Card className="border-destructive">
            <CardHeader className="flex flex-row items-center gap-2">
                <AlertCircle className="text-destructive h-5 w-5" />
                <CardTitle>Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>{error}</p>
            </CardContent>
        </Card>
    )
  }

  return (
    <section>
      <h2 className="text-2xl font-bold mb-4">Nano Gallery</h2>
      {records.length === 0 ? (
        <p className="text-muted-foreground">You haven&apos;t transformed any images yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {records.map((record) => (
            <Card key={record.id} className="overflow-hidden group">
              <CardContent className="p-0 relative" onClick={() => setSelectedImage(record.transformedImageUrl)}>
                <div className="aspect-square w-full relative cursor-pointer">
                    <Image
                        src={record.transformedImageUrl}
                        alt={`Transformed: ${record.originalFileName}`}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                     <Button 
                        size="icon" 
                        variant="secondary" 
                        className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => handleDownload(e, record)}
                        disabled={isDownloading === record.id}
                      >
                        {isDownloading === record.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      </Button>
                </div>
              </CardContent>
              <CardFooter className="p-3 bg-card/80 backdrop-blur-sm">
                 <p className="text-sm truncate font-medium" title={record.originalFileName}>{record.originalFileName}</p>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
      {selectedImage && <Lightbox imageUrl={selectedImage} onClose={() => setSelectedImage(null)} />}
    </section>
  );
}
