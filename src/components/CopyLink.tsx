"use client";

import { useState } from "react";
import { publicUrl } from "@/lib/base-path";

/**
 * Mostra a URL pública completa (domínio + basePath + path) com um botão
 * de copiar — pra líder mandar o link da escala já pronto pra colar.
 */
export function CopyLink({ path, label }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const url = publicUrl(path);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard indisponível — o usuário copia manualmente */
    }
  }

  return (
    <span className="inline-flex items-center gap-2 flex-wrap">
      {label && <span className="text-stone-500">{label}</span>}
      <code className="bg-stone-100 px-1.5 py-0.5 rounded break-all">{url}</code>
      <button
        type="button"
        onClick={copy}
        className="text-xs font-semibold text-stone-700 hover:text-stone-900 underline"
      >
        {copied ? "copiado!" : "copiar"}
      </button>
    </span>
  );
}
