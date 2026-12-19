export type CroppedAreaPixels = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => reject(new Error("Не удалось открыть фото. Выберите JPG, PNG или WEBP.")));
    image.src = url;
  });
}

export async function getCroppedImageFile(
  imageSrc: string,
  crop: CroppedAreaPixels,
  fileName: string,
  options?: { maxBytes: number; maxDimension: number },
): Promise<File> {
  const image = await createImage(imageSrc);

  const canvas = document.createElement("canvas");
  const scale = options ? Math.min(1, options.maxDimension / Math.max(crop.width, crop.height)) : 1;
  canvas.width = Math.max(1, Math.round(crop.width * scale));
  canvas.height = Math.max(1, Math.round(crop.height * scale));

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas не поддерживается");
  }

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  const encode = (quality: number): Promise<Blob> => new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Не удалось обрезать изображение"));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
  let blob = await encode(0.9);
  if (options) {
    for (let attempt = 0; blob.size > options.maxBytes && attempt < 18; attempt++) {
      const quality = Math.max(0.42, 0.85 - (attempt % 6) * 0.08);
      if (attempt > 0 && attempt % 6 === 0) {
        const previous = document.createElement("canvas");
        previous.width = canvas.width;
        previous.height = canvas.height;
        previous.getContext("2d")?.drawImage(canvas, 0, 0);
        canvas.width = Math.max(1, Math.round(previous.width * 0.75));
        canvas.height = Math.max(1, Math.round(previous.height * 0.75));
        ctx.drawImage(previous, 0, 0, canvas.width, canvas.height);
      }
      blob = await encode(quality);
    }
    if (blob.size > options.maxBytes) throw new Error("Не удалось сжать фото до 200 КБ. Выберите другое изображение.");
  }
  return new File([blob], fileName.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}
