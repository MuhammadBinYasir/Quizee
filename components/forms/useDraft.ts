import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import type { Rules, QuestionData } from "@/lib/quiz";

const partial = z.object({
  title: z.string(),
  desc: z.string(),
  category: z.string(),
  visibility: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      ans: z.string(),
      explanation: z.string().optional(),
    }),
  ),
  rules: z.object({
    minutes: z.number(),
    maxAttempts: z.number(),
    shuffle: z.boolean(),
    opens: z.string().datetime().nullable(),
    closes: z.string().datetime().nullable(),
  }),
});
type Draft = {
  title: string;
  desc: string;
  category: string;
  visibility: string;
  questions: QuestionData[];
  rules: Rules;
};
export function useDraft(key: string, current: Draft) {
  const value = JSON.stringify(current);
  const initial = useRef(value);
  const [saved, setSaved] = useState<Draft>();
  const [status, setStatus] = useState("");
  const done = useRef(false);
  const changed = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setSaved(partial.parse(JSON.parse(raw)));
    } catch {
      setStatus("Local draft unavailable.");
    }
  }, [key]);
  useEffect(() => {
    if (done.current || saved) return;
    if (value === initial.current) {
      if (changed.current) {
        clear();
        setStatus("");
        changed.current = false;
      }
      return;
    }
    changed.current = true;
    try {
      localStorage.setItem(key, value);
      setStatus("Draft saved on this device.");
    } catch {
      setStatus("Could not save this draft locally.");
    }
  }, [key, value, saved]);
  function clear(final = false) {
    done.current = final;
    try {
      localStorage.removeItem(key);
    } catch {
      setStatus("Could not clear local draft.");
    }
    setSaved(undefined);
  }
  return { saved, clear, status };
}
