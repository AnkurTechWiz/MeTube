export interface ThumbnailResult {
  blob: Blob;
  previewUrl: string;
  durationSeconds: number;
  videoWidth: number;
  videoHeight: number;
  chosenPercentage: number;
}

/**
 * Checks whether a frame rendered to a 2D canvas is nearly solid black / dark fade-in or blank.
 */
function isDarkOrBlankFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): boolean {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    if (!data || data.length === 0) return true;

    let totalLuminance = 0;
    let sampleCount = 0;
    let nonBlackCount = 0;

    // Sample roughly 1000 pixels across the canvas for fast performance
    const sampleTarget = 1000;
    const pixelCount = data.length / 4;
    const step = Math.max(1, Math.floor(pixelCount / sampleTarget)) * 4;

    for (let i = 0; i < data.length; i += step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      // If opaque pixel
      if (a > 20) {
        // Standard perceptual luminance formula
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        totalLuminance += lum;
        if (lum > 18) {
          nonBlackCount++;
        }
        sampleCount++;
      }
    }

    if (sampleCount === 0) return true;

    const avgLuminance = totalLuminance / sampleCount;
    const nonBlackRatio = nonBlackCount / sampleCount;

    // A frame is dark/blank if avg luminance is below 12 (out of 255)
    // or if fewer than 3% of sampled pixels contain visible brightness
    return avgLuminance < 12 || nonBlackRatio < 0.03;
  } catch (e) {
    console.warn("Could not sample canvas pixel data:", e);
    return false;
  }
}

/**
 * Auto-generates a high-quality JPEG thumbnail directly from a video file in the browser.
 * Follows the retry sequence: 50% midpoint -> 25% -> 10% -> 75% for dark frames.
 * Scales dimensions to at most 1280px width while preserving aspect ratio.
 */
export async function generateThumbnailFromVideo(
  file: File
): Promise<ThumbnailResult> {
  return new Promise((resolve, reject) => {
    // 1. Create a temporary object URL for the video file
    const tempVideoUrl = URL.createObjectURL(file);
    const video = document.createElement("video");

    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.crossOrigin = "anonymous";
    video.src = tempVideoUrl;

    let hasCleanedUp = false;
    const cleanup = () => {
      if (hasCleanedUp) return;
      hasCleanedUp = true;
      try {
        URL.revokeObjectURL(tempVideoUrl);
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.remove();
      } catch {
        // Ignore cleanup errors
      }
    };

    // Timeout safety in case video cannot decode or hangs
    const timeoutId = setTimeout(() => {
      cleanup();
      reject(
        new Error(
          "Thumbnail generation timed out. The video format or codec might not be supported for client-side decoding in this browser."
        )
      );
    }, 15000);

    video.onerror = () => {
      clearTimeout(timeoutId);
      cleanup();
      reject(
        new Error(
          "Browser could not decode the video file. Codec may not be supported for thumbnail generation."
        )
      );
    };

    video.onloadedmetadata = async () => {
      try {
        const duration = video.duration || 0;
        const rawWidth = video.videoWidth;
        const rawHeight = video.videoHeight;

        if (!rawWidth || !rawHeight) {
          throw new Error("Video has invalid or zero dimensions.");
        }

        // Target percentages for dark-frame retry: midpoint (50%), then 25%, 10%, 75%
        const retryPercentages = [0.5, 0.25, 0.1, 0.75];

        // Canvas scaling (max 1280px width, preserving aspect ratio)
        const maxWidth = 1280;
        let targetWidth = rawWidth;
        let targetHeight = rawHeight;

        if (targetWidth > maxWidth) {
          targetHeight = Math.round((rawHeight * maxWidth) / rawWidth);
          targetWidth = maxWidth;
        }

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        if (!ctx) {
          throw new Error("Failed to initialize canvas 2D rendering context.");
        }

        let bestBlob: Blob | null = null;
        let chosenPercentage = 0.5;

        // Function to seek to a specific timestamp and await frame render
        const seekToTime = (timeInSeconds: number): Promise<void> => {
          return new Promise((seekResolve, seekReject) => {
            const onSeeked = () => {
              video.removeEventListener("seeked", onSeeked);
              video.removeEventListener("error", onSeekError);
              seekResolve();
            };
            const onSeekError = (e: any) => {
              video.removeEventListener("seeked", onSeeked);
              video.removeEventListener("error", onSeekError);
              seekReject(e);
            };

            const seekTimeout = setTimeout(() => {
              video.removeEventListener("seeked", onSeeked);
              video.removeEventListener("error", onSeekError);
              seekResolve(); // Continue even if slow seek
            }, 3000);

            video.addEventListener("seeked", () => {
              clearTimeout(seekTimeout);
              onSeeked();
            });
            video.addEventListener("error", onSeekError);

            video.currentTime = Math.max(0, Math.min(timeInSeconds, duration - 0.1));
          });
        };

        // Try candidate percentages until a non-dark frame is found
        for (let i = 0; i < retryPercentages.length; i++) {
          const pct = retryPercentages[i];
          const seekTime = duration > 0 ? duration * pct : 0.5;

          try {
            await seekToTime(seekTime);
            ctx.clearRect(0, 0, targetWidth, targetHeight);
            ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

            const isDark = isDarkOrBlankFrame(ctx, targetWidth, targetHeight);

            // Export current canvas frame to blob
            const currentBlob = await new Promise<Blob | null>((bResolve) => {
              canvas.toBlob(
                (blob) => bResolve(blob),
                "image/jpeg",
                0.8
              );
            });

            if (currentBlob) {
              if (!bestBlob) {
                bestBlob = currentBlob;
                chosenPercentage = pct;
              }

              // If frame is good (not dark/black), accept it immediately
              if (!isDark) {
                bestBlob = currentBlob;
                chosenPercentage = pct;
                break;
              }
            }
          } catch (seekErr) {
            console.warn(`Error capturing frame at ${pct * 100}%:`, seekErr);
          }
        }

        if (!bestBlob) {
          throw new Error("Could not extract a valid frame from the video.");
        }

        clearTimeout(timeoutId);
        cleanup();

        const previewUrl = URL.createObjectURL(bestBlob);
        resolve({
          blob: bestBlob,
          previewUrl,
          durationSeconds: Math.round(duration),
          videoWidth: targetWidth,
          videoHeight: targetHeight,
          chosenPercentage,
        });
      } catch (err) {
        clearTimeout(timeoutId);
        cleanup();
        reject(err);
      }
    };
  });
}
