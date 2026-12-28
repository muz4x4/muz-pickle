export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

/**
 * Hands a file to the share sheet, or downloads it where files can't be shared. A browser says
 * whether a share went through, but never whether a download was saved.
 * Must be called straight from a tap, with the file already made: iPhones refuse to
 * open the share sheet if the app does slow work first.
 */
export async function shareOrDownload(name: string, text: string): Promise<ShareOutcome> {
  const file = shareableFile(name, text);
  if (file) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Sharing was refused for another reason, so fall back to a download.
    }
  }
  download(new File([text], name, { type: 'application/json' }));
  return 'downloaded';
}

/** Some browsers share only file endings they know, so try `.json` first, then add `.txt`. */
function shareableFile(name: string, text: string): File | null {
  if (typeof navigator.canShare !== 'function') return null;
  const candidates = [
    new File([text], name, { type: 'application/json' }),
    new File([text], `${name}.txt`, { type: 'text/plain' }),
  ];
  return candidates.find((file) => navigator.canShare({ files: [file] })) ?? null;
}

function download(file: File): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
