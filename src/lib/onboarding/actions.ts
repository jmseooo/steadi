"use server";

import { askGoal, reflectGoal } from "@/lib/ai/goal";
import { GeminiBusyError } from "@/lib/ai/gemini";
import { digestOneProject, myNames, type ProjectRow } from "@/lib/batch/digest";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { groupInto, NoRecordsError, type OnboardingProject } from "./core";

export type { OnboardingProject };

/*
 * 온보딩 AI 서버 액션 — 화면(다현 온보딩 연결 화면)에서 순서대로 부른다.
 *   1) groupMyRecords()             연결이 끝난 뒤: 아직 프로젝트가 없는 기록 → AI 프로젝트 묶기 → projects 저장
 *   2) askProjectGoal(projectId)    프로젝트마다 목표 질문 (두 줄)
 *   3) answerProjectGoal(id, ask, answer)  사용자 답 → 목표 다듬어 저장
 * 모두 로그인 사용자 권한(RLS)으로 자기 데이터만 다룬다. 실패는 throw 대신 { ok: false, error }로 돌려 화면이 문구를 고르게 한다.
 *   4) digestNewProjects(ids)       목표 대화가 끝난 뒤: 프로젝트마다 첫 정리(경험 카드·피드백·변경 사항) — 첫날 화면이 비지 않게
 *      프로젝트 하나에 15초쯤. 이후 새 기록은 새벽 배치가 정리한다.
 */

type Fail = { ok: false; error: "login" | "busy" | "no-records" | "not-found" | "failed"; message: string };
type Ok<T> = { ok: true } & T;

const fail = (error: Fail["error"], message: string): Fail => ({ ok: false, error, message });
const caught = (e: unknown): Fail =>
  e instanceof GeminiBusyError
    ? fail("busy", "AI가 잠시 바빠요. 조금 뒤에 다시 시도해 주세요")
    : fail("failed", (e as { message?: string })?.message ?? "알 수 없는 오류");

/** 1) 프로젝트가 없는 기록을 묶어 프로젝트로 저장한다. 이미 있는 프로젝트는 그대로 두고 새로 찾은 것만 더한다 */
export async function groupMyRecords(): Promise<Ok<{ projects: OnboardingProject[]; leftover: number }> | Fail> {
  const user = await getCurrentUser();
  if (!user) return fail("login", "로그인이 필요해요");
  const supabase = await createClient();

  try {
    return { ok: true, ...(await groupInto(supabase, user.id)) };
  } catch (e) {
    if (e instanceof NoRecordsError) return fail("no-records", e.message);
    return caught(e);
  }
}

async function readProject(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").select("id, name, intro, goal").eq("id", projectId).maybeSingle();
  if (error) throw error;
  return { supabase, project: data };
}

/** 2) 목표 질문 — "~하고 싶은 모습"을 묻는 두 줄 */
export async function askProjectGoal(projectId: string): Promise<Ok<{ ask: string }> | Fail> {
  if (!(await getCurrentUser())) return fail("login", "로그인이 필요해요");
  try {
    const { project } = await readProject(projectId);
    if (!project) return fail("not-found", "프로젝트를 찾지 못했어요");
    const { ask } = await askGoal(project);
    return { ok: true, ask };
  } catch (e) {
    return caught(e);
  }
}

/** 3) 사용자 답을 반영해 목표를 저장한다. 엉뚱한 답이면 목표는 그대로 ("지금 목표를 그대로 둘게요") */
export async function answerProjectGoal(projectId: string, ask: string, answer: string): Promise<Ok<{ reflected: string; goal: string }> | Fail> {
  if (!(await getCurrentUser())) return fail("login", "로그인이 필요해요");
  if (!answer.trim()) return fail("failed", "답을 적어 주세요");
  try {
    const { supabase, project } = await readProject(projectId);
    if (!project) return fail("not-found", "프로젝트를 찾지 못했어요");
    const { reflected, goal } = await reflectGoal(project, ask, answer.slice(0, 500));
    if (goal && goal !== project.goal) {
      const { error } = await supabase.from("projects").update({ goal }).eq("id", projectId);
      if (error) throw error;
    }
    return { ok: true, reflected, goal: goal || project.goal };
  } catch (e) {
    return caught(e);
  }
}

const GAP_MS = 3000; // Gemini 호출 사이 간격 (무료 등급 몰림 막기)

/**
 * 4) 온보딩 끝: 방금 만든 프로젝트들을 바로 한 번 정리한다.
 * 경험 카드 등 AI 표는 사용자 권한으로 쓸 수 없어서(RLS) 배치용 secret 키 클라이언트를 쓰되,
 * 로그인 사용자 본인의 프로젝트인지 먼저 확인하고 그 사용자 것만 다룬다.
 * 한 프로젝트가 실패(Gemini 바쁨 등)해도 나머지는 계속하고, 실패한 건 새벽 배치가 다시 한다.
 */
export async function digestNewProjects(
  projectIds: string[],
): Promise<Ok<{ results: { id: string; status: "done" | "empty" | "busy" | "error"; cards: number }[] }> | Fail> {
  const user = await getCurrentUser();
  if (!user) return fail("login", "로그인이 필요해요");

  const supabase = await createClient();
  const { data: mine, error } = await supabase.from("projects").select("id, name, goal, steps, steps_edited_at").in("id", projectIds.slice(0, 10));
  if (error) return caught(error);
  if (!mine.length) return fail("not-found", "프로젝트를 찾지 못했어요");

  let admin;
  try {
    admin = createAdminClient();
  } catch (e) {
    return caught(e);
  }
  const me = await myNames(admin, user.id);
  const results: { id: string; status: "done" | "empty" | "busy" | "error"; cards: number }[] = [];
  for (const [i, p] of (mine as ProjectRow[]).entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, GAP_MS));
    try {
      const r = await digestOneProject(admin, user.id, p, me);
      results.push({ id: p.id, status: r.status, cards: r.cards ?? 0 });
    } catch {
      results.push({ id: p.id, status: "error", cards: 0 });
    }
  }
  return { ok: true, results };
}

/**
 * 5) 찾은 프로젝트 화면에서 체크를 끈 프로젝트 지우기 (groupMyRecords가 이미 저장해 둔 것).
 * 기록은 남는다 (project_id만 비워짐 — 다음에 다시 묶일 수 있음). 경험 카드 등은 아직 없지만 있으면 cascade로 같이 지워진다.
 * 로그인 사용자 권한(RLS)이라 남의 프로젝트 id를 넣어도 지워지지 않는다.
 */
export async function removeProjects(ids: string[]): Promise<Ok<{ removed: number }> | Fail> {
  if (!(await getCurrentUser())) return fail("login", "로그인이 필요해요");
  const valid = ids.filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!valid.length) return { ok: true, removed: 0 };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("projects").delete().in("id", valid).select("id");
    if (error) throw error;
    return { ok: true, removed: data.length };
  } catch (e) {
    return caught(e);
  }
}
