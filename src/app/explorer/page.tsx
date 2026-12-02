import type { Metadata } from "next";
import { ExplorerView } from "@/components/views/explorer-view";

export const metadata: Metadata = {
  title: "Post Explorer & Validasi Manual",
};

export default function ExplorerPage() {
  return <ExplorerView />;
}
