import type { Metadata } from "next";
import { ModelView } from "@/components/views/model-view";

export const metadata: Metadata = {
  title: "Evaluasi Model & Skalabilitas Spark",
};

export default function ModelPage() {
  return <ModelView />;
}
