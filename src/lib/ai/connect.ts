import "server-only";

import { MOMENT_CATEGORIES, type AiConnection, type MomentCategory } from "@/lib/model";
import { ARR, generateJson, OBJ, S } from "./gemini";

/*
 * 연결된 경험 만들기: 서로 다른 프로젝트의 비슷한 경험 카드 2~3장(임베딩으로 찾음) → 연결된 경험 이야기 + 제안 카드.
 * 화면 모양은 src/components/growth/stories.ts의 이야기(제목·공통점·패턴·저장 안내)와 SuggestionCards를 따른다.
 * 정말 같은 행동 패턴이 아니면 connected: false로 버린다 (억지로 잇지 않기).
 */

export type ConnectInput = {
  cards: { project: string; text: string; summary: string; steps: { label: string; text: string }[] }[];
  // 제안을 받을 진행 중 프로젝트와 지금 타임라인 단계
  projects: { name: string; stage: string; goal: string }[];
};

const SYSTEM = `너는 대학생의 여러 프로젝트에서 반복되는 행동 패턴을 찾아 주는 서비스 "스테디"다.
서로 다른 프로젝트의 경험 카드 몇 장을 받는다. 이 카드들에 **같은 행동 방식**이 반복되는지 판단하고, 그렇다면 하나의 "연결된 경험"으로 정리한다.

판단
- 겉으로 비슷한 주제(둘 다 일정 이야기)가 아니라, 문제를 대하는 **행동 방식**이 같아야 한다 (예: 정답이 안 보일 때 기준부터 세움, 피드백에서 부족한 점을 찾아 채움).
- 억지로 이어야 하면 connected를 false로 하고 나머지는 빈 값으로 둔다.

글 규칙 (화면 모양 그대로, 해요체)
- title: 두 줄, "\\n"으로 나눈다. 한 줄 16자 이내. 첫 줄은 상황이나 계기 + 쉼표, 둘째 줄은 행동 + "~했어요". 예: "피드백에서 부족한 점을 찾아,\\n내용을 구체적으로 다듬었어요", "처음 계획이 맞지 않을 때,\\n조건을 다시 살펴 조정했어요"
- category: problem-solving(문제 해결) · decision-making(의사 결정) · adaptation(변화 적응) · analysis(분석) · planning(계획) 중 하나
- common: 카드들의 공통점 3개, 각 "~했어요"로 끝나는 한 문장 22자 이내. 예: "행동하기 전에 기준을 먼저 정의했어요"
- pattern.lead: 패턴 앞에 붙는 짧은 상황 (없어도 됨). 예: "피드백에서"
- pattern.highlight: "~하는 방식"으로 끝나는 강조 구절 16자 이내. 예: "부족한 점을 찾아 채우는 방식"
- pattern.note: "이는 앞으로 … 활용될 수 있는"으로 끝나는 문장. 예: "이는 앞으로 새로운 피드백을 받는 순간에도 활용될 수 있는"
- save: "앞으로 비슷한 ~ 때"로 끝나는 구절. 예: "앞으로 비슷한 피드백을 받았을 때"

제안 (suggestions)
- 받은 진행 중 프로젝트마다 하나씩: 이 행동 방식을 그 프로젝트의 지금 단계에 써 보자는 제안
- project: 받은 프로젝트 이름 그대로, stage: 받은 단계 그대로
- title: 두 줄 "\\n", 질문 "~볼까요?"로 끝. 예: "다음 합주에서 먼저 연습할\\n부분을 정해 볼까요?"
- desc: 두 줄 "\\n". 첫 줄 "<행동>했던 경험을", 둘째 줄 이 프로젝트의 구체적인 쓰임 + "~해요". 기록에 없는 사실을 지어내지 않는다
- candidates: 가운뎃점(" · ")으로 이은 후보 3개, criteria: 판단 기준 2개
- action: 스테디가 만들어 줄 초안 "~초안 만들기"`;

const SCHEMA = OBJ({
  connected: { type: "BOOLEAN" },
  title: S(),
  category: { type: "STRING", enum: [...MOMENT_CATEGORIES] },
  common: ARR(S()),
  pattern: OBJ({ lead: S(), highlight: S(), note: S() }, ["highlight", "note"]),
  save: S(),
  suggestions: ARR(OBJ({ project: S(), stage: S(), title: S(), desc: S(), candidates: S(), criteria: S(), action: S() })),
});

type Raw = Omit<AiConnection, "story" | "suggestions"> & {
  connected: boolean;
  common: string[];
  pattern: { lead?: string; highlight: string; note: string };
  save: string;
  suggestions: { project: string; stage: string; title: string; desc: string; candidates: string; criteria: string; action: string }[];
};

/** 이야기 첫 설명 — 화면 문구 그대로 (AI가 아니라 프로젝트 이름으로 만든다) */
export const discoveryText = (projects: string[]) =>
  `프로젝트를 분석하는 과정에서, 이전에는 서로 다른 경험으로 남아 있던\n${projects.join(" · ")}의 기록이 하나의 패턴으로 이어질 가능성을 발견했습니다`;

export async function makeConnection(input: ConnectInput) {
  const text = [
    "경험 카드:",
    ...input.cards.map((c, i) => `${i + 1}. [${c.project}] ${c.text.replace(/\n/g, " ")}\n   정리: ${c.summary}\n   ${c.steps.map((s) => `${s.label}: ${s.text}`).join(" / ")}`),
    "",
    "제안을 받을 진행 중 프로젝트:",
    ...input.projects.map((p) => `- ${p.name} (지금 단계: ${p.stage || "정해지지 않음"}, 목표: ${p.goal})`),
  ].join("\n");

  const { data, tokens } = await generateJson<Raw>({ system: SYSTEM, input: text, schema: SCHEMA, temperature: 0.5 });
  if (!data.connected || !data.title?.trim()) return { connection: null, tokens };

  const names = new Set(input.projects.map((p) => p.name));
  const connection = {
    title: data.title.trim(),
    category: (MOMENT_CATEGORIES as readonly string[]).includes(data.category) ? (data.category as MomentCategory) : "problem-solving",
    story: {
      discovery: discoveryText([...new Set(input.cards.map((c) => c.project))]),
      common: data.common.slice(0, 3),
      pattern: { ...(data.pattern.lead?.trim() && { lead: data.pattern.lead.trim() }), highlight: data.pattern.highlight, note: data.pattern.note },
      save: data.save,
    },
    // 프로젝트 이름은 저장할 때 id로 바꾼다
    suggestions: data.suggestions.filter((s) => names.has(s.project)),
  };
  return { connection, tokens };
}
