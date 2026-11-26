export interface PageImageProps {
  src: string;
  alt: string;
}

// An image document page. The file is served by our own route, so it is not run through the image optimiser.
export function PageImage({ src, alt }: PageImageProps) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} />;
}
