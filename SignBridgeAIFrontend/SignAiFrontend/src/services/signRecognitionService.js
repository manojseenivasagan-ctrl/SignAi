const ML_API_BASE_URL = (import.meta.env.VITE_ML_API_URL || '/ml-api').replace(/\/$/, '');

let sharedCanvas = null;

function getCaptureCanvas(width, height) {
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
  }
  if (sharedCanvas.width !== width || sharedCanvas.height !== height) {
    sharedCanvas.width = width;
    sharedCanvas.height = height;
  }
  return sharedCanvas;
}

export async function predictSignFromVideoFrame(videoElement, threshold = 0.45) {
  if (!videoElement || videoElement.readyState < 2) {
    throw new Error('Camera video stream is not ready yet.');
  }

  const srcWidth = videoElement.videoWidth || 640;
  const srcHeight = videoElement.videoHeight || 480;
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = getCaptureCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to capture video frame.');
  }

  ctx.drawImage(videoElement, 0, 0, width, height);

  const blob = await new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.85);
  });

  if (!blob) {
    throw new Error('Failed to encode camera frame.');
  }

  const formData = new FormData();
  formData.append('file', blob, 'frame.jpg');
  formData.append('threshold', String(threshold));

  const response = await fetch(`${ML_API_BASE_URL}/predict`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let message = `Model inference failed (${response.status})`;
    try {
      const errData = await response.json();
      if (errData?.error) message = errData.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return response.json();
}
