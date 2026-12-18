import { permanentRedirect } from "next/navigation";

export default function LegacyApplicationPage() {
  permanentRedirect("/mastery/apply");
}
