"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

export function CopyCaseReply({ reply, caseHref }: { reply: string; caseHref: string }) {
  const [status, setStatus] = useState("");

  async function copy() {
    const link = new URL(caseHref, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(`${reply}\n\nرابط الأدلة ${link}`);
      setStatus("نُسخ الردّ مع رابط الأدلة.");
    } catch {
      setStatus("تعذّر النسخ تلقائيًا. يمكنك تحديد نص الردّ ونسخه.");
    }
  }

  return (
    <div className="case-reply-actions">
      <button type="button" className="case-preview-toggle" onClick={copy}>
        <Copy size={16} aria-hidden="true" />
        نسخ الردّ
      </button>
      <span role="status">{status}</span>
    </div>
  );
}
