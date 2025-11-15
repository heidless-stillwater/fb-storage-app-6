
"use client";

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { NanoProcessor } from '@/components/nano-processor';
import { NanoGallery } from '@/components/nano-gallery';
import { Separator } from '@/components/ui/separator';

export default function NanoAndDisplayPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in');
    }
  }, [user, loading, router]);
  
  if (loading || !user) {
    return (
        <div className="flex min-h-screen w-full items-center justify-center">
            <p>Loading...</p>
        </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-background p-4 space-y-8">
      <div className="w-full max-w-4xl">
        <div className="absolute top-4 left-4">
          <Button asChild variant="outline">
            <Link href="/" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-3xl">Image Transformation</CardTitle>
            <CardDescription>
              Upload an image from your device to transform it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <NanoProcessor />
          </CardContent>
        </Card>
      </div>

      <div className="w-full max-w-4xl">
        <Separator className="my-8" />
        <NanoGallery />
      </div>

    </main>
  );
}
