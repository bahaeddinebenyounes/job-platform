"use client";

import { useEffect, useState } from "react";
import { markUpdatesSeenAction } from "./actions";

export function MarkSeen({ unread }: { unread: boolean }) {
  useEffect(() => {
    if (unread) void markUpdatesSeenAction();
  }, [unread]);
  return null;
}

// Reste affiché pendant la visite, même après le marquage "lu"
export function NewTag({ unread }: { unread: boolean }) {
  const [show] = useState(unread);
  return show ? <span className="ml-2 rounded-full bg-red-600 px-2 text-[10px] text-white">New</span> : null;
}