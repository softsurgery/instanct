import React from "react";
import type { Metadata } from "next";
import { DemoPhone } from "@/components/demo-phone";

export const metadata: Metadata = {
  title: "Demo",
  description:
    "Try the Instanct mobile app live in your browser inside an interactive phone frame.",
};

export default function DemoPage() {
  return (
    <React.Suspense fallback={null}>
      <DemoPhone />
    </React.Suspense>
  );
}
