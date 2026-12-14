import type { Rules } from "@/lib/quiz";

function local(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function QuizRules({
  rules,
  change,
}: {
  rules: Rules;
  change: (value: Rules) => void;
}) {
  const field =
    "mt-1 w-full rounded-lg border border-[#dedee2] bg-[#fafaf8] p-2";
  return (
    <fieldset className="grid gap-3 text-xs sm:grid-cols-2">
      <legend className="mb-3 font-semibold">Attempt settings</legend>
      <label>
        Minutes (0 for untimed)
        <input
          className={field}
          type="number"
          required
          min={0}
          max={240}
          value={rules.minutes}
          onChange={(e) =>
            change({ ...rules, minutes: Number(e.target.value) })
          }
        />
      </label>
      <label>
        Total attempts per person
        <input
          className={field}
          required
          type="number"
          min={1}
          max={20}
          value={rules.maxAttempts}
          onChange={(e) =>
            change({ ...rules, maxAttempts: Number(e.target.value) })
          }
        />
      </label>
      {(["opens", "closes"] as const).map((key) => (
        <label key={key}>
          {key === "opens" ? "Opens" : "Closes"} (local time)
          <input
            className={field}
            type="datetime-local"
            value={local(rules[key])}
            onChange={(e) =>
              change({
                ...rules,
                [key]: e.target.value
                  ? new Date(e.target.value).toISOString()
                  : null,
              })
            }
          />
        </label>
      ))}
      <label>
        <input
          type="checkbox"
          checked={rules.shuffle}
          onChange={(e) => change({ ...rules, shuffle: e.target.checked })}
        />{" "}
        Shuffle questions for each attempt
      </label>
    </fieldset>
  );
}
