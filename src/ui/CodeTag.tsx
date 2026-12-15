import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface Props {
  enabled: boolean;
  label: string;
  path: string;
  position?: 'tl' | 'tr' | 'bl' | 'br' | 'center';
}

export const CodeTag: React.FC<Props> = ({
  enabled,
  label,
  path,
  position = 'tl',
}) => {
  const [copied, setCopied] = useState(false);

  if (!enabled) return null;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const text = `[${label}] ${path}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      className={`code-overlay-tag pos-${position} ${copied ? 'copied' : ''}`}
      onClick={(e) => void handleCopy(e)}
      title={`點擊複製：${path}`}
    >
      {copied ? <Check size={10} /> : <Copy size={10} />}
      <span>{copied ? '已複製' : path}</span>
    </button>
  );
};
