"use client";

import React from "react";
import { useAttempt } from "./useAttempt";
import type { QuestionData } from "@/lib/quiz";
import { ChevronRight, Trophy, Sparkles, PartyPopper } from "lucide-react";

const QuizCard = ({
  quizId,
  preview,
}: {
  quizId: string;
  preview?: QuestionData[];
}) => {
  const {
    state,
    busy,
    error,
    seconds,
    choice: selectedAns,
    choose: handleClick,
    request,
  } = useAttempt(quizId, preview);
  const button =
    "rounded-lg bg-[#30323c] text-white px-4 py-2 text-sm disabled:opacity-50";
  const alert = error && (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  );
  if (!state)
    return (
      <div>
        {alert}
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={() => request(null, true)}
        >
          {busy ? "Starting…" : "Start or resume quiz"}
        </button>
      </div>
    );
  const { prompts: data, answers, review } = state;
  const index = answers.length;
  const question = data[index];
  const lock = selectedAns !== null;
  const progress = (100 * (index + Number(lock))) / data.length;
  const count = review?.score ?? 0;
  const missed =
    review?.keys.flatMap((key, i) => (answers[i] === key ? [] : [i])) ?? [];
  const getOptionStyle = (i: number) =>
    i === selectedAns
      ? "bg-[#f0eef6] border-[#8279a9]"
      : "border-[#e8e8e5] bg-[#fafaf8] hover:bg-[#f4f2f9]";
  const percentage =
    data.length > 0 ? Math.round((count / data.length) * 100) : 0;

  if (review) {
    return (
      <div className="py-4 space-y-6 text-center">
        {/* Celebration Header */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#f0eef6] to-[#e4dff4] flex items-center justify-center shadow-xs">
            <Trophy className="w-8 h-8 text-[#8279a9]" />
          </div>
        </div>

        <div>
          <h3 className="font-display text-xl font-extrabold text-[#2f313c]">
            Quiz Completed!
          </h3>
          <p role="status" className="text-xs text-[#82838c] mt-1">
            {preview ? "Preview only • Score not saved" : "Score saved"}
          </p>
        </div>

        {/* Score Display */}
        <div className="mx-auto w-40 h-40 rounded-full border-[6px] border-[#eeeeec] flex items-center justify-center relative">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(${
                percentage >= 80
                  ? "#81b98c"
                  : percentage >= 50
                    ? "#c4a96a"
                    : "#e87171"
              } ${percentage * 3.6}deg, #eeeeec ${percentage * 3.6}deg)`,
              mask: "radial-gradient(farthest-side, transparent calc(100% - 6px), #fff calc(100% - 6px))",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 6px), #fff calc(100% - 6px))",
            }}
          />
          <div className="text-center relative z-10">
            <p className="font-display text-3xl font-extrabold text-[#2f313c]">
              {count}
              <span className="text-base text-[#8e909a] font-bold">
                /{data.length}
              </span>
            </p>
            <p className="text-[10px] text-[#8e909a] font-medium mt-0.5">
              {percentage}% correct
            </p>
          </div>
        </div>

        {/* Performance Badge */}
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            percentage >= 80
              ? "bg-[#edf3ee] text-[#52745a]"
              : percentage >= 50
                ? "bg-[#f7f3eb] text-[#8b7d62]"
                : "bg-red-50 text-red-600"
          }`}
        >
          {percentage >= 80 ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Excellent Performance!</span>
            </>
          ) : percentage >= 50 ? (
            <>
              <PartyPopper className="w-3.5 h-3.5" />
              <span>Good Effort!</span>
            </>
          ) : (
            <span>Keep Practicing!</span>
          )}
        </div>

        {alert}
        {state.remaining > 0 && (
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => request(null, true)}
          >
            Retake ({state.remaining} left)
          </button>
        )}
        {review.explanations.some(Boolean) && (
          <details className="text-left text-sm">
            <summary>Answer explanations</summary>
            {review.explanations.map(
              (v, i) =>
                v && (
                  <div key={i} className="mt-3">
                    <strong>
                      {i + 1}. {data[i].question}
                    </strong>
                    <p>
                      {data[i].options[review.keys[i]]} — {v}
                    </p>
                  </div>
                ),
            )}
          </details>
        )}
        {missed.length > 0 && (
          <details className="rounded-2xl border border-[#e8e8e5] bg-[#faf9fc] p-4 text-left text-sm">
            <summary className="cursor-pointer font-semibold text-[#353640]">
              Review missed questions ({missed.length})
            </summary>
            <ul className="mt-3 space-y-4 break-words">
              {missed.map((i) => {
                const { question, options } = data[i];
                return (
                  <li key={i}>
                    <p className="font-semibold">
                      {i + 1}. {question}
                    </p>
                    <p className="mt-1 text-[#666874]">
                      Your answer: {options[answers[i]] ?? "Unanswered"}
                    </p>
                    <p className="text-[#386443]">
                      Correct answer: {options[review.keys[i]]}
                    </p>
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {alert}
      {seconds !== null && (
        <p role="timer" className="text-sm">
          Time left: {Math.floor(seconds / 60)}:
          {String(seconds % 60).padStart(2, "0")}
        </p>
      )}
      {/* Progress Header */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#8e909a]">
          Question {index + 1} of {data.length}
        </span>
        <span className="text-[11px] font-semibold text-[#8279a9]">
          {Math.round(progress)}% answered
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-[#eeeeec] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#8279a9] to-[#a89fd0] rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question Text */}
      <div className="pt-2">
        <h2 className="font-display text-base sm:text-[17px] font-bold text-[#2f313c] leading-relaxed">
          {question.question}
        </h2>
      </div>

      {/* Options Grid */}
      <div className="space-y-2.5">
        {question.options.map((option: string, optIndex: number) => {
          const letter = String.fromCharCode(65 + optIndex);
          return (
            <button
              key={optIndex}
              type="button"
              disabled={busy || seconds === 0}
              onClick={() => handleClick(optIndex)}
              className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all duration-200 ${getOptionStyle(
                optIndex,
              )} ${busy ? "cursor-default" : ""}`}
            >
              {/* Letter badge */}
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition ${
                  selectedAns === optIndex
                    ? "bg-[#8279a9] text-white"
                    : "bg-[#eeeeec] text-[#8e909a]"
                }`}
              >
                {letter}
              </span>

              {/* Option text */}
              <span className="flex-1 text-xs sm:text-sm font-medium text-[#3a3c48]">
                {option}
              </span>
            </button>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="pt-3 flex items-center justify-between">
        <span className="text-[11px] text-[#8e909a]">
          {answers.length} submitted
        </span>

        <button
          type="button"
          onClick={() => request(selectedAns)}
          disabled={busy || (!lock && seconds !== 0)}
          className={`h-10 px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition shadow-xs ${
            lock
              ? "bg-[#30323c] hover:bg-[#41434e] text-white"
              : "bg-[#eeeeec] text-[#a6a7b0] cursor-not-allowed"
          }`}
        >
          <span>
            {busy
              ? "Saving…"
              : seconds === 0
                ? "Submit"
                : index === data.length - 1
                  ? "Finish"
                  : "Next"}
          </span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default QuizCard;
