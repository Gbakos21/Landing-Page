// Keep decoded images ready for the modal without downloading the whole gallery.
const previews = new Map<string, Promise<string>>();

export const preloadScreenshot = (src: string): Promise<string> => {
  const cached = previews.get(src);
  if (cached) return cached;

  const image = new Image();
  image.decoding = "async";
  image.src = src;
  const ready = image.decode().then(() => src).catch((error: unknown) => {
    previews.delete(src);
    throw error;
  });
  previews.set(src, ready);
  return ready;
};
