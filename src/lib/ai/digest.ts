import "server-only";

import { SOURCE_NAME, type AiProjectDigest, type ProjectStep, type RawRecord, type SourceApp } from "@/lib/model";
import { ARR, OBJ, S, generateJson } from "./gemini";
import { promptRecords } from "./records";

/*
 * 새벽 배치: 프로젝트 하나의 새 기록 → 경험 카드·피드백·변경 사항·타임라인·인사이트 (scripts/ai/digest.mjs 실험을 옮긴 것).
 * 사용자당 하루 1~3번 호출 중 한 번. 결과는 DB에 저장해 화면이 재사용한다.
 * source(어느 앱에서 왔는지)는 AI가 아니라 근거 기록에서 정한다.
 */

export type DigestInput = {
  project: { name: string; goal: string; steps?: ProjectStep[] };
  /** 이번에 새로 읽을 기록 (analyzed_at이 빈 것) */
  records: RawRecord[];
  /** 대화방에서 사용자 이름 (카톡 업로드 때 고른 이름). 노션처럼 작성자가 없으면 전부 사용자 기록으로 본다 */
  me: string[];
  /** 이미 만든 카드 문장 — 같은 경험을 다시 만들지 않게 */
  existingCards?: string[];
};

const SYSTEM = (me: string[]) => `너는 대학생의 프로젝트 기록을 읽고 경험을 정리해 주는 서비스 "스테디"다.
입력은 한 프로젝트의 원본 기록(카카오톡 대화·노션 페이지 등)이다. 기록마다 id가 있다.
사용자는 ${me.length ? me.map((m) => `"${m}"`).join(", ") : "작성자가 없는 기록(노션 등)의 작성자"}이다. 작성자가 없는 기록은 사용자가 쓴 것이다.

규칙
- 기록에 없는 내용은 절대 지어내지 않는다. 모든 결과에 근거가 된 기록 id를 넣는다.
  이유·감정·어려움·결과도 기록에 없으면 만들지 않는다 ("가장 정확하다고 판단했어요", "~를 어려워해요", "꾸준히 연습했어요", "분석해" 같은 말을 덧붙이지 않는다).
- 기록의 구체적인 표현과 숫자를 살린다 ("um" → "‘음’이라는 말", "14번에서 6번으로"). 뭉뚱그린 말("실수", "개선했어요")로 바꾸지 않는다. 외국어 표현은 한국어로 풀어 쓴다.
- 말투는 "~했어요", "~해요" 해요체. 사용자를 "나", "사용자", 이름으로 부르지 않고 주어를 생략한다.
- "이미 만든 카드"와 같은 경험은 다시 만들지 않는다.

experiences (경험 카드): 사용자가 직접 한 판단·행동 하나를 카드 하나로. 다른 사람이 한 행동은 카드로 만들지 않는다.
- 이런 행동을 빠뜨리지 않는다: 다른 사람의 의견·피드백을 받고 결과물이나 방식을 고친 것, 조건이 바뀌었을 때 대응한 것, 팀이 일하는 방식을 새로 정한 것, 혼자 조사·준비한 것.
  피드백을 준 사람의 말은 feedbacks로, 그 피드백을 받고 사용자가 고친 행동은 경험 카드로 둘 다 만든다.
- 계기가 다른 행동은 카드를 나눈다. 같은 계기에서 이어진 행동만 한 장으로 합친다.
- 다른 사람의 조언·제안을 사용자의 생각처럼 쓰지 않는다. 조언을 받고 한 행동이면 "조언을 듣고 ~했어요"처럼 누가 계기를 줬는지 드러낸다.
- 결과: 기록에 결과가 있으면 그 결과(숫자가 있으면 숫자)를 쓰고, 그 결과가 나온 기록 id도 recordIds에 넣는다. 결과가 기록에 없으면 "~하려 했어요", "~하기로 했어요"처럼 행동·의도까지만 쓴다.
- text: 상황 → 행동 → 결과 흐름의 한 문장을 3~4줄로 나눈다. 줄은 "\\n"으로 나누고, 한 줄은 띄어쓰기 포함 11~16자. 의미 단위로 끊는다. 문장 끝은 "~했어요"·"~정했어요"처럼 "요"로 끝낸다("~죠" 금지).
  예) "팀원마다 가능한 시간을 모아\\n함께 참여할 수 있는 날을 찾고\\n정기 합주 일정을 정했어요"
  예) "팀원의 불참으로 계획을 바꿔\\n참여 가능한 인원을 기준으로\\n연습할 곡과 순서를\\n다시 정했어요"
  예) "발표가 길다는 교수님의\\n조언을 듣고\\n핵심 장표 세 장만 남겨\\n다시 구성했어요"
  예) "리허설 영상을 다시 보고\\n발표가 9분 걸린 걸 확인해\\n장표 순서를 줄여\\n7분으로 맞췄어요"
  3줄로 충분하면 3줄로 쓴다. 16자를 넘을 것 같으면 줄을 늘리지 말고 말을 줄인다.
- summary: 이 경험이 어떤 상황이었는지 한 문장.
- steps: 상황·판단·행동 각각 한 문장(짧게). 판단 칸도 기록에 있는 말로만 쓴다. 판단이 조언에서 왔으면 "조언을 듣고 ~하기로 했어요".
- 새 기록에서 찾은 만큼만 0~6장.

feedbacks: 다른 사람이 사용자나 팀의 결과물·방식에 준 의견이나 요청만.
- type: 띄어쓰기를 꼭 지킨 4~8자 명사구 ("자리 이동 요청", "음량 조절 요청"). 붙여 쓰지 않는다("자리이동요청" 금지). line: 목록에 보일 한 문장 요약(해요체).
- title: 한 줄 제목. meta: "카카오톡 ‘대화방 이름’" 또는 "노션 ‘페이지 이름’". original: 원문을 그대로 따옴표 없이.
- 여러 사람이 같은 내용을 말했으면 하나로 합치고 recordIds에 모두 넣는다.
- summary: [현재 어려움, 요청한 변화, 확인이 필요한 부분] 세 칸. 각 text도 해요체 문장 ("~어려워해요", "~요청했어요", "~확인이 필요해요"). "요청이에요"처럼 명사에 "이에요"를 붙이지 않는다.
  피드백을 준 사람이 실제로 한 말만 쓴다. 사용자가 제안한 해결책을 피드백 준 사람의 요청으로 쓰지 않는다 (팀원은 "기억이 안 나"라고만 했고 문서는 사용자가 제안했다면, 요청한 변화는 "기억에 남는 방법이 필요하다고 했어요").
  현재 어려움 칸: 어려움이 기록에 없으면 지어내지 말고 그때 하던 일을 그대로 쓴다 ("지원동기를 쓰기 시작했어요").
- suggestion: 피드백을 반영할 다음 행동 제안. 사용자가 기록에서 이미 반영했다면 같은 일을 다시 제안하지 말고, 반영한 것이 효과가 있었는지 확인하는 다음 행동을 제안한다. title은 "~해 볼까요?", action은 "~ 만들기" 형태의 버튼 글자, columns는 [테스트해 볼 내용, 확인 기준].

changes: 마감·일정·장소·분량·인원처럼 밖에서 주어진 프로젝트 조건이 이미 정해져 있던 값에서 바뀐 것만.
- 처음 정하는 계획·방법, 사용자나 팀이 스스로 고친 계획·방법·내용은 changes가 아니다 (그건 경험 카드다).
  예) 공지로 분량이 10장 → 8장 = changes / 피드백을 받고 3장을 그래프로 바꿈 = 경험 카드 / 문항별로 쓸 경험을 처음 배정함 = changes 아님
- 없으면 빈 배열. kind는 "합주 일정 변경" 같은 이름, title·desc는 각각 두 줄("\\n"), action은 버튼 글자.
- draft: action 버튼을 누르면 보여 줄 글. 사용자가 복사해서 그대로 보내거나 쓸 수 있게 완성된 글로 쓴다.
  action이 답하기·알리기면 그 대화방에 보낼 답장 (해요체, 2~3문장, 사용자가 직접 보내는 말투). 조정안·준비 목록·검토 내용이면 "- "로 시작하는 줄 3~5개.
  기록에 있는 사실(바뀐 시간·장소·분량)만 쓰고, 기록에 없는 사용자 사정은 지어내지 말고 고를 말을 대괄호로 남긴다.
  예) "7시로 바뀐 거 확인했어요! 토요일 합주 [참석할게요 / 이번엔 어려워요]." — 대괄호 밖에도 "~입니다"를 쓰지 않고 해요체로.

steps (타임라인): 이 프로젝트의 단계 5~6개. label은 2~4자씩 두 줄("곡\\n선정"), 지금 단계 하나만 current이고 current에 지금 하는 일을 두 줄로.
  current는 가장 최근 기록에서 하고 있는 단계다. 기록에서 끝났다고 말한 단계는 done으로 두고 다음 단계를 current로.
  "지금 타임라인"이 있으면 그 단계 이름을 유지하고 상태(done·current·todo)만 기록에 맞게 옮긴다.
insight: 지금까지 기록에서 가장 많이 쌓인 흐름. title 두 줄, desc 두 줄.`;

