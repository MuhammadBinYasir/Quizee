"use client";
import { useEffect, useRef, useId, type ReactNode } from "react";
import { X } from "lucide-react";

export function QuizDialog({
  title,
  subtitle,
  close,
  children,
  label,
}: {
  title: string;
  subtitle: string;
  close: () => void;
  children: ReactNode;
  label: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      onCancel={close}
      className="m-auto w-[min(32rem,92vw)] max-h-[88dvh] rounded-3xl bg-white text-[#30323c] shadow-xl backdrop:bg-[#292b35]/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 sticky top-0 z-10 bg-white px-5 py-4 border-b border-[#eeeeeb]">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#70618d]">{subtitle}</p>
          <h2
            id={heading}
            className="font-display font-bold text-lg break-words"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          className="rounded-full bg-[#f5f4f7] p-2 hover:bg-[#ebe8f4]"
          onClick={close}
        >
          <X size={18} />
          <span className="sr-only">{label}</span>
        </button>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
