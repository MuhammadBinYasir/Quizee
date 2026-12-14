import {
  ChevronDown,
  Timer,
  Repeat2,
  Shuffle,
  CalendarDays,
  SlidersHorizontal,
} from "lucide-react";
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
    "mt-2 min-w-0 w-full rounded-xl border border-[#dedee2] bg-white px-3 py-2.5 text-sm font-normal text-[#33353f] outline-none focus:border-[#8279a9] focus:ring-2 focus:ring-[#8279a9]/15";
  const icon = "text-[#8279a9] size-4";
  return (
    <section
      aria-label="Attempt settings"
      className="rounded-2xl border border-[#e4e1eb] bg-[#faf9fc] text-xs text-[#525460]"
    >
      <div className="flex items-center gap-2.5 px-4 py-4 sm:px-5">
        <SlidersHorizontal className={icon} />
        <h3 className="font-display text-sm font-bold text-[#353640]">
          Attempt settings
        </h3>
      </div>
      <div className="grid min-w-0 gap-4 px-4 sm:grid-cols-2 sm:px-5">
        <label className="min-w-0 font-semibold">
          <span className="flex items-center gap-2">
            <Timer className={icon} />
            Time limit
          </span>
          <span className="relative block">
            <input
              className={field + " pr-20"}
              required
              min={0}
              max={240}
              type="number"
              value={rules.minutes}
              onChange={(e) =>
                change({ ...rules, minutes: Number(e.target.value) })
              }
            />
            <span className="absolute bottom-3 right-4 text-[#707180] font-normal pointer-events-none">
              minutes
            </span>
          </span>
          <span className="mt-1.5 block text-[#747582] font-normal">
            Use 0 for an untimed quiz.
          </span>
        </label>
        <label className="min-w-0 font-semibold">
          <span className="flex items-center gap-2">
            <Repeat2 className={icon} />
            Attempts per person
          </span>
          <select
            className={field}
            value={rules.maxAttempts}
            onChange={(e) =>
              change({ ...rules, maxAttempts: Number(e.target.value) })
            }
          >
            {Array.from({ length: 20 }, (_, i) => (
              <option value={i + 1} key={i}>
                {i + 1} {i ? "attempts" : "attempt"}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block font-normal text-[#747582]">
            Includes the first attempt.
          </span>
        </label>
      </div>
      <label className="m-4 flex cursor-pointer items-center gap-2.5 sm:mx-5 font-medium">
        <Shuffle className={icon} />
        Shuffle questions for each attempt
        <input
          type="checkbox"
          role="switch"
          checked={rules.shuffle}
          onChange={(e) => change({ ...rules, shuffle: e.target.checked })}
          className="ml-auto h-6 w-11 shrink-0 appearance-none rounded-full bg-[#d8d8de] p-1 checked:bg-[#8279a9] before:block before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow-sm before:transition-transform checked:before:translate-x-5 cursor-pointer"
        />
      </label>
      <details
        className="group border-t border-[#e4e1eb] px-4 sm:px-5"
        open={!!(rules.opens || rules.closes)}
      >
        <summary className="flex cursor-pointer list-none items-center gap-2 py-4 font-semibold">
          <CalendarDays className={icon} />
          Availability
          <span className="ml-auto font-normal text-[#665c90]">
            {rules.opens || rules.closes ? "Scheduled" : "Always open"}
          </span>
          <ChevronDown className={icon + " group-open:rotate-180"} />
        </summary>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["opens", "closes"] as const).map((key) => (
            <label className="min-w-0 font-semibold" key={key}>
              {key === "opens" ? "Opens" : "Closes"}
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
        </div>
        <p className="py-3 text-[#666874]">
          Times use your local time zone. Leave either field blank for no limit.
        </p>
      </details>
    </section>
  );
}
