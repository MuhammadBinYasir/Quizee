import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "@/lib/action/play";
import { grade, type PlayState, type QuestionData } from "@/lib/quiz";

export function useAttempt(quizId: string, preview?: QuestionData[]) {
  const [state, setState] = useState<PlayState | undefined>(
    preview
      ? {
          prompts: preview,
          token: "preview",
          answers: [],
          now: 0,
          deadline: null,
          remaining: 0,
        }
      : undefined,
  );
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const clockEnd = useRef(0);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState<number | null>(null);
  const [choice, choose] = useState<number | null>(null);
  const request = useCallback(
    async (answer: number | null, start = false) => {
      if (pending.current) return;
      pending.current = true;
      setBusy(true);
      setError("");
      try {
        if (preview && state && answer !== null) {
          const answers = [...state.answers, answer];
          setState({
            ...state,
            answers,
            review:
              answers.length === preview.length
                ? grade(preview, answers)
                : undefined,
          });
        } else {
          const next = await play(
            quizId,
            state && !start
              ? { token: state.token, index: state.answers.length, answer }
              : undefined,
          );
          if ("error" in next) {
            setError(next.error);
            return;
          }
          clockEnd.current = next.deadline
            ? performance.now() + next.deadline - next.now
            : 0;
          setState(next);
        }
        choose(null);
      } catch {
        setError("Could not save your progress. Try again.");
      } finally {
        pending.current = false;
        setBusy(false);
      }
    },
    [state, preview, quizId],
  );
  useEffect(() => {
    if (!state?.deadline || state.review) {
      setSeconds(null);
      return;
    }
    const end = clockEnd.current;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setSeconds(left);
      if (!left && !pending.current && !error) void request(null);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [state, request, error]);
  return { state, busy, error, seconds, choice, choose, request };
}
