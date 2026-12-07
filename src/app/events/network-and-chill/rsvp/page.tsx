import type { Metadata } from "next";
import RsvpForm from "./RsvpForm";

export const metadata: Metadata = {
  title: "Network & Chill — Free RSVP",
  description: "ProductPointers alumni and community members attend NETWORK & CHILL for free. Confirm your attendance here.",
  robots: { index: false, follow: false },
};

export default function RsvpPage() {
  return <RsvpForm />;
}
