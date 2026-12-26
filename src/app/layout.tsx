import "./globals.css";
import "./workspace.css";
export const metadata = {
  title: "PlyPilot | Cutting workspace",
  description: "Capture plywood cutting requirements by voice or text.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
