import type { Metadata } from "next";
import { PitchDeck } from "@/components/pitch-deck";

export const metadata: Metadata = {
  title: "TuitMe — Pitch",
  description: "A five-slide look at TuitMe's verified campus peer-learning loop.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true
    }
  }
};

export default function PitchPage() {
  return <PitchDeck />;
}
