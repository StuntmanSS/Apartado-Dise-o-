export interface CompressImageOptions {
  /** Lado máximo en píxeles (por defecto 1280 para fotos de vehículo, 1400 para documentos) */
  maxDimension?: number;
  /** Peso objetivo aproximado en bytes (por defecto ~145 KB para no saturar almacenamiento) */
  targetMaxBytes?: number;
  /** Calidad inicial (0–1) */
  initialQuality?: number;
  /** Calidad mínima aceptable antes de reducir un poco las dimensiones */
  minQuality?: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

let cachedPreferredMime: 'image/webp' | 'image/jpeg' | null = null;

function getPreferredOutputMime(): 'image/webp' | 'image/jpeg' {
  if (cachedPreferredMime) return cachedPreferredMime;
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    const testUrl = probe.toDataURL('image/webp', 0.8);
    cachedPreferredMime = testUrl.startsWith('data:image/webp')
      ? 'image/webp'
      : 'image/jpeg';
  } catch {
    cachedPreferredMime = 'image/jpeg';
  }
  return cachedPreferredMime;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64Length = dataUrl.length - commaIdx - 1;
  return Math.floor((base64Length * 3) / 4);
}

function normalizeFileName(originalName: string, mime: 'image/webp' | 'image/jpeg'): string {
  const ext = mime === 'image/webp' ? '.webp' : '.jpg';
  const base = originalName.replace(/\.[^/.]+$/, '') || `foto-${Date.now()}`;
  return `${base}${ext}`;
}

function renderSourceToCompressedDataUrl(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  options: CompressImageOptions = {}
): { dataUrl: string; width: number; height: number; mime: 'image/webp' | 'image/jpeg' } {
  const maxDimension = options.maxDimension ?? 1280;
  const targetMaxBytes = options.targetMaxBytes ?? 145 * 1024;
  const initialQuality = options.initialQuality ?? 0.82;
  const minQuality = options.minQuality ?? 0.56;
  const mime = getPreferredOutputMime();

  const drawAtScale = (limitDim: number, quality: number) => {
    const longest = Math.max(sourceWidth, sourceHeight);
    const scale = longest > limitDim ? limitDim / longest : 1;
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el lienzo de compresión.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);

    const dataUrl = canvas.toDataURL(mime, quality);
    return { dataUrl, width, height, bytes: estimateDataUrlBytes(dataUrl) };
  };

  // Paso 1: mantener resolución óptima y ajustar calidad suavemente hasta entrar en el objetivo
  let best = drawAtScale(maxDimension, initialQuality);
  if (best.bytes <= targetMaxBytes) {
    return { dataUrl: best.dataUrl, width: best.width, height: best.height, mime };
  }

  let quality = initialQuality - 0.08;
  while (quality >= minQuality && best.bytes > targetMaxBytes) {
    best = drawAtScale(maxDimension, Number(quality.toFixed(2)));
    quality -= 0.08;
  }

  // Paso 2: si sigue superando el peso objetivo (p. ej. imagen muy compleja), bajar ligeramente dimensiones preservando nitidez
  let dim = Math.round(maxDimension * 0.8);
  while (best.bytes > targetMaxBytes && dim >= 640) {
    best = drawAtScale(dim, Math.max(minQuality, 0.66));
    if (best.bytes > targetMaxBytes) {
      best = drawAtScale(dim, minQuality);
    }
    dim = Math.round(dim * 0.82);
  }

  return { dataUrl: best.dataUrl, width: best.width, height: best.height, mime };
}

function readFileAsRawDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImageFromFile(file: File): Promise<{
  image: HTMLImageElement;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Comprime cualquier imagen seleccionada (móvil o PC) adaptando resolución y calidad
 * para mantener buena nitidez sin saturar el almacenamiento de la app.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  // Usar createImageBitmap cuando esté disponible (respeta orientación EXIF en móviles)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const result = renderSourceToCompressedDataUrl(
          bitmap,
          bitmap.width,
          bitmap.height,
          options
        );
        return {
          dataUrl: result.dataUrl,
          fileName: normalizeFileName(file.name, result.mime),
          originalBytes: file.size,
          compressedBytes: estimateDataUrlBytes(result.dataUrl),
          width: result.width,
          height: result.height,
        };
      } finally {
        bitmap.close();
      }
    } catch {
      // Continuar al respaldo con HTMLImageElement
    }
  }

  try {
    const { image, cleanup } = await loadHtmlImageFromFile(file);
    try {
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      const result = renderSourceToCompressedDataUrl(image, width, height, options);
      return {
        dataUrl: result.dataUrl,
        fileName: normalizeFileName(file.name, result.mime),
        originalBytes: file.size,
        compressedBytes: estimateDataUrlBytes(result.dataUrl),
        width: result.width,
        height: result.height,
      };
    } finally {
      cleanup();
    }
  } catch {
    // Último respaldo: leer el archivo tal cual si el navegador no pudo re-codificarlo
    const rawDataUrl = await readFileAsRawDataUrl(file);
    return {
      dataUrl: rawDataUrl,
      fileName: file.name,
      originalBytes: file.size,
      compressedBytes: estimateDataUrlBytes(rawDataUrl),
      width: 0,
      height: 0,
    };
  }
}

/**
 * Captura y comprime directamente un fotograma de la cámara en directo.
 */
export function compressVideoFrame(
  video: HTMLVideoElement,
  filePrefix: string,
  options: CompressImageOptions = {}
): CompressedImageResult {
  const result = renderSourceToCompressedDataUrl(
    video,
    video.videoWidth,
    video.videoHeight,
    options
  );
  const compressedBytes = estimateDataUrlBytes(result.dataUrl);
  return {
    dataUrl: result.dataUrl,
    fileName: normalizeFileName(`${filePrefix}-${Date.now()}`, result.mime),
    originalBytes: compressedBytes,
    compressedBytes,
    width: result.width,
    height: result.height,
  };
}
