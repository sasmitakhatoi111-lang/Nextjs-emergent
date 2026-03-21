"use client";

import { useState, useRef } from 'react';
import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadImage, validateImageFile, UploadProgress } from '@/lib/cloudinary';
import toast from 'react-hot-toast';

interface ImageUploadButtonProps {
  onImageUploaded: (url: string) => void;
  folder?: string;
  className?: string;
}

export function ImageUploadButton({ 
  onImageUploaded, 
  folder = 'uploads',
  className 
}: ImageUploadButtonProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input
    e.target.value = '';

    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error || 'Invalid file');
      return;
    }

    setIsUploading(true);
    setProgress(0);

    try {
      const result = await uploadImage(file, folder, (p: UploadProgress) => {
        setProgress(p.percentage);
      });
      
      onImageUploaded(result.secure_url);
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to upload image');
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleFileChange}
        className="hidden"
        data-testid="image-upload-input"
      />
      <button
        type="button"
        onClick={handleClick}
        disabled={isUploading}
        className={`p-2 rounded hover:bg-gray-100 transition-colors text-gray-600 disabled:opacity-50 ${className}`}
        title={isUploading ? `Uploading ${progress}%` : 'Add Image'}
        data-testid="image-upload-btn"
      >
        {isUploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ImageIcon className="h-4 w-4" />
        )}
      </button>
    </>
  );
}
