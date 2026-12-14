"use client";
import { QuizDialog } from "@/components/reusable/QuizDialog";
import Link from "next/link";
import { QrCode, Copy, ArrowRight, Pencil, Link2, Check } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { duplicateQuiz } from "@/lib/action/quiz.action";

export function QuizTools({
  id,
  path,
  visible,
  title,
}: {
  id: string;
  path: string;
  visible: boolean;
  title: string;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  async function copy() {
    setPending(true);
    try {
      if (!(await duplicateQuiz(id))) throw new Error();
      setNotice("Private copy created.");
      router.refresh();
    } catch {
      setNotice("Could not copy quiz.");
    } finally {
      setPending(false);
    }
  }
  const [copied, setCopied] = useState(false);
  const action =
    "flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#f6f5f8] text-[#575568] hover:bg-[#ece9f5] transition-colors";
  return (
    <div className="mt-4 border-t border-[#eeeeeb] pt-3 text-xs font-medium">
      <div className="grid grid-cols-2 gap-2">
        <Link className={action} href={`/dashboard/edit/${id}`}>
          <Pencil size={14} />
          Edit
        </Link>
        <button
          className={action}
          type="button"
          disabled={pending}
          onClick={copy}
        >
          <Copy size={14} />
          {pending ? "Copying…" : "Duplicate"}
        </button>
        {visible && (
          <>
            <button
              type="button"
              className={action}
              aria-haspopup="dialog"
              onClick={() => {
                setCopied(false);
                setUrl(window.location.origin + path);
              }}
            >
              <QrCode size={16} />
              QR code
            </button>
            <Link
              href={path}
              className="flex items-center justify-center rounded-lg gap-2 bg-[#30323c] text-white hover:bg-[#41434e]"
            >
              <span>Take</span>
              <ArrowRight size={15} />
            </Link>
          </>
        )}
      </div>
      {notice && (
        <p role="status" className="mt-2 text-[#665c90]">
          {notice}
        </p>
      )}
      {url && (
        <QuizDialog
          title={title}
          subtitle="Share quiz"
          close={() => setUrl("")}
          label="Close sharing"
        >
          <a
            href={url}
            className="mx-auto block w-fit overflow-hidden rounded-2xl border border-[#e4e1eb]"
          >
            <QRCodeSVG
              value={url}
              size={216}
              marginSize={4}
              title="Open quiz"
            />
          </a>
          <p className="my-4 text-center text-sm text-[#666874]">
            Scan to open this quiz or share the link below.
          </p>
          <div className="flex items-center rounded-xl border bg-[#fafaf8] p-1.5 gap-2">
            <input
              aria-label="Quiz link"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
              className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-sm"
            />
            <button
              type="button"
              className="inline-flex items-center gap-2 bg-[#30323c] text-white rounded-lg px-3 py-2.5 text-xs"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                } catch {
                  document
                    .querySelector<HTMLInputElement>(
                      'input[aria-label="Quiz link"]',
                    )
                    ?.select();
                }
              }}
            >
              {copied ? <Check size={15} /> : <Link2 size={15} />}{" "}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </QuizDialog>
      )}
    </div>
  );
}