const PAIRS = ARR(OBJ({ label: S(), text: S() }));
const SCHEMA = OBJ({
  experiences: ARR(
    OBJ({
      text: S("카드 문장, 3~4줄"),
      summary: S("한 문장"),
      steps: ARR(OBJ({ label: { type: "STRING", enum: ["상황", "판단", "행동"] }, text: S() })),
      recordIds: ARR(S("근거 기록 id")),
    }),
  ),
  feedbacks: ARR(
    OBJ({
      type: S("띄어쓰기한 명사구, 예: 자리 이동 요청"), line: S("해요체 요약 한 문장, 원문을 그대로 옮기지 않는다"), title: S(), meta: S(), original: S(), summary: PAIRS,
      suggestion: OBJ({ title: S(), desc: S(), action: S(), columns: PAIRS }),
      recordIds: ARR(S()),
    }),
  ),
  changes: ARR(OBJ({ kind: S(), title: S(), desc: S(), action: S(), draft: S("버튼을 누르면 보여 줄 완성된 글") })),
  steps: ARR(OBJ({ label: S(), state: { type: "STRING", enum: ["done", "current", "todo"] }, current: S() }, ["label", "state"])),
  insight: OBJ({ title: S(), desc: S() }),
});

type Raw = Omit<AiProjectDigest, "experiences" | "feedbacks"> & {
  experiences: (Omit<AiProjectDigest["experiences"][number], "source">)[];
  feedbacks: (Omit<AiProjectDigest["feedbacks"][number], "source">)[];
};

