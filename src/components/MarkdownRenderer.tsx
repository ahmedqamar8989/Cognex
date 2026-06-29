import React, { useState } from 'react';
import { Copy, Check, Code as CodeIcon } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Simple yet highly robust client-side parser for code blocks, bold text, headers, lists, and paragraphs.
  const parseContent = (text: string) => {
    // Split by triple backticks for code blocks
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        // Extract language and code
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match ? match[1] : 'code';
        const codeContent = match ? match[2] : part.slice(3, -3);

        return <CodeBlock key={index} language={language} code={codeContent} />;
      }

      // Inline formatting
      return <TextBlock key={index} text={part} />;
    });
  };

  return <div className="space-y-3 font-sans text-gray-200 leading-relaxed text-[14px]">{parseContent(content)}</div>;
}

interface CodeBlockProps {
  key?: any;
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-gray-800 bg-[#090d16] shadow-xl font-mono text-xs">
      <div className="flex items-center justify-between px-4 py-2 bg-[#0d1324] border-b border-gray-800/80 text-gray-400">
        <span className="flex items-center space-x-1.5 font-medium text-[11px] uppercase tracking-wider text-indigo-400">
          <CodeIcon className="h-3.5 w-3.5" />
          <span>{language || 'code'}</span>
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 text-[11px] hover:text-white transition-colors bg-[#141b30] hover:bg-indigo-600/20 px-2 py-1 rounded border border-gray-800"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-gray-300 leading-normal scrollbar-thin">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface TextBlockProps {
  key?: any;
  text: string;
}

function TextBlock({ text }: TextBlockProps) {
  if (!text) return null;

  // Process line by line to handle lists, headers, etc.
  const lines = text.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // Headers
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold font-display text-white tracking-wide mt-4 mb-2 flex items-center">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 mr-2"></span>
              {renderInlineStyles(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-base font-bold font-display text-white tracking-tight mt-5 mb-2 border-b border-gray-800/50 pb-1">
              {renderInlineStyles(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={idx} className="text-lg font-bold font-display text-indigo-400 tracking-tight mt-6 mb-3">
              {renderInlineStyles(trimmed.slice(2))}
            </h2>
          );
        }

        // Bullet Points
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start space-x-2.5 my-1.5 pl-2">
              <span className="text-indigo-500 mt-1.5 text-xs select-none">•</span>
              <p className="flex-1 text-gray-300 text-[13.5px] leading-relaxed">
                {renderInlineStyles(trimmed.slice(2))}
              </p>
            </div>
          );
        }

        // Numbered Lists
        const numMatch = trimmed.match(/^(\d+)\.\s(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start space-x-2 my-1.5 pl-2">
              <span className="font-mono text-indigo-400 font-bold text-xs mt-1 select-none">{numMatch[1]}.</span>
              <p className="flex-1 text-gray-300 text-[13.5px] leading-relaxed">
                {renderInlineStyles(numMatch[2])}
              </p>
            </div>
          );
        }

        // Standard Paragraph
        if (trimmed === '') {
          return <div key={idx} className="h-1" />;
        }

        return (
          <p key={idx} className="text-gray-300 text-[13.5px] leading-relaxed">
            {renderInlineStyles(line)}
          </p>
        );
      })}
    </div>
  );
}

// Function to parse inline bold (**text**), code (`code`), and link notation
function renderInlineStyles(text: string) {
  // Regex match for bold markdown: **text**
  const boldRegex = /\*\*([\s\S]*?)\*\*/g;
  const codeRegex = /`([^`]+)`/g;

  // Split and replace to create elements
  let parts: (string | React.ReactNode)[] = [text];

  // Process bold blocks
  let tempParts: (string | React.ReactNode)[] = [];
  for (const part of parts) {
    if (typeof part === 'string') {
      const splitBold = part.split(boldRegex);
      splitBold.forEach((subPart, i) => {
        if (i % 2 === 1) {
          tempParts.push(<strong key={`bold-${i}`} className="font-bold text-white text-indigo-100">{subPart}</strong>);
        } else {
          tempParts.push(subPart);
        }
      });
    } else {
      tempParts.push(part);
    }
  }
  parts = tempParts;

  // Process inline code blocks
  tempParts = [];
  for (const part of parts) {
    if (typeof part === 'string') {
      const splitCode = part.split(codeRegex);
      splitCode.forEach((subPart, i) => {
        if (i % 2 === 1) {
          tempParts.push(
            <code key={`code-${i}`} className="px-1.5 py-0.5 bg-[#141b30] border border-gray-800 text-indigo-400 rounded text-xs font-mono font-medium">
              {subPart}
            </code>
          );
        } else {
          tempParts.push(subPart);
        }
      });
    } else {
      tempParts.push(part);
    }
  }
  parts = tempParts;

  return <>{parts}</>;
}
