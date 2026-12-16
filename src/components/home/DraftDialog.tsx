"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
 * 초안 복사 창: 변경 카드 버튼(“참석 여부 답하기” 등)을 누르면 새벽 AI가 써 둔 글(draft)을 보여 준다.
 * 스테디가 대신 보내지 않는다 — 사용자가 고쳐서 복사한 뒤 그 대화방·문서에 직접 붙여 넣는다.
 * 모양은 확인 창(ConfirmDialog)과 같은 판·버튼. 글은 고칠 수 있고, 복사는 지금 고친 글 그대로.
 * 초안에 [참석할게요 / 이번엔 어려워요]처럼 고를 말이 있으면 안내를 한 줄 더 보여 준다.
 */
export default function DraftDialog({
  title,
  project,
  draft,
  onClose,
}: {
  title: string; // 카드 버튼 글자 ("참석 여부 답하기")
  project: string; // 프로젝트 이름 (어디에 보낼 글인지)
  draft: string;
  onClose: () => void;
}) {
  const [text, setText] = useState(draft);
  const [copy, setCopy] = useState<"idle" | "done" | "fail">("idle");
  const area = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
      clearTimeout(timer.current);
    };
  }, [onClose]);

  const onCopy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopy("done");
      timer.current = setTimeout(() => setCopy("idle"), 2000);
    } catch {
      // 클립보드를 못 쓰면(권한·오래된 브라우저) 글을 전부 골라 두고 직접 복사하게 한다
      area.current?.select();
      setCopy("fail");
    }
  };

  const hasChoice = /\[[^\]]+\]/.test(text);

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-[16px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-labelledby="draft-title"
        aria-describedby="draft-desc"
        onClick={(e) => e.stopPropagation()}
        className="flex w-[480px] max-w-full flex-col rounded-[42px] bg-white/95 px-[35px] pt-[44px] pb-[35px] shadow-[inset_0_0_50px_5px_#fff,0_4px_50px_rgba(0,0,0,0.12)] backdrop-blur-[10px]"
      >
        <h2 id="draft-title" className="text-center text-[21px] leading-[29px] font-bold">
          {title}
        </h2>
        <p id="draft-desc" className="mt-[10px] text-center text-[14px] leading-[20px] font-medium whitespace-pre-line text-ink-muted">
          {`스테디가 ‘${project}’ 기록을 보고 초안을 써 두었어요.\n고쳐서 복사한 뒤 직접 보내 주세요.`}
        </p>

        <textarea
          ref={area}
          aria-label="초안"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (copy !== "idle") setCopy("idle");
          }}
          rows={5}
          className="mt-[22px] max-h-[40vh] min-h-[132px] w-full resize-none rounded-[16px] bg-canvas px-[18px] py-[16px] text-[15px] leading-[23px] font-medium text-ink outline-none [field-sizing:content] focus-visible:ring-2 focus-visible:ring-ink/15"
        />
        <p
          role={copy === "fail" ? "alert" : undefined}
          className={`mt-[8px] min-h-[19px] px-[4px] text-[13px] leading-[19px] font-medium ${copy === "fail" ? "text-[#ff4a65]" : "text-ink-muted"}`}
        >
          {copy === "fail"
            ? "복사하지 못했어요. 글을 골라 두었으니 직접 복사해 주세요."
            : hasChoice
              ? "[ ] 안의 말은 상황에 맞게 골라 고쳐 주세요."
              : ""}
        </p>

        <div className="mt-[24px] flex w-full gap-[10px]">
          <button
            type="button"
            onClick={onClose}
            className="h-[46px] w-[110px] shrink-0 rounded-[12px] bg-[rgba(41,44,45,0.08)] text-[15px] leading-[21px] font-semibold text-ink-sub"
          >
            닫기
          </button>
          <button
            type="button"
            autoFocus
            disabled={!text.trim()}
            onClick={onCopy}
            className="flex h-[46px] flex-1 items-center justify-center gap-[6px] rounded-[12px] bg-ink text-[15px] leading-[21px] font-semibold text-white transition-[background-color] duration-200 disabled:bg-[rgba(41,44,45,0.35)]"
          >
            {copy === "done" && (
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none" aria-hidden>
                <path d="M1 5L5 9L13 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <span aria-live="polite">{copy === "done" ? "복사했어요" : "복사하기"}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
