import type { Metadata } from "next";
import { OverviewView } from "@/components/views/overview-view";

export const metadata: Metadata = {
  title: {
    absolute: "Command Center · Reddit AI Telemetry K6",
  },
};

export default function HomePage() {
  return <OverviewView />;
}
