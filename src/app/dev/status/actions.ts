"use server";

import { digestUser } from "@/lib/batch/digest";
import { digestNewProjects, groupMyRecords } from "@/lib/onboarding/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { uploadSample } from "../onboarding/actions";

// 진행 현황판 버튼 (로컬 개발 전용). Gemini 키와 secret 키가 있어야 한다 (AI 결과 표는 secret 키로만 쓸 수 있음)

type Out = { ok: boolean; lines: string[] };

/** 시험 데이터 채우기: 가짜 밴드 대화 저장 → AI 묶기 → 첫 정리. 홈·프로젝트·변경 카드(초안)가 채워진다 */
export async function fillSample(): Promise<Out> {
  if (process.env.NODE_ENV !== "development") throw new Error("개발 전용");
  const lines: string[] = [];
  const saved = await uploadSample("kakao-band.txt", "민서");
  if (!saved.ok) return { ok: false, lines: [`기록 저장 실패: ${saved.message}`] };
  lines.push(`기록 저장: 새로 ${saved.saved}개, 이미 있던 것 ${saved.skipped}개`);

  const grouped = await groupMyRecords();
  if (!grouped.ok) return { ok: false, lines: [...lines, `묶기 실패: ${grouped.message}`] };
  lines.push(`묶기: 프로젝트 ${grouped.projects.length}개 (${grouped.projects.map((p) => p.name).join(", ") || "새 프로젝트 없음"})`);
  if (!grouped.projects.length) return { ok: true, lines: [...lines, "새로 묶인 프로젝트가 없어요 — 이미 채웠다면 '지금 새벽 정리'를 눌러요"] };

  const digested = await digestNewProjects(grouped.projects.map((p) => p.id));
  if (!digested.ok) return { ok: false, lines: [...lines, `첫 정리 실패: ${digested.message}`] };
  for (const r of digested.results) lines.push(`첫 정리: ${r.status === "done" ? `경험 카드 ${r.cards}장` : r.status}`);
  return { ok: true, lines };
}

/** 지금 새벽 정리: 새벽 3시를 기다리지 않고 내 계정만 정리 (노션 다시 읽기·연결된 경험은 빼고 정리 단계만) */
export async function runNightlyNow(): Promise<Out> {
  if (process.env.NODE_ENV !== "development") throw new Error("개발 전용");
  const user = await getCurrentUser();
  if (!user) return { ok: false, lines: ["로그인이 필요해요"] };
  const out = await digestUser(createAdminClient(), user.id, { gapMs: 3000 });
  const lines = out.results.map(
    (r) => `${r.name}: ${r.status === "done" ? `기록 ${r.records}개 → 카드 ${r.cards}·피드백 ${r.feedbacks}·변경 ${r.changes}` : r.status === "empty" ? "새 기록 없음" : r.status}`,
  );
  return { ok: true, lines: lines.length ? lines : ["진행 중 프로젝트가 없어요"] };
}
