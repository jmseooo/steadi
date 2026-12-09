"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  answerProjectGoal,
  askProjectGoal,
  digestNewProjects,
  groupMyRecords,
  type OnboardingProject,
} from "@/lib/onboarding/actions";
import { setNotionStatus, uploadSample } from "./actions";

/*
 * 온보딩 시험 (로컬 개발 전용)
 * 0) 새 시험 사용자 1) 시험 기록 저장 2) 프로젝트 묶기 3) 프로젝트마다 목표 대화 4) 첫 정리 → 실제 화면에서 확인
 * 실패는 { ok: false, error, message } — 화면은 error(login·busy·no-records·not-found·failed)로 문구를 고른다
 */

const box = "rounded-[20px] border border-black/10 bg-white p-[20px]";
const btn = "rounded-full bg-[#292c2d] px-[18px] py-[10px] text-[14px] font-semibold text-white disabled:opacity-40";
const sub = "text-[13px] text-black/45";
const input = "rounded-[10px] border border-black/15 px-[12px] py-[8px] text-[14px]";

type Goal = { ask?: string; answer: string; reflected?: string; goal?: string };
type Result = { id: string; status: string; cards: number };

export default function OnboardingLab({ samples, user }: { samples: string[]; user: { id: string; name: string } | null }) {
  const [sample, setSample] = useState(samples[0]);
  const [myName, setMyName] = useState("민서");
  const [pending, start] = useTransition();
  const [log, setLog] = useState<string[]>([]);
  const [projects, setProjects] = useState<OnboardingProject[]>([]);
  const [goals, setGoals] = useState<Record<string, Goal>>({});
  const [results, setResults] = useState<Result[] | null>(null);

  const say = (line: string) => setLog((l) => [...l, `${new Date().toLocaleTimeString("ko-KR")}  ${line}`]);
  // 서버 액션을 부르고 걸린 시간·실패를 기록한다
  const run = (label: string, fn: () => Promise<void>) =>
    start(async () => {
      const t = Date.now();
      say(`${label} 시작`);
      try {
        await fn();
      } catch (e) {
        say(`${label} 오류: ${(e as Error).message}`);
      }
      say(`${label} 끝 (${Math.round((Date.now() - t) / 100) / 10}초)`);
    });
  const setGoal = (id: string, g: Partial<Goal>) => setGoals((all) => ({ ...all, [id]: { ...(all[id] ?? { answer: "" }), ...g } }));

  return (
    <main className="mx-auto flex max-w-[860px] flex-col gap-[16px] px-[24px] py-[40px] text-[15px]">
      <h1 className="text-[24px] font-bold">온보딩 시험</h1>
      <p className={sub}>실제 서버 액션으로 묶기 → 목표 대화 → 첫 정리를 차례로 해 봐요. 결과는 실제 DB에 저장돼요 (시험 사용자 계정).</p>

      <section className={box}>
        <h2 className="font-bold">0. 로그인</h2>
        <p className="mt-[6px]">
          {user ? `시험 사용자 ${user.id}… (${user.name || "이름 없음"})` : "로그인 안 됨"}
        </p>
        <div className="mt-[10px] flex gap-[8px]">
          <a className={btn} href="/api/dev/login?logout=1&next=/dev/onboarding">
            새 시험 사용자로 시작
          </a>
          {!user && (
            <a className={btn} href="/api/dev/login?next=/dev/onboarding">
              로그인
            </a>
          )}
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold">1. 시험 기록 저장</h2>
        <p className={sub}>
          실제 서비스에서는 카톡 파일 업로드·노션 연결 자리. 대화방 속 내 이름이 없으면 단톡방에서 내 말을 못 찾아 카드가 안 생겨요
        </p>
        <div className="mt-[10px] flex gap-[8px]">
          <select className={input} value={sample} onChange={(e) => setSample(e.target.value)}>
            {samples.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input className={input} value={myName} placeholder="대화방 속 내 이름" onChange={(e) => setMyName(e.target.value)} />
          <button
            className={btn}
            disabled={!user || pending}
            onClick={() =>
              run("기록 저장", async () => {
                const r = await uploadSample(sample, myName);
                if (!r.ok) return say(r.message);
                say(`저장 ${r.saved} · 건너뜀 ${r.skipped} · 갱신 ${r.updated}`);
                if (myName.trim() && r.rooms.length) say(`대화방 ${r.rooms.join(", ")}에서 내 이름 = ${myName.trim()}`);
              })
            }
          >
            저장
          </button>
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold">2. 프로젝트 묶기 — groupMyRecords()</h2>
        <button
          className={`${btn} mt-[10px]`}
          disabled={!user || pending}
          onClick={() =>
            run("묶기", async () => {
              const r = await groupMyRecords();
              if (!r.ok) return say(`실패 ${r.error}: ${r.message}`);
              setProjects(r.projects);
              say(`프로젝트 ${r.projects.length}개 · 남은 기록 ${r.leftover}개`);
            })
          }
        >
          묶기
        </button>
      </section>

      {projects.length > 0 && (
        <section className={box}>
          <h2 className="font-bold">3. 목표 대화 — askProjectGoal · answerProjectGoal</h2>
          <ul className="mt-[10px] flex flex-col gap-[14px]">
            {projects.map((p) => {
              const g = goals[p.id] ?? { answer: "" };
              return (
                <li key={p.id} className="rounded-[14px] bg-black/[0.03] p-[14px]">
                  <p className="font-semibold">
                    {p.name} <span className={sub}>· {p.color} · 기록 {p.records}개</span>
                  </p>
                  <p className={sub}>{p.intro}</p>
                  <p className="mt-[4px] text-[14px]">목표: {g.goal ?? p.goal}</p>
                  {!g.ask ? (
                    <button
                      className={`${btn} mt-[8px]`}
                      disabled={pending}
                      onClick={() =>
                        run(`${p.name} 질문`, async () => {
                          const r = await askProjectGoal(p.id);
                          if (!r.ok) return say(`실패 ${r.error}: ${r.message}`);
                          setGoal(p.id, { ask: r.ask });
                        })
                      }
                    >
                      목표 질문 받기
                    </button>
                  ) : (
                    <div className="mt-[8px] flex flex-col gap-[6px]">
                      <p className="whitespace-pre-line font-semibold">{g.ask}</p>
                      {g.reflected ? (
                        <p className="text-[14px] text-[#0365a1]">{g.reflected}</p>
                      ) : (
                        <div className="flex gap-[8px]">
                          <input
                            className={`${input} flex-1`}
                            value={g.answer}
                            placeholder="답 적기"
                            onChange={(e) => setGoal(p.id, { answer: e.target.value })}
                          />
                          <button
                            className={btn}
                            disabled={pending || !g.answer.trim()}
                            onClick={() =>
                              run(`${p.name} 답`, async () => {
                                const r = await answerProjectGoal(p.id, g.ask!, g.answer);
                                if (!r.ok) return say(`실패 ${r.error}: ${r.message}`);
                                setGoal(p.id, { reflected: r.reflected, goal: r.goal });
                              })
                            }
                          >
                            보내기
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {projects.length > 0 && (
        <section className={box}>
          <h2 className="font-bold">4. 첫 정리 — digestNewProjects(id들)</h2>
          <p className={sub}>프로젝트 하나에 15초쯤. 목표 대화는 건너뛰어도 돼요</p>
          <button
            className={`${btn} mt-[10px]`}
            disabled={pending}
            onClick={() =>
              run("첫 정리", async () => {
                const r = await digestNewProjects(projects.map((p) => p.id));
                if (!r.ok) return say(`실패 ${r.error}: ${r.message}`);
                setResults(r.results);
              })
            }
          >
            첫 정리
          </button>
          {results && (
            <ul className="mt-[10px] flex flex-col gap-[4px] text-[14px]">
              {results.map((r) => (
                <li key={r.id}>
                  {projects.find((p) => p.id === r.id)?.name}: {r.status} · 경험 카드 {r.cards}장
                </li>
              ))}
              <li className="mt-[8px] flex gap-[12px] font-semibold underline">
                <Link href="/">홈</Link>
                <Link href="/projects">프로젝트</Link>
                <Link href="/connection">커넥션</Link>
              </li>
            </ul>
          )}
        </section>
      )}

      <section className={box}>
        <h2 className="font-bold">+ 노션 연결 상태 시험 — getServiceConnections · getReconnectAlerts</h2>
        <p className={sub}>노션 키 없이 내 노션 연결 줄만 바꿔요. 끊긴 상태로 만든 뒤 Profile 서비스 연결·알림에서 ‘연결 확인 필요’가 보이는지 확인</p>
        <div className="mt-[10px] flex flex-wrap gap-[8px]">
          {([["error", "끊긴 상태 만들기"], ["on", "연결됨으로"], ["off", "해제됨으로"]] as const).map(([status, label]) => (
            <button
              key={status}
              className={btn}
              disabled={pending || !user}
              onClick={() =>
                run(`노션 ${label}`, async () => {
                  const r = await setNotionStatus(status);
                  say(r.ok ? `노션 연결 상태 → ${status}` : `실패: ${r.message}`);
                })
              }
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <pre className="rounded-[14px] bg-[#292c2d] p-[14px] text-[12px] leading-[1.6] whitespace-pre-wrap text-white/85">
        {log.join("\n") || "기록"}
      </pre>
    </main>
  );
}
