import { useEffect, useState } from "react";

/**
 * A temporary address for a stored picture, so it can be shown in an <img>.
 * It points at memory in this browser only and is released when the picture
 * changes or the page closes. Returns undefined when there is no picture.
 */
export function useObjectUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob || typeof URL.createObjectURL !== "function") {
      setUrl(undefined);
      return;
    }
    const made = URL.createObjectURL(blob);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [blob]);
  return url;
}
