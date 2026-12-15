"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { saveProjectSteps } from "@/lib/projects/actions";
import { STEP_LIMITS } from "@/lib/projects/steps";
import type { Step } from "./data";

/*
 * 타임라인 고치기 창 (프로젝트 상세 진행 단계 옆 연필). 모양은 확인 창(ConfirmDialog)과 같은 판·버튼.
 * 단계 이름을 고치고, 순서를 바꾸고, 더하거나 빼고, "지금 단계"를 하나 고른다.
 * 그 앞 단계는 끝남, 뒤 단계는 남음으로 저장 함수가 정한다. 지금 단계에는 "지금 하는 일"을 쓴다.
 * 저장하면 steps_edited_at이 찍혀 새벽 정리가 이 타임라인을 덮어쓰지 않는다 (006).
 */
type Row = { key: number; label: string };

let nextKey = 0;
const toRow = (label: string): Row => ({ key: nextKey++, label });
const BLANK = ["", "", ""];

export default function StepsEditor({
  projectId,
  steps,
  onClose,
  onSaved,
}: {
  projectId: string;
  steps: Step[];
  onClose: () => void;
  onSaved: (steps: Step[]) => void;
}) {
  // 단계 이름의 줄바꿈("곡\n선정")은 고칠 때 한 줄로 보여 준다. 저장할 때 띄어쓰기를 다시 줄바꿈으로
  const [rows, setRows] = useState<Row[]>(() => (steps.length ? steps.map((s) => toRow(s.label.replace(/\n/g, " "))) : BLANK.map(toRow)));
  const [current, setCurrent] = useState(() => Math.max(0, steps.findIndex((s) => s.state === "current")));
  const [currentText, setCurrentText] = useState(() => steps.find((s) => s.state === "current")?.current ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (!pending) onClose();
    };
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
    };
  }, [onClose, pending]);

  const edit = (fn: (rows: Row[]) => Row[]) => {
    setRows(fn);
    setError("");
  };
  // 지금 단계는 줄을 따라 움직인다 (지금 단계를 옮기거나, 그 앞 줄을 지워도 같은 단계를 가리키게)
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    edit((r) => {
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setCurrent((c) => (c === i ? j : c === j ? i : c));
  };
  const remove = (i: number) => {
    edit((r) => r.filter((_, k) => k !== i));
    setCurrent((c) => (c > i ? c - 1 : c === i ? Math.max(0, Math.min(c, rows.length - 2)) : c));
  };
  const add = () => {
    edit((r) => [...r, toRow("")]);
    // 새 칸에 바로 쓸 수 있게
    requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus());
  };

  const empty = rows.findIndex((r) => !r.label.trim());
  const save = async () => {
    if (empty >= 0) {
      setError(`${empty + 1}번째 단계 이름을 써 주세요`);
      list.current?.querySelectorAll<HTMLInputElement>("input")[empty]?.focus();
      return;
    }
    setPending(true);
    setError("");
    try {
      const r = await saveProjectSteps(
        projectId,
        rows.map((row, i) => ({ label: row.label, current: i === current ? currentText : undefined })),
        current,
      );
      if (!r.ok) {
        setError(r.message);
        return;
      }
      onSaved(r.steps);
    } catch {
      setError("저장하지 못했어요. 조금 뒤에 다시 시도해 주세요");
    } finally {
      setPending(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-[16px]" onClick={() => !pending && onClose()}>
      <div
        role="dialog"
        aria-modal
        aria-labelledby="steps-title"
        aria-describedby="steps-desc"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-[520px] max-w-full flex-col rounded-[42px] bg-white/95 px-[35px] pt-[44px] pb-[35px] shadow-[inset_0_0_50px_5px_#fff,0_4px_50px_rgba(0,0,0,0.12)] backdrop-blur-[10px]"
      >
        <h2 id="steps-title" className="text-center text-[21px] leading-[29px] font-bold">
          타임라인 고치기
        </h2>
        <p id="steps-desc" className="mt-[10px] text-center text-[14px] leading-[20px] font-medium whitespace-pre-line text-ink-muted">
          {"단계 이름을 고치고 지금 하고 있는 단계를 골라 주세요.\n직접 고친 타임라인은 새벽 정리가 바꾸지 않아요."}
        </p>

        <div className="mt-[22px] -mr-[8px] min-h-0 overflow-y-auto pr-[8px]">
          <ol ref={list} role="radiogroup" aria-label="지금 단계" className="flex flex-col gap-[8px]">
            {rows.map((row, i) => {
              const isCurrent = i === current;
              const state = i < current ? "끝남" : isCurrent ? "지금" : "남음";
              return (
                <li key={row.key} className={`rounded-[16px] p-[10px] ${isCurrent ? "bg-[rgba(41,44,45,0.06)]" : "bg-canvas"}`}>
                  <div className="flex items-center gap-[8px]">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isCurrent}
                      aria-label={`${i + 1}번째 단계를 지금 단계로`}
                      onClick={() => setCurrent(i)}
                      className={`flex h-[32px] w-[52px] shrink-0 items-center justify-center rounded-[10px] text-[12px] leading-[16px] font-semibold ${
                        isCurrent ? "bg-ink text-white" : "bg-white text-ink-muted"
                      }`}
                    >
                      {state}
                    </button>
                    <input
                      aria-label={`${i + 1}번째 단계 이름`}
                      value={row.label}
                      maxLength={STEP_LIMITS.label}
                      placeholder={i === 0 ? "예) 곡 선정" : "단계 이름"}
                      onChange={(e) => {
                        const label = e.target.value;
                        edit((r) => r.map((x, k) => (k === i ? { ...x, label } : x)));
                      }}
                      className="h-[36px] min-w-0 flex-1 rounded-[10px] bg-white px-[12px] text-[15px] leading-[21px] font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/15"
                    />
                    <IconButton label={`${i + 1}번째 단계 위로`} disabled={i === 0 || pending} onClick={() => move(i, -1)}>
                      <path d="M1 6L5 2L9 6" />
                    </IconButton>
                    <IconButton label={`${i + 1}번째 단계 아래로`} disabled={i === rows.length - 1 || pending} onClick={() => move(i, 1)}>
                      <path d="M1 2L5 6L9 2" />
                    </IconButton>
                    <IconButton label={`${i + 1}번째 단계 빼기`} disabled={rows.length <= STEP_LIMITS.min || pending} onClick={() => remove(i)}>
                      <path d="M1.5 1.5L8.5 6.5M8.5 1.5L1.5 6.5" />
                    </IconButton>
                  </div>
                  {isCurrent && (
                    <textarea
                      aria-label="지금 하는 일"
                      value={currentText}
                      maxLength={STEP_LIMITS.current}
                      rows={2}
                      placeholder="지금 하는 일 (예: 합주 일정을 맞추고 있어요)"
                      onChange={(e) => {
                        setCurrentText(e.target.value);
                        setError("");
                      }}
                      className="mt-[8px] w-full resize-none rounded-[10px] bg-white px-[12px] py-[8px] text-[14px] leading-[20px] font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/15"
                    />
                  )}
                </li>
              );
            })}
          </ol>
          {rows.length < STEP_LIMITS.max && (
            <button
              type="button"
              onClick={add}
              disabled={pending}
              className="mt-[8px] flex h-[40px] w-full items-center justify-center rounded-[16px] border border-dashed border-[rgba(41,44,45,0.15)] text-[14px] leading-[20px] font-semibold text-ink-sub"
            >
              + 단계 더하기
            </button>
          )}
        </div>

        <p role={error ? "alert" : undefined} className="mt-[8px] min-h-[19px] px-[4px] text-[13px] leading-[19px] font-medium text-[#ff4a65]">
          {error}
        </p>

        <div className="mt-[16px] flex w-full gap-[10px]">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="h-[46px] w-[110px] shrink-0 rounded-[12px] bg-[rgba(41,44,45,0.08)] text-[15px] leading-[21px] font-semibold text-ink-sub"
          >
            취소
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="h-[46px] flex-1 rounded-[12px] bg-ink text-[15px] leading-[21px] font-semibold text-white transition-[background-color] duration-200 disabled:bg-[rgba(41,44,45,0.35)]"
          >
            {pending ? "저장 중…" : "저장하기"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-[32px] shrink-0 items-center justify-center rounded-[10px] bg-white text-ink-sub disabled:opacity-30"
    >
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}
