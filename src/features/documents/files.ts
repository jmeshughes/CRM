export const MAX_BYTES = 10 * 1024 * 1024;

const TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', txt: 'text/plain', csv: 'text/csv',
  doc: 'application/msword', xls: 'application/vnd.ms-excel',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export const ACCEPT = Object.keys(TYPES).map((e) => `.${e}`).join(',');

/** The content type to store, or why the file cannot be uploaded. The bucket enforces the same limits. */
export function checkFile(file: { name: string; size: number }): { type: string } | { problem: string } {
  const type = TYPES[file.name.split('.').pop()?.toLowerCase() ?? ''];
  if (!type) return { problem: 'Upload a PDF, image, Word, Excel, CSV or text file.' };
  if (file.size > MAX_BYTES) return { problem: 'That file is over 10 MB.' };
  return { type };
}

export const storagePath = (org: string, lead: string, id: string, name: string) =>
  `${org}/${lead}/${id}-${name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-100)}`;

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
