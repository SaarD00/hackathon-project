import type { Metadata } from "next";
import "../app/landing.css";
import LandingPage from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "Drawply — The Infinity Canvas for Product Teams",
  description:
    "Design visually, generate production-ready code instantly. Drawply bridges the gap between layout and code with zero friction.",
};

export default function Home() {
  return <LandingPage />;
}