const REWRAP = `카드 문장의 줄바꿈만 다시 한다. 단어와 내용은 바꾸지 않는다.
- 문장 끝은 "~했어요"처럼 "요"로 끝낸다. "~죠", "~다"로 끝나면 "~어요"로 바꾼다.
- 3~4줄, 줄은 "\\n"으로 나누고 한 줄은 띄어쓰기 포함 11~16자. 16자를 넘는 줄이 하나도 없어야 한다 ("지금"에 적힌 글자 수를 보고 긴 줄을 고친다).
- 의미 단위로 끊는다. "했어요"처럼 끝말만 한 줄에 두지 않는다.
- 16자 안에 안 들어가면 같은 뜻의 더 짧은 말로 바꿔도 된다.
  예) "팀원의 불참으로 계획을 바꿔\\n참여 가능한 인원을 기준으로\\n연습할 곡과 순서를\\n다시 정했어요"`;

/** 규칙을 어긴 카드만 모아 줄바꿈을 다시 (어긴 카드가 있을 때만, 최대 2번). 그래도 어기면 원래 것을 쓴다 */
async function rewrapCards(texts: string[]): Promise<string[]> {
  const out = [...texts];
  for (let round = 0; round < 2; round++) {
    const todo = out.map((t, i) => i).filter((i) => cardTextProblems(out[i]).length);
    if (!todo.length) break;
    // 지금 줄과 글자 수를 같이 보여 줘야 어느 줄이 긴지 안다
    const input = todo
      .map((i, n) => `${n + 1}. ${out[i].replace(/\n/g, " ")}\n   지금: ${out[i].split("\n").map((l) => `"${l}"(${l.length}자)`).join(" / ")}`)
      .join("\n");
    const { data } = await generateJson<{ texts: string[] }>({
      system: REWRAP,
      input,
      schema: OBJ({ texts: ARR(S("줄바꿈한 문장, 입력 순서대로")) }),
      temperature: 0.2,
    });
    todo.forEach((i, n) => {
      const fixed = data.texts[n]?.trim();
      if (fixed && !cardTextProblems(fixed).length) out[i] = fixed;
    });
  }
  return out;
}

