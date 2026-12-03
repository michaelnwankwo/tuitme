import type { Metadata } from "next";
import { TuitMeApp } from "@/components/tuitme-app";

export const metadata: Metadata = {
  title: "TuitMe — Matric-verified peer tutoring",
  description: "Meet verified course-mates, match by subject, and join a Study Hall that starts fresh every Monday."
};

export default function IntroPage() {
  return <TuitMeApp forceIntro />;
}
