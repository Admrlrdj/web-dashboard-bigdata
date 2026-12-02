import type { Metadata } from "next";
import { OverviewView } from "@/components/views/overview-view";

export const metadata: Metadata = {
  title: {
    absolute: "Overview Korpus · Reddit AI Analytics K6",
  },
};

export default function HomePage() {
  return <OverviewView />;
}