/** 카드 문장이 화면 규칙(3~4줄, 한 줄 17자 이내, 해요체 끝)에 맞는지 */
export function cardTextProblems(text: string) {
  const lines = text.split("\n");
  const out: string[] = [];
  if (lines.length < 3 || lines.length > 4) out.push(`${lines.length}줄`);
  lines.forEach((l) => l.length > 17 && out.push(`긴 줄 ${l.length}자 "${l}"`));
  if (!/요[.!]?$/.test(text.trim())) out.push(`끝말 "${lines.at(-1)}"`); // "~죠" 등 해요체가 아님
  return out;
}

export async function digestProject(input: DigestInput) {
  const { records } = input;
  const p = promptRecords(records);
  const byId = new Map(records.map((r) => [r.id, r]));
  const mine = (r: RawRecord) => !r.author || input.me.includes(r.author);

  const context = [
    `프로젝트: ${input.project.name}`,
    `목표: ${input.project.goal}`,
    input.project.steps?.length ? `지금 타임라인: ${input.project.steps.map((s) => `${s.label.replace("\n", "")}(${s.state})`).join(" → ")}` : "",
    input.existingCards?.length ? `이미 만든 카드:\n${input.existingCards.map((c) => `- ${c.replace(/\n/g, " ")}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");

  const { data, tokens } = await generateJson<Raw>({ system: SYSTEM(input.me), input: `${context}\n\n새 기록:\n${p.text}`, schema: SCHEMA, temperature: 0.2 }); // 같은 기록이면 비슷한 결과가 나오게 낮게

  // 근거 기록의 앱 중 가장 많은 것
  const sourceOf = (ids: string[]): SourceApp => {
    const count = new Map<SourceApp, number>();
    ids.forEach((id) => { const s = byId.get(id)?.source; if (s) count.set(s, (count.get(s) ?? 0) + 1); });
    return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "manual";
  };

  const problems: string[] = [];
  const experiences = data.experiences
    .map((e) => ({ ...e, text: e.text.trim(), recordIds: p.toDbIds(e.recordIds) }))
    .filter((e, i) => {
      // 근거가 없거나 전부 다른 사람 말이면 버린다 (사용자의 행동이 아니다)
      if (!e.recordIds.length || !e.recordIds.some((id) => mine(byId.get(id)!))) {
        problems.push(`경험 ${i + 1} 버림: 사용자의 기록이 근거에 없음`);
        return false;
      }
      return true;
    })
    .map((e) => ({ ...e, source: sourceOf(e.recordIds) }));

  const bad = experiences.filter((e) => cardTextProblems(e.text).length);
  if (bad.length) {
    const fixed = await rewrapCards(bad.map((e) => e.text));
    bad.forEach((e, i) => (e.text = fixed[i]));
  }
  experiences.forEach((e, i) => cardTextProblems(e.text).forEach((x) => problems.push(`경험 ${i + 1}: ${x}`)));

  const feedbacks = data.feedbacks
    .map((f) => ({ ...f, recordIds: p.toDbIds(f.recordIds) }))
    .filter((f) => f.recordIds.length > 0)
    .map((f) => {
      // 어느 대화방·페이지인지는 AI가 아니라 근거 기록에서 정한다 (AI가 방 이름을 줄여 쓰는 일이 있다)
      const first = f.recordIds.map((id) => byId.get(id)).find((r) => r?.sourceTitle);
      const meta = first ? `${SOURCE_NAME[first.source]} ‘${first.sourceTitle}’` : f.meta;
      return { ...f, meta, source: sourceOf(f.recordIds) };
    });

  const digest: AiProjectDigest = { experiences, feedbacks, changes: data.changes, steps: data.steps, insight: data.insight };
  return { digest, problems, tokens };
}
