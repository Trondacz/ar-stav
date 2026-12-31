export interface PreparedAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  compressed?: boolean;
}

export const MAX_ATTACHMENTS = 5;
export const MAX_FILE_BYTES = 650_000;
export const ACCEPTED_FILE_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.txt';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Soubor se nepodařilo přečíst.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageIfNeeded(file: File): Promise<{ blob: Blob; mimeType: string; compressed: boolean }> {
  if (!file.type.startsWith('image/') || file.size <= MAX_FILE_BYTES) {
    return { blob: file, mimeType: file.type || 'application/octet-stream', compressed: false };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Nelze zpracovat obrázek.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      const attempt = (quality: number) => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Optimalizace obrázku selhala.'));
              return;
            }
            if (blob.size <= MAX_FILE_BYTES || quality <= 0.45) {
              resolve({ blob, mimeType: 'image/jpeg', compressed: true });
            } else {
              attempt(quality - 0.15);
            }
          },
          'image/jpeg',
          quality,
        );
      };

      attempt(0.82);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Obrázek se nepodařilo načíst.'));
    };

    img.src = objectUrl;
  });
}

export async function prepareAttachment(file: File, id: string): Promise<PreparedAttachment> {
  const safeName = file.name.trim().slice(0, 180) || 'priloha';
  const { blob, mimeType, compressed } = await compressImageIfNeeded(file);

  if (blob.size > MAX_FILE_BYTES) {
    throw new Error(
      `Soubor „${safeName}“ je větší než ${formatBytes(MAX_FILE_BYTES)} i po optimalizaci. Rozdělte jej nebo nahrajte menší PDF/obrázek.`,
    );
  }

  const dataUrl = await readAsDataUrl(blob);
  if (dataUrl.length > 920_000) {
    throw new Error(`Soubor „${safeName}“ přesahuje limit pro přímé uložení.`);
  }

  return {
    id,
    fileName: safeName,
    mimeType,
    sizeBytes: blob.size,
    dataUrl,
    compressed,
  };
}
