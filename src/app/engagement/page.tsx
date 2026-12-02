import type { Metadata } from "next";
import { EngagementView } from "@/components/views/engagement-view";

export const metadata: Metadata = {
  title: "Engagement & Korelasi Statistik",
};

export default function EngagementPage() {
  return <EngagementView />;
}
