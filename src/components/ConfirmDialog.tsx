"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/*
 * 확인 창 (시안: 로그아웃 확인). 화면 가운데 430×280 흰 판, 제목·설명, 아래 취소(110px)·확인(나머지) 버튼.
 * 바깥을 누르거나 Esc면 취소. 다른 창(설정 창 등) 위에서도 열릴 수 있어 Esc는 여기서 먼저 받아 멈춘다.
 * 로그아웃·회원 탈퇴처럼 되돌리기 어려운 일 앞에서 쓴다. 기본 초점은 취소 (Enter로 바로 실행되지 않게)
 * danger: 지우는 일(회원 탈퇴)은 확인 버튼을 빨강(#ff4a65, 경험 카드 삭제와 같은 색)으로. error: 실패하면 설명 아래 빨간 글
 */
export default function ConfirmDialog({
  title,
  desc,
  confirmLabel,
  pendingLabel,
  pending = false,
  danger = false,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  desc: string;
  confirmLabel: string;
  pendingLabel?: string; // 확인을 누른 뒤 기다리는 동안 버튼 글자 ("로그아웃 중…")
  pending?: boolean;
  danger?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (!pending) onCancel();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onCancel, pending]);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-[16px]"
      onClick={() => !pending && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        onClick={(e) => e.stopPropagation()}
        className="flex min-h-[280px] w-[430px] max-w-full flex-col items-center rounded-[42px] bg-white/95 px-[35px] pt-[56px] pb-[35px] shadow-[inset_0_0_50px_5px_#fff,0_4px_50px_rgba(0,0,0,0.12)] backdrop-blur-[10px]"
      >
        {/* 글 묶음은 버튼 위 남는 공간의 가운데. 글이 길어져도(탈퇴 안내·오류) 버튼과 40px 이상 떨어지게 창이 늘어난다 */}
        <div className="flex flex-1 flex-col items-center justify-center">
          <h2
            id="confirm-title"
            className="text-[21px] leading-[29px] font-bold"
          >
            {title}
          </h2>
          <p
            id="confirm-desc"
            className="mt-[10px] text-center text-[14px] whitespace-pre-line leading-[20px] font-medium text-ink-muted"
          >
            {desc}
          </p>
          {error && (
            <p
              role="alert"
              className="mt-[8px] text-center text-[13px] leading-[19px] font-medium text-[#ff4a65]"
            >
              {error}
            </p>
          )}
        </div>
        <div className="mt-[40px] flex w-full gap-[10px]">
          <button
            type="button"
            autoFocus
            disabled={pending}
            onClick={onCancel}
            className="h-[46px] w-[110px] shrink-0 rounded-[12px] bg-[rgba(41,44,45,0.08)] text-[15px] leading-[21px] font-semibold text-ink-sub transition-[scale] duration-200"
          >
            취소
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className={`h-[46px] flex-1 rounded-[12px] text-[15px] leading-[21px] font-semibold text-white transition-[background-color,scale] duration-200 ${danger ? "bg-[#ff4a65] disabled:bg-[rgba(255,74,101,0.4)]" : "bg-ink disabled:bg-[rgba(41,44,45,0.35)]"}`}
          >
            {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
