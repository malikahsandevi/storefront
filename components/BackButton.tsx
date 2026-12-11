"use client";

import { useRouter } from "next/navigation";
import { IconArrow } from "@/components/icons";

/** Back button for policy/information pages: returns to the
 *  previous page, or home when there is no history to go back to. */
export default function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push("/");
      }}
      className="acct-pill-btn"
    >
      <span style={{ display: "inline-flex", transform: "scaleX(-1)" }}>
        <IconArrow className="h-4 w-4" />
      </span>
      Back
    </button>
  );
}
