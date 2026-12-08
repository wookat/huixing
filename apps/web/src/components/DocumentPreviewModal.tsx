"use client";

import React, { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { Button } from "@/components/ui/button";
import {
  buildStructuredDocument,
  downloadDocumentAsPdf,
  downloadDocumentAsWord,
  type DocumentExportInput,
} from "@/lib/document-export";
import { cn } from "@/lib/cn";

interface DocumentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  exportInput: DocumentExportInput | null;
  onDownloaded?: (format: "docx" | "pdf", title: string) => void;
}

export function DocumentPreviewModal({
  open,
  onClose,
  exportInput,
  onDownloaded,
}: DocumentPreviewModalProps) {
  const [busyFmt, setBusyFmt] = useState<"docx" | "pdf" | null>(null);

  if (!exportInput) return null;
  const model = buildStructuredDocument(exportInput);

  const handleDownload = async (fmt: "docx" | "pdf") => {
    setBusyFmt(fmt);
    try {
      if (fmt === "docx") {
        await downloadDocumentAsWord(exportInput);
      } else {
        await downloadDocumentAsPdf(exportInput);
      }
      onDownloaded?.(fmt, model.docTitle);
    } finally {
      setBusyFmt(null);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title={model.docTitle}
      subtitle="下方为真实 A4 排版预览，可直接下载标准 Word (.docx) 进行微调，或下载 PDF (.pdf) 直接打印/上传。"
      maxWidth={820}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-ink-3">
            标准 OOXML Word (.docx) + 高清 A4 PDF (.pdf)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={busyFmt !== null}
              onClick={() => void handleDownload("docx")}
            >
              {busyFmt === "docx" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              <span>下载 Word (.docx)</span>
            </Button>
            <Button
              size="sm"
              disabled={busyFmt !== null}
              onClick={() => void handleDownload("pdf")}
            >
              {busyFmt === "pdf" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>下载 PDF (.pdf)</span>
            </Button>
          </div>
        </div>
      }
    >
      {/* Crisp A4 Paper Sheet Preview */}
      <div className="rounded-xl border border-line bg-white p-6 text-[#111827] shadow-inner sm:p-8">
        <div className="border-b border-slate-200 pb-4 text-center">
          <h3 className="text-[17px] font-bold tracking-tight text-slate-900">
            {model.docTitle}
          </h3>
          <p className="mt-1 text-[12px] text-slate-500">{model.docSubtitle}</p>
        </div>

        <div className="mt-5 flex flex-col gap-3.5 text-[13px] leading-[1.7] text-slate-800">
          {model.blocks.map((b, idx) => {
            if (b.type === "heading") {
              return (
                <h4 key={idx} className="mt-2 text-[14.5px] font-bold text-slate-900">
                  {b.text}
                </h4>
              );
            }
            if (b.type === "subheading") {
              return (
                <h5 key={idx} className="text-[13.5px] font-semibold text-slate-800">
                  {b.text}
                </h5>
              );
            }
            if (b.type === "divider") {
              return <hr key={idx} className="my-3 border-dashed border-slate-300" />;
            }
            if (b.type === "paragraph") {
              return (
                <p
                  key={idx}
                  className={cn(
                    "whitespace-pre-line",
                    b.align === "right" && "text-right",
                    b.align === "center" && "text-center"
                  )}
                >
                  {b.boldPrefix ? <strong className="font-semibold text-slate-900">{b.boldPrefix}</strong> : null}
                  {b.text}
                </p>
              );
            }
            if (b.type === "bullet") {
              return (
                <div key={idx} className="flex items-start gap-2 pl-2">
                  <span className="mt-0.5 font-bold text-blue-600">•</span>
                  <div className="min-w-0 flex-1">
                    {b.boldPrefix ? <strong className="font-semibold text-slate-900">{b.boldPrefix}</strong> : null}
                    <span>{b.text}</span>
                  </div>
                </div>
              );
            }
            if (b.type === "callout") {
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 border-l-4 border-l-blue-600 bg-slate-50 px-3.5 py-2.5 text-[12.5px]"
                >
                  <div className="font-bold text-slate-900">{b.title}</div>
                  <div className="mt-0.5 text-slate-600">{b.text}</div>
                </div>
              );
            }
            return (
              <div key={idx} className="overflow-x-auto">
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr>
                      {b.headers.map((h, hi) => (
                        <th
                          key={hi}
                          className="border border-slate-300 bg-blue-50/70 px-2.5 py-1.5 text-left font-semibold text-slate-900"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={cn(
                              "border border-slate-300 px-2.5 py-1.5 align-top whitespace-pre-line text-slate-700",
                              ci === 0 && b.headers.length === 2 && "w-[28%] font-semibold text-slate-900"
                            )}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-slate-200 pt-3 text-[11.5px] text-slate-500">
          {model.footerNotice}
        </div>
      </div>
    </AdaptiveModal>
  );
}
