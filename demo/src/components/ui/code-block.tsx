import { useState, type ReactNode } from "react";

export type CodeBlockProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlock({ children, className = "" }: CodeBlockProps) {
  return (
    <div
      data-slot="code-block"
      className={`overflow-hidden rounded-xl border border-(--rtw-border) bg-(--rtw-surface) text-(--rtw-text) ${className}`}
    >
      {children}
    </div>
  );
}

export type CodeBlockHeaderProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlockHeader({ children, className = "" }: CodeBlockHeaderProps) {
  return (
    <div
      data-slot="code-block-header"
      className={`flex shrink-0 items-center justify-between gap-3 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2 ${className}`}
    >
      {children}
    </div>
  );
}

export type CodeBlockTitleProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlockTitle({ children, className = "" }: CodeBlockTitleProps) {
  return (
    <div
      data-slot="code-block-title"
      className={`flex items-center gap-2 font-mono text-xs font-medium text-(--rtw-text-muted) ${className}`}
    >
      {children}
    </div>
  );
}

export type CodeBlockActionsProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlockActions({ children, className = "" }: CodeBlockActionsProps) {
  return (
    <div data-slot="code-block-actions" className={`flex items-center gap-1.5 ${className}`}>
      {children}
    </div>
  );
}

export type CodeBlockCopyButtonProps = {
  value: string;
  className?: string;
  onCopy?: () => void;
};

export function CodeBlockCopyButton({
  value,
  className = "",
  onCopy,
}: CodeBlockCopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopy?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      data-slot="code-block-copy-button"
      onClick={handleCopy}
      disabled={!value}
      aria-label={copied ? "Copied code" : "Copy code"}
      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-(--rtw-border) bg-(--rtw-surface) px-2.5 text-xs font-medium text-(--rtw-text) transition-colors hover:border-(--rtw-border-strong) hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong) disabled:opacity-50 ${className}`}
    >
      {copied ? (
        <>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 text-(--rtw-accent)"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Copied</span>
        </>
      ) : (
        <>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

const TOKEN_PATTERN =
  /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:import|from|export|type|const|let|var|function|return|if|else|true|false|null|undefined|as|new)\b|\b[A-Z][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/gm;

const KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "type",
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "true",
  "false",
  "null",
  "undefined",
  "as",
  "new",
]);

function highlightLine(line: string): ReactNode {
  if (!line) return "\u00A0";

  const parts: ReactNode[] = [];
  let lastIndex = 0;
  TOKEN_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_PATTERN.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let tokenClass = "";
    if (token.startsWith("//")) {
      tokenClass = "text-[#78716c] italic";
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith("`")
    ) {
      tokenClass = "text-[#047857] dark:text-[#6ee7b7]";
    } else if (KEYWORDS.has(token)) {
      tokenClass = "text-(--rtw-accent) font-medium";
    } else if (/^\d/.test(token)) {
      tokenClass = "text-[#b45309] dark:text-[#fbbf24]";
    } else if (/^[A-Z]/.test(token)) {
      tokenClass = "text-[#0369a1] dark:text-[#7dd3fc]";
    }

    parts.push(
      tokenClass ? (
        <span key={match.index} className={tokenClass}>
          {token}
        </span>
      ) : (
        token
      ),
    );
    lastIndex = TOKEN_PATTERN.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export type CodeBlockContentProps = {
  children: string;
  showLineNumbers?: boolean;
  className?: string;
};

export function CodeBlockContent({
  children,
  showLineNumbers = true,
  className = "",
}: CodeBlockContentProps) {
  const lines = children.replace(/\n$/, "").split("\n");

  return (
    <div
      data-slot="code-block-content"
      className={`overflow-auto bg-(--rtw-surface-muted) font-mono text-[12.5px] leading-6 text-(--rtw-text-strong) ${className}`}
    >
      <pre className="m-0 min-w-max py-4">
        <code className="grid">
          {lines.map((line, index) => (
            <span
              key={index}
              className="flex px-4 transition-colors hover:bg-(--rtw-surface-hover)/40"
            >
              {showLineNumbers && (
                <span
                  aria-hidden="true"
                  className="mr-5 w-8 shrink-0 select-none text-right text-[11px] tabular-nums text-(--rtw-text-faint)"
                >
                  {index + 1}
                </span>
              )}
              <span className="flex-1 whitespace-pre">{highlightLine(line)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export type CodeBlockFooterProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlockFooter({ children, className = "" }: CodeBlockFooterProps) {
  return (
    <div
      data-slot="code-block-footer"
      className={`flex shrink-0 items-center justify-between border-t border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2 text-xs text-(--rtw-text-subtle) ${className}`}
    >
      {children}
    </div>
  );
}
