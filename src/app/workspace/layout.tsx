import type { Metadata } from "next";
import "../workspace.css";
import "../review.css";
import "../print.css";

export const metadata: Metadata = {
  title: "PlyPilot | Cutting workspace",
  description: "Review measurements, plywood layouts and purchase estimates.",
};

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
