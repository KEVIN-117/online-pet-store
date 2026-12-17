"use client";

import Image from "next/image";
import { useState } from "react";
import type { components } from "@/api/generated/schema";
import { resolveSafeImageUrl } from "@/lib/safe-image-url";
import { cn } from "@/lib/utils";

export type ProductGalleryImage = components["schemas"]["ProductImage"];

export interface ProductGalleryProps {
  productName: string;
  images: ReadonlyArray<ProductGalleryImage>;
}

interface SafeGalleryImage {
  id: number;
  url: string;
  alt: string;
}

export function ProductGallery({ productName, images }: ProductGalleryProps) {
  const safeImages: SafeGalleryImage[] = [...images]
    .sort((a, b) => a.position - b.position)
    .reduce<SafeGalleryImage[]>((acc, image) => {
      const url = resolveSafeImageUrl(image.url);
      if (url) {
        acc.push({
          id: image.id,
          url,
          alt: image.alt ?? productName,
        });
      }
      return acc;
    }, []);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const currentImage = safeImages[selectedIndex] ?? safeImages[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-card border border-border bg-sand">
        {currentImage ? (
          <Image
            src={currentImage.url}
            alt={currentImage.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 560px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-small text-muted">
            Foto principal del producto
          </div>
        )}
      </div>

      {safeImages.length > 1 ? (
        <div
          role="group"
          aria-label="Galería de imágenes"
          className="grid grid-cols-4 gap-3"
        >
          {safeImages.map((image, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={image.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Ver imagen ${index + 1} de ${safeImages.length}`}
                onClick={() => setSelectedIndex(index)}
                className={cn(
                  "relative aspect-square min-h-touch min-w-touch overflow-hidden rounded-md border-2 bg-sand transition-colors cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-light",
                  isSelected ? "border-primary" : "border-border hover:border-primary/60",
                )}
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
