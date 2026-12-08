"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, CircleDashed, Mic, RotateCcw, Volume2 } from "lucide-react";
import { requestInterview as request } from "@/lib/interview";
import { LIGHTING, readFrame } from "@/lib/faceMonitor";
import { Badge, Tabs } from "./ProgramControls";
import { MediaPreview } from "./InterviewMedia";
import styles from "./program.module.css";
import ui from "./interview.module.css";

// Shown on screen and read aloud; the server transcribes it to confirm the
// microphone hears the candidate (same phrase as the Figma setup screen).
const PHRASE = "I am ready to begin my interview";
const RECORD_MS = 5000;

type Status = "passed" | "warning" | "pending";

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function CandidateInterviewSetup({
  token, stream, cameraBusy, connectCamera, microphone, onMicrophone, speaker, onSpeaker, onStart, starting, error,
}: {
  token: string;
  stream: MediaStream | null;
  cameraBusy: boolean;
  connectCamera: (deviceId?: string) => Promise<void>;
  microphone: string;
  onMicrophone: (deviceId: string) => void;
  speaker: string;
  onSpeaker: (deviceId: string) => void;
  onStart: () => void;
  starting: boolean;
  error: string;
}) {
  const [tab, setTab] = useState("Setup checks (6)");
  const [permissions, setPermissions] = useState(false);
  const [consent, setConsent] = useState(false);
  const [camera, setCamera] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [mic, setMic] = useState<{ state: "idle" | "recording" | "checking" | "passed" | "failed"; heard?: string }>({ state: "idle" });
  const [face, setFace] = useState(false);
  const [light, setLight] = useState<Status>("pending");
  const [steady, setSteady] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const centres = useRef<{ x: number; y: number; t: number }[]>([]);

  async function updateDevices() {
    try { setDevices(await navigator.mediaDevices.enumerateDevices()); } catch { /* Defaults stay available. */ }
  }

  // Ask for the camera as soon as the page opens, so the checks can start.
  useEffect(() => {
    if (!stream && !cameraBusy) void connectCamera().then(updateDevices);
    // Only on first open; Restart devices reconnects later.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Camera checks run continuously on-device: face in frame, lighting, steadiness.
  useEffect(() => {
    if (!stream) { setFace(false); setLight("pending"); setSteady(false); return; }
    let stopped = false;
    const loop = async () => {
      while (!stopped) {
        try {
          const element = video.current;
          const reading = element ? await readFrame(element) : null;
          if (reading && !stopped) {
            setFace(reading.faces === 1 && reading.centred && !reading.turned);
            setLight(reading.brightness >= LIGHTING.min && reading.brightness <= LIGHTING.max ? "passed" : "warning");
            const now = Date.now();
            const recent = centres.current.filter(c => now - c.t < 2000);
            if (reading.centre) recent.push({ ...reading.centre, t: now });
            centres.current = recent;
            // Steady: the face stayed within a small area for the last two seconds.
            const xs = recent.map(c => c.x), ys = recent.map(c => c.y);
            setSteady(recent.length >= 4 && Math.max(...xs) - Math.min(...xs) < 0.06 && Math.max(...ys) - Math.min(...ys) < 0.06);
          }
        } catch {
          if (!stopped) setNotice("Face detection could not start. Check your connection and select Restart devices.");
        }
        await new Promise(resolve => setTimeout(resolve, 400));
      }
    };
    void loop();
    return () => { stopped = true; };
  }, [stream]);

  // Connection: time a few round trips to the interview server.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const times: number[] = [];
      for (let i = 0; i < 3 && !cancelled; i++) {
        const start = performance.now();
        try { await request(token, ""); times.push(performance.now() - start); } catch { /* Counted as missing. */ }
      }
      if (!cancelled) setLatency(times.length ? Math.round(times.sort((a, b) => a - b)[Math.floor(times.length / 2)]) : null);
    })();
    return () => { cancelled = true; };
  }, [token]);

  async function testMicrophone() {
    setNotice("");
    let media: MediaStream | undefined;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { ...(microphone ? { deviceId: { exact: microphone } } : {}), echoCancellation: true, noiseSuppression: true },
      });
      const recorder = new MediaRecorder(media);
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const done = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
      setMic({ state: "recording" });
      recorder.start();
      setTimeout(() => recorder.state !== "inactive" && recorder.stop(), RECORD_MS);
      await done;
      setMic({ state: "checking" });
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      const result = await request<{ passed: boolean; heard: string }>(token, "/microphone-check", "POST", {
        audio: await toBase64(blob), mimeType: blob.type.split(";")[0] || "audio/webm",
      });
      setMic({ state: result.passed ? "passed" : "failed", heard: result.heard });
      await updateDevices();
    } catch (e) {
      setMic({ state: "failed" });
      setNotice(e instanceof Error && e.message !== "Interview request failed" ? e.message
        : "Microphone access is unavailable. Allow microphone access in your browser and try again.");
    } finally {
      media?.getTracks().forEach(track => track.stop());
    }
  }

  async function testSound() {
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const output = context as AudioContext & { setSinkId?: (deviceId: string) => Promise<void> };
      if (speaker) await output.setSinkId?.(speaker);
      const tone = context.createOscillator();
      const level = context.createGain();
      level.gain.value = 0.1;
      tone.connect(level).connect(context.destination);
      const playback = context;
      tone.onended = () => { void playback.close(); };
      tone.start();
      tone.stop(context.currentTime + 0.4);
      setNotice("Test sound played. If you did not hear it, choose another speaker.");
    } catch {
      if (context) void context.close();
      setNotice("The test sound could not be played.");
    }
  }

  const camOn = Boolean(stream);
  const checks: { name: string; description: string; status: Status; label?: string }[] = [
    {
      name: "Working microphone",
      description: mic.state === "passed" ? "Your voice was heard clearly."
        : mic.state === "failed" ? "We couldn't hear the phrase clearly. Read it again, close to your microphone."
        : "Speak into your microphone to confirm that your voice can be detected.",
      status: mic.state === "passed" ? "passed" : mic.state === "failed" ? "warning" : "pending",
    },
    { name: "Working camera", description: camOn ? "Camera is connected and showing a clear picture." : "Allow camera access to continue.", status: camOn ? "passed" : "pending" },
    { name: "Face in frame", description: face ? "Face detected and clearly centred." : "Position your face in the centre of the picture, looking at the screen.", status: face ? "passed" : camOn ? "warning" : "pending" },
    { name: "Good lighting", description: light === "warning" ? "Lighting is a little low. Face a window or lamp for a clearer picture." : light === "passed" ? "Your face is clearly lit." : "Face a window or lamp for a clearer picture.", status: light, label: light === "warning" ? "Warning" : undefined },
    { name: "Stable camera", description: steady ? "Picture is steady." : "Keep your device and face still for a moment.", status: steady ? "passed" : camOn ? "warning" : "pending" },
    {
      name: "Stable internet connection",
      description: latency === null ? "Checking your connection…" : `Latency ${latency} ms`,
      status: latency !== null && latency < 1500 ? "passed" : latency === null ? "pending" : "warning",
      label: latency !== null && latency < 1500 ? "Good" : undefined,
    },
  ];
  const passed = checks.filter(check => check.status === "passed").length;
  const ready = passed === checks.length && permissions && consent;

  return <div className={ui.layout}>
    <section className={ui.setup}>
      <h1>Get ready for your interview</h1>
      <p className={styles.hint}>A 17-minute conversation across six question groups. Find a quiet space and keep your camera and microphone on.</p>
      <MediaPreview stream={stream} cameraOn videoRef={video} />
      <label className={styles.option}><input type="checkbox" checked={permissions} onChange={event => setPermissions(event.target.checked)} />
        I understand and agree to camera, microphone and recording permissions for this interview.
      </label>
      <div className={ui.devices}>
        {[
          { label: "Microphone", kind: "audioinput", value: microphone, change: (id: string) => { onMicrophone(id); setMic({ state: "idle" }); } },
          { label: "Speaker", kind: "audiooutput", value: speaker, change: onSpeaker },
          { label: "Camera", kind: "videoinput", value: camera, change: (id: string) => { setCamera(id); void connectCamera(id); } },
        ].map(({ label, kind, value, change }) => <label key={kind}>
          <span>{label}</span>
          <select className={styles.control} value={value} onChange={event => change(event.target.value)}>
            <option value="">Default {label.toLowerCase()}</option>
            {devices.filter(device => device.kind === kind && device.deviceId && device.deviceId !== "default")
              .map(device => <option key={device.deviceId} value={device.deviceId}>{device.label || label}</option>)}
          </select>
        </label>)}
      </div>
      <div className={ui.actions}>
        <button type="button" className={styles.secondary} disabled={mic.state === "recording" || mic.state === "checking"} onClick={() => void testMicrophone()}>
          <Mic size={16} aria-hidden />{mic.state === "recording" ? "Listening…" : mic.state === "checking" ? "Checking…" : "Test microphone"}
        </button>
        <button type="button" className={styles.secondary} onClick={() => void testSound()}>
          <Volume2 size={16} aria-hidden />Play test sound
        </button>
        <button type="button" className={styles.secondary} disabled={cameraBusy} onClick={async () => {
          setNotice("");
          await connectCamera(camera);
          await updateDevices();
        }}><RotateCcw size={16} aria-hidden />{cameraBusy ? "Connecting…" : "Restart devices"}</button>
      </div>
      {notice && <p role="status">{notice}</p>}
    </section>
    <section className={ui.panel} aria-label="Interview readiness">
      <div className={ui.panelInner}><Tabs labels={["Setup checks (6)", "About assessment"]} selected={tab} onSelect={setTab} name="Interview preparation" /></div>
      {tab === "Setup checks (6)" ? <>
        <div className={ui.progress}>
          <div className={ui.questionProgress}>
            <strong>{passed} of {checks.length} checks complete</strong>
            <span className={styles.hint}>Required checks must pass before you can start</span>
          </div>
          <progress aria-label="Setup checks complete" max={checks.length} value={passed} />
        </div>
        <ul className={ui.checks}>{checks.map(({ name, description, status, label }) => <li key={name}>
          {status === "passed" ? <CircleCheck size={19} color="#167240" aria-hidden />
            : status === "warning" ? <CircleAlert size={19} color="#b26a00" aria-hidden />
            : <CircleDashed size={19} color="#817d8b" aria-hidden />}
          <div>
            <strong>{name}</strong>
            <p className={styles.hint}>{description}</p>
            {name === "Working microphone" && mic.state !== "passed" && <div className={ui.phrase}>
              <p>&ldquo;{PHRASE}&rdquo;</p>
              {mic.state === "recording" ? <p role="status">Listening… read the phrase now.</p>
                : mic.heard ? <p className={styles.hint}>We heard: &ldquo;{mic.heard}&rdquo;</p> : null}
              <button type="button" className={styles.secondary} disabled={mic.state === "recording" || mic.state === "checking"} onClick={() => void testMicrophone()}>
                {mic.state === "recording" ? "Listening…" : mic.state === "checking" ? "Checking…" : "Test microphone"}
              </button>
            </div>}
          </div>
          <Badge tone={status === "passed" ? "green" : status === "warning" ? "amber" : "muted"}>
            {label ?? (status === "passed" ? "Passed" : status === "warning" ? "Needs attention" : "Pending")}
          </Badge>
        </li>)}</ul>
      </> : <div className={ui.panelInner}>
        <h2>About the assessment</h2>
        <p>Kome, the AI interviewer, asks six questions in order and may ask up to two follow-ups when an answer needs more detail. When you finish an answer, simply stop talking; Kome moves on.</p>
        <p>Keep your face in the camera frame throughout. If your face leaves the frame, another person appears, or you look away for a while, you will see a warning. A third warning ends the interview.</p>
        <p>Every applicant is assessed against the same criteria, then reviewed by the ProductPointers team.</p>
      </div>}
      <div className={ui.panelInner}>
        <label className={styles.option}><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
          I understand that this interview is conducted by AI and that my responses will be assessed and reviewed by the ProductPointers team.
        </label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="button" className={styles.primary} disabled={!ready || starting || cameraBusy} onClick={onStart}>
          {starting ? "Starting interview…" : "Start interview"}
        </button>
        <p className={styles.hint}>Complete every check and confirm both statements to begin.</p>
      </div>
    </section>
  </div>;
}
