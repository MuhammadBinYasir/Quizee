"use client";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { duplicateQuiz } from "@/lib/action/quiz.action";

export function QuizTools({
  id,
  path,
  visible,
}: {
  id: string;
  path: string;
  visible: boolean;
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
  return (
    <div className="mt-3 text-xs text-[#665c90]">
      <button type="button" disabled={pending} onClick={copy}>
        {pending ? "Copying…" : "Duplicate"}
      </button>
      {visible && (
        <button
          type="button"
          className="ml-4"
          aria-expanded={!!url}
          onClick={() => setUrl(url ? "" : window.location.origin + path)}
        >
          QR code
        </button>
      )}
      {url && (
        <a className="block w-fit" href={url}>
          <QRCodeSVG value={url} size={160} marginSize={4} title="Open quiz" />
        </a>
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
