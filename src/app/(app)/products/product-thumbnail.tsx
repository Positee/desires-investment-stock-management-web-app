import Image from "next/image";
import { Package } from "lucide-react";
import { productPictureUrl } from "@/lib/products";

type ProductThumbnailProps = {
  productId: number;
  pictureUpdatedAt: Date | null;
  size: "small" | "large";
};

const sizeClasses = {
  small: { frame: "size-10 rounded-xl", icon: "size-5", sizes: "2.5rem" },
  large: { frame: "size-20 rounded-2xl", icon: "size-8", sizes: "5rem" },
};

export function ProductThumbnail({ productId, pictureUpdatedAt, size }: ProductThumbnailProps) {
  const { frame, icon, sizes } = sizeClasses[size];

  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-surface-cream ${frame}`}>
      {pictureUpdatedAt ? (
        <Image
          src={productPictureUrl(productId, pictureUpdatedAt)}
          alt=""
          fill
          unoptimized
          sizes={sizes}
          className="object-cover"
        />
      ) : (
        <Package className={`${icon} text-brand-espresso/30`} aria-hidden />
      )}
    </span>
  );
}
