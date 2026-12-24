"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus, LoaderCircle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_PICTURE_BYTES, PICTURE_CONTENT_TYPE, PICTURE_MAX_DIMENSION } from "@/lib/products";

export type PictureChoice = "keep" | "remove" | { blob: Blob; previewUrl: string };

type PictureFieldProps = {
  id: string;
  currentPictureUrl: string | null;
  value: PictureChoice;
  onChange: (value: PictureChoice) => void;
  error?: string;
  label?: string;
  alt?: string;
  hint?: string;
  isWholePictureShown?: boolean;
};

const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp";
const JPEG_QUALITIES = [0.85, 0.7, 0.5];
const JPEG_BACKGROUND = "#ffffff";
const UNREADABLE_PICTURE = "We couldn't read that picture. Choose a JPG, PNG or WebP photo.";

async function shrinkPicture(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PICTURE_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  context.fillStyle = JPEG_BACKGROUND;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of JPEG_QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, PICTURE_CONTENT_TYPE, quality),
    );
    if (blob && blob.size <= MAX_PICTURE_BYTES) return blob;
  }
  throw new Error("The picture is still too large after shrinking.");
}

function readAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function PictureField({
  id,
  currentPictureUrl,
  value,
  onChange,
  error,
  label = "Picture (optional)",
  alt = "Product picture",
  hint = "A clear photo of the product. Large photos are made smaller before upload.",
  isWholePictureShown = false,
}: PictureFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);

  const previewUrl = typeof value === "object" ? value.previewUrl : value === "keep" ? currentPictureUrl : null;
  const message = readError ?? error;
  const messageId = `${id}-message`;

  async function choosePicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsProcessing(true);
    setReadError(null);
    try {
      const blob = await shrinkPicture(file);
      onChange({ blob, previewUrl: await readAsDataUrl(blob) });
    } catch {
      setReadError(UNREADABLE_PICTURE);
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p id={`${id}-label`} className="text-sm font-medium text-brand-brown">
        {label}
      </p>
      <div
        className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl border ${message ? "border-status-error" : "border-dashed border-brand-espresso/20"} bg-surface-cream`}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt={alt}
            fill
            unoptimized
            sizes="20rem"
            className={isWholePictureShown ? "object-contain p-4" : "object-cover"}
          />
        ) : (
          <Package className="size-16 text-brand-espresso/20" aria-hidden />
        )}
        {isProcessing && (
          <span className="absolute inset-0 flex items-center justify-center bg-surface-white/70">
            <LoaderCircle className="size-8 animate-spin text-brand-brown" aria-label="Preparing picture" />
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_TYPES}
        onChange={choosePicture}
        aria-labelledby={`${id}-label`}
        aria-describedby={messageId}
        className="sr-only"
      />
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={isProcessing}>
          <ImagePlus className="size-5" aria-hidden />
          {previewUrl ? "Change picture" : "Choose picture"}
        </Button>
        {previewUrl && (
          <Button
            variant="ghost"
            onClick={() => {
              setReadError(null);
              onChange(currentPictureUrl ? "remove" : "keep");
            }}
            disabled={isProcessing}
          >
            Remove
          </Button>
        )}
      </div>
      <p id={messageId} className={`text-sm ${message ? "text-status-error" : "text-brand-brown"}`}>
        {message ?? hint}
      </p>
    </div>
  );
}
