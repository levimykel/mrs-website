import { asImageSrc, asImageWidthSrcSet, isFilled, type ImageField } from "@prismicio/client";
import { PrismicNextImage, type PrismicNextImageProps } from "@prismicio/next";

// Slop mode swaps src/srcset to the data attributes, so the slop version only downloads once it's turned on.
export function SlopImage({ slop, ...props }: PrismicNextImageProps & { slop?: ImageField }) {
  const filled = slop && isFilled.image(slop) ? slop : null;
  return (
    <PrismicNextImage
      {...props}
      data-slop-src={filled ? (asImageSrc(filled) ?? undefined) : undefined}
      data-slop-srcset={filled ? asImageWidthSrcSet(filled)?.srcset : undefined}
    />
  );
}
