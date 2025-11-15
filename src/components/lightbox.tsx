
"use client";

import Image from 'next/image';
import { X } from 'lucide-react';
import { useEffect } from 'react';

interface LightboxProps {
  imageUrl: string;
  onClose: () => void;
}

export function Lightbox({ imageUrl, onClose }: LightboxProps) {
  
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative max-w-4xl max-h-[90vh] w-full h-full"
        onClick={(e) => e.stopPropagation()} 
      >
        <Image 
          src={imageUrl} 
          alt="Enlarged view" 
          layout="fill"
          objectFit="contain"
          className="rounded-lg"
        />
      </div>
       <button 
        onClick={onClose} 
        className="absolute top-4 right-4 text-white rounded-full bg-black/50 p-2 hover:bg-black/80 transition-colors"
        aria-label="Close lightbox"
      >
        <X className="h-6 w-6" />
      </button>
    </div>
  );
}
