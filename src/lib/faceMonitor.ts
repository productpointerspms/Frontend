"use client";

import type { FaceDetector } from "@mediapipe/tasks-vision";

// On-device face detection for the interview setup checks and proctoring.
// Frames never leave the browser: only the outcome (e.g. "face missing") is
// reported to the server.

export type FrameReading = {
  faces: number;
  // One face, roughly centred and large enough to see clearly.
  centred: boolean;
  // Head turned well to the left or right (looking away from the screen).
  turned: boolean;
  // Average brightness of the picture, 0 (black) to 255 (white).
  brightness: number;
  // Centre of the face box as a fraction of the picture, for stability checks.
  centre: { x: number; y: number } | null;
};

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const MODEL = "/models/blaze_face_short_range.tflite";

let detector: Promise<FaceDetector> | null = null;

function loadDetector() {
  detector ??= (async () => {
    const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(WASM);
    return FaceDetector.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.6,
    });
  })();
  detector.catch(() => { detector = null; });
  return detector;
}

const canvas = typeof document === "undefined" ? null : document.createElement("canvas");

function brightness(video: HTMLVideoElement) {
  if (!canvas) return 0;
  canvas.width = 48;
  canvas.height = 36;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return 0;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  return total / (data.length / 4);
}

export async function readFrame(video: HTMLVideoElement): Promise<FrameReading | null> {
  if (video.readyState < 2 || !video.videoWidth) return null;
  const faceDetector = await loadDetector();
  const result = faceDetector.detectForVideo(video, performance.now());
  const faces = result.detections.length;
  const reading: FrameReading = { faces, centred: false, turned: false, brightness: brightness(video), centre: null };
  if (faces !== 1) return reading;
  const face = result.detections[0];
  const box = face.boundingBox;
  if (box) {
    const x = (box.originX + box.width / 2) / video.videoWidth;
    const y = (box.originY + box.height / 2) / video.videoHeight;
    reading.centre = { x, y };
    reading.centred = x > 0.2 && x < 0.8 && y > 0.15 && y < 0.85 && box.width / video.videoWidth > 0.12;
  }
  // Keypoints: 0 right eye, 1 left eye, 2 nose tip. When the head turns, the
  // nose moves toward one eye; past this ratio the candidate is looking away.
  const [rightEye, leftEye, nose] = face.keypoints;
  if (rightEye && leftEye && nose) {
    const eyeDistance = Math.abs(leftEye.x - rightEye.x);
    const offset = nose.x - (leftEye.x + rightEye.x) / 2;
    reading.turned = eyeDistance > 0 && Math.abs(offset) / eyeDistance > 0.38;
  }
  return reading;
}

export const LIGHTING = { min: 60, max: 225 };
