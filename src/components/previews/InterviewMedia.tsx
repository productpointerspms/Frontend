"use client";

import { type RefObject, useEffect, useRef } from "react";
import { VideoOff } from "lucide-react";
import ui from "./interview.module.css";

// videoRef lets the setup checks and proctoring read frames from the same preview.
export function MediaPreview({ stream, cameraOn, videoRef }: { stream: MediaStream | null; cameraOn: boolean; videoRef?: RefObject<HTMLVideoElement | null> }) {
  const own = useRef<HTMLVideoElement>(null);
  const video = videoRef ?? own;
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream, cameraOn]);
  return <div className={ui.video}>
    {stream && cameraOn ? <video ref={video} autoPlay muted playsInline aria-label="Local camera preview" />
      : <div><VideoOff size={32} aria-hidden /><p>{cameraOn ? "Camera preview" : "Camera off"}</p></div>}
  </div>;
}

export function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
