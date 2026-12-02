import type { Metadata } from "next";
import { TrendsView } from "@/components/views/trends-view";

export const metadata: Metadata = {
  title: "Tren Sentimen & Topik",
};

export default function TrendsPage() {
  return <TrendsView />;
}
