"use client";

import { pourPint } from "@/components/chaos/ChaosLayer";
import { toast } from "@/components/chaos/eggs";

export function PourButton({ label, message }: { label: string; message: string }) {
  return (
    <button
      type="button"
      className="chaos-button pour-button"
      onClick={() => {
        pourPint();
        toast(message);
      }}
    >
      {label}
    </button>
  );
}
