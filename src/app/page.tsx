import type { Metadata } from "next";
import Landing from "@/components/Landing";
import "./landing.css";

const title = "PlyPilot | Plywood cutting plans";
const description =
  "Turn spoken measurements into plywood cutting plans, reuse offcuts and compare purchase estimates.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
};

export default function Home() {
  return <Landing />;
}
