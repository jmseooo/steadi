"use server";

import { revalidatePath } from "next/cache";
import { UUID } from "@/lib/db/format";
import { dbSession } from "@/lib/db/session";
import type { ProjectStep } from "@/lib/model";
import { STEP_LIMITS } from "./steps";

/**
 * 프로젝트 타임라인을 사용자가 직접 고친다 (006). steps와 steps_edited_at = now()를 같이 저장해
 * 새벽 정리가 고친 타임라인을 덮어쓰지 않게 한다. 로그인 사용자 권한이라 RLS로 자기 프로젝트만 바뀐다.
 * 화면은 "지금 단계" 하나만 고르고, 상태(done·current·todo)는 여기서 그 위치로 다시 정한다.
 * 시연 데이터(로그인 안 함·id가 UUID 아님)는 저장하지 않고 saved: false로 돌려줘 화면에서만 바뀐다.
 */
export async function saveProjectSteps(
  id: string,
  input: { label: string; current?: string }[],
  currentIndex: number,
): Promise<{ ok: true; steps: ProjectStep[]; saved: boolean } | { ok: false; error: "invalid" | "not-found" | "failed"; message: string }> {
  const labels = input.map((s) => twoLines(s.label));
  const currentText = (input[currentIndex]?.current ?? "").trim();
  if (
    labels.length < STEP_LIMITS.min ||
    labels.length > STEP_LIMITS.max ||
    labels.some((l) => !l || l.length > STEP_LIMITS.label) ||
    currentIndex < 0 ||
    currentIndex >= labels.length ||
    currentText.length > STEP_LIMITS.current
  ) {
    return { ok: false, error: "invalid", message: "단계 이름과 지금 하는 일을 확인해 주세요" };
  }

  const steps: ProjectStep[] = labels.map((label, i) =>
    i < currentIndex
      ? { label, state: "done" }
      : i === currentIndex
        ? { label, state: "current", current: currentText || "진행 중" }
        : { label, state: "todo" },
  );

  const db = await dbSession();
  if (!db || !UUID.test(id)) return { ok: true, steps, saved: false };

  const { data, error } = await db.supabase
    .from("projects")
    .update({ steps, steps_edited_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: "failed", message: "저장하지 못했어요. 조금 뒤에 다시 시도해 주세요" };
  if (!data.length) return { ok: false, error: "not-found", message: "프로젝트를 찾지 못했어요" };
  revalidatePath(`/projects/${id}`);
  return { ok: true, steps, saved: true };
}

/** 단계 이름을 AI가 쓰는 모양처럼 두 줄로: 가운데에 가장 가까운 띄어쓰기 한 곳만 줄바꿈 ("곡 선정" → "곡\n선정", "검토 및 제출" → "검토 및\n제출") */
function twoLines(label: string) {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return words.join("");
  let best = 1;
  for (let k = 1; k < words.length; k++) {
    const gap = (w: number) => Math.abs(words.slice(0, w).join(" ").length - words.slice(w).join(" ").length);
    if (gap(k) <= gap(best)) best = k;
  }
  return `${words.slice(0, best).join(" ")}\n${words.slice(best).join(" ")}`;
}
