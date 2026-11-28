/**
 * Client-Side File and Multimodal Image Handler for BRAIN
 * Pure browser FileReader APIs — zero backend, zero third-party dependencies.
 */

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function isImageFile(file) {
  return file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(file.name);
}

/**
 * Process a single File object (Image or Text/Code document)
 */
export async function processFile(file) {
  const isImg = isImageFile(file);
  const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  if (isImg) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          id: fileId,
          name: file.name,
          size: file.size,
          sizeFormatted: formatFileSize(file.size),
          type: 'image',
          mimeType: file.type || 'image/png',
          dataUrl: reader.result, // base64 data URL
        });
      };
      reader.onerror = () => reject(new Error(`Failed to read image: ${file.name}`));
      reader.readAsDataURL(file);
    });
  }

  // Text / Code document
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const ext = file.name.split('.').pop() || 'txt';
      resolve({
        id: fileId,
        name: file.name,
        size: file.size,
        sizeFormatted: formatFileSize(file.size),
        type: 'text',
        extension: ext.toLowerCase(),
        content: reader.result,
      });
    };
    reader.onerror = () => reject(new Error(`Failed to read document: ${file.name}`));
    reader.readAsText(file);
  });
}

/**
 * Process multiple files concurrently
 */
export async function processFileList(fileList) {
  const files = Array.from(fileList);
  return Promise.all(files.map(processFile));
}
