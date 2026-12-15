import { notFound } from "next/navigation";
import { KAKAO_UPLOAD_READY } from "@/lib/kakao/upload";
import { SOURCE_NAME, type SourceApp } from "@/lib/model";
import { PHOTO_UPLOAD_READY } from "@/lib/photos/screen";
import { createClient } from "@/lib/supabase/server";
import Buttons from "./Buttons";
import { FLOW, UPDATED, type Live, type Part, type State } from "./progress";

/*
 * 진행 현황판 (로컬 개발 전용, 배포에서는 404): http://localhost:3120/dev/status
 * 위: 핵심 흐름 단계마다 누가 어디까지 만들었는지 (progress.ts, 코드로 알 수 있는 건 실제 값)
 * 각 단계 아래: 지금 로그인한 내 계정에 그 단계 데이터가 실제로 들어갔는지 (DB에서 셈)
 * 아래: 내 컴퓨터 설정(키가 있는지만, 값은 안 보임) · 시험 버튼
 */

export const dynamic = "force-dynamic";

type Check = { ok: boolean; text: string };

const STATE: Record<State, { label: string; dot: string; chip: string }> = {
  done: { label: "됨", dot: "bg-[#22a06b]", chip: "bg-[#e3f5ec] text-[#16794f]" },
  doing: { label: "만드는 중", dot: "bg-[#f5a524]", chip: "bg-[#fff4dc] text-[#9a6200]" },
  todo: { label: "시작 전", dot: "bg-[#c4c7cc]", chip: "bg-[#f0f1f3] text-[#6b6f76]" },
};

const has = (...names: string[]) => names.every((n) => Boolean(process.env[n]));

export default async function Page() {
  if (process.env.NODE_ENV !== "development") notFound();

  const env = {
    supabase: has("NEXT_PUBLIC_APP_SUPABASE_URL", "NEXT_PUBLIC_APP_SUPABASE_PUBLISHABLE_KEY"),
    gemini: has("GEMINI_API_KEY"),
    notion: has("NOTION_CLIENT_ID", "NOTION_CLIENT_SECRET"),
    secret: has("SUPABASE_SECRET_KEY"),
  };

  // 코드로 알 수 있는 진행: 준비 표시가 켜졌으면 "됨"
  const flow = FLOW.map((s) => ({
    ...s,
    parts: s.parts.map((p): Part => {
      if (p.label === "카톡 저장·동의" && KAKAO_UPLOAD_READY) return { ...p, state: "done", note: undefined };
      if (p.label === "사진 동의 저장" && PHOTO_UPLOAD_READY) return { ...p, state: "done", note: undefined };
      return p;
    }),
  }));

  const { live, user } = env.supabase ? await readLive() : { live: null, user: null };
  const all = flow.flatMap((s) => s.parts);
  const count = (st: State) => all.filter((p) => p.state === st).length;

  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-[28px] px-[28px] py-[40px] text-[14px] text-[#1f2124]">
      <header className="flex flex-wrap items-end justify-between gap-[16px]">
        <div>
          <h1 className="text-[26px] font-bold">Steadi MVP 진행 현황</h1>
          <p className="mt-[4px] text-[#6b6f76]">
            핵심 흐름 단계마다 누가 어디까지 만들었는지, 그리고 <b>지금 내 계정</b>에서 실제로 되는지. 진행 표는 {UPDATED} 기준
          </p>
        </div>
        <div className="flex gap-[8px]">
          {(["done", "doing", "todo"] as State[]).map((st) => (
            <span key={st} className={`rounded-full px-[12px] py-[6px] font-semibold ${STATE[st].chip}`}>
              {STATE[st].label} {count(st)}
            </span>
          ))}
        </div>
      </header>

      <Bar done={count("done")} doing={count("doing")} total={all.length} />

      <ol className="grid grid-cols-1 gap-[14px] md:grid-cols-2 xl:grid-cols-4">
        {flow.map((s, i) => {
          const c = live?.[s.live];
          return (
            <li key={s.title} className="flex flex-col gap-[12px] rounded-[20px] border border-black/8 bg-white p-[18px] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div>
                <p className="text-[12px] font-semibold text-[#9ea1a6]">{i + 1}단계</p>
                <h2 className="text-[17px] font-bold">{s.title}</h2>
                <p className="mt-[2px] text-[12.5px] leading-[18px] text-[#6b6f76]">{s.desc}</p>
              </div>
              <ul className="flex flex-col gap-[7px]">
                {s.parts.map((p) => (
                  <li key={p.label} className="flex items-start gap-[8px]">
                    <span className={`mt-[5px] size-[8px] shrink-0 rounded-full ${STATE[p.state].dot}`} />
                    <span className="min-w-0 flex-1 leading-[18px]">
                      {p.label} <span className="text-[#9ea1a6]">· {p.who}</span>
                      {p.note && <span className="block text-[12px] text-[#9ea1a6]">{p.note}</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-[8px] py-[2px] text-[11.5px] font-semibold ${STATE[p.state].chip}`}>
                      {STATE[p.state].label}
                    </span>
                  </li>
                ))}
              </ul>
              <div
                className={`mt-auto rounded-[12px] px-[12px] py-[9px] text-[12.5px] leading-[18px] ${
                  !c ? "bg-[#f6f7f8] text-[#9ea1a6]" : c.ok ? "bg-[#e3f5ec] text-[#16794f]" : "bg-[#f6f7f8] text-[#6b6f76]"
                }`}
              >
                <b>내 계정</b> {c ? `${c.ok ? "✓" : "–"} ${c.text}` : "로그인하면 보여요"}
              </div>
            </li>
          );
        })}
      </ol>

      <section className="grid grid-cols-1 gap-[14px] md:grid-cols-2">
        <div className="rounded-[20px] border border-black/8 bg-white p-[18px]">
          <h2 className="text-[16px] font-bold">내 컴퓨터 설정</h2>
          <p className="mt-[2px] text-[12.5px] text-[#6b6f76]">.env.local에 키가 있는지만 봐요 (값은 안 보여요)</p>
          <ul className="mt-[12px] flex flex-col gap-[8px]">
            <EnvRow ok={env.supabase} name="Supabase 주소·키" why="없으면 로그인·DB 전부 안 돼요 — 민서에게" />
            <EnvRow ok={env.gemini} name="Gemini 키" why="AI 묶기·목표 대화·정리 — aistudio.google.com/apikey 에서 각자" />
            <EnvRow ok={env.notion} name="노션 키 2개" why="노션 연결 — 민서에게. 서버는 꼭 3120 포트로" />
            <EnvRow ok={env.secret} name="Supabase secret 키" why="첫 정리·아래 시험 버튼 (AI 결과 표 쓰기) — 민서 컴퓨터에만" />
          </ul>
        </div>
        <div className="rounded-[20px] border border-black/8 bg-white p-[18px]">
          <h2 className="text-[16px] font-bold">시험 버튼</h2>
          <p className="mt-[2px] text-[12.5px] text-[#6b6f76]">
            {user ? `지금: ${user}` : "로그인 안 됨"} — 결과는 실제 DB에 저장되고, 위 ‘내 계정’ 칸이 바뀌어요
          </p>
          <Buttons loggedIn={Boolean(user)} canAi={env.gemini && env.secret} />
        </div>
      </section>
    </main>
  );
}

function Bar({ done, doing, total }: { done: number; doing: number; total: number }) {
  const pct = (n: number) => `${(n / total) * 100}%`;
  return (
    <div className="flex flex-col gap-[6px]">
      <div className="flex h-[10px] overflow-hidden rounded-full bg-[#f0f1f3]">
        <div className="bg-[#22a06b]" style={{ width: pct(done) }} />
        <div className="bg-[#f5a524]" style={{ width: pct(doing) }} />
      </div>
      <p className="text-[12.5px] text-[#6b6f76]">
        전체 {total}조각 중 {done}개 됨 ({Math.round((done / total) * 100)}%)
      </p>
    </div>
  );
}

function EnvRow({ ok, name, why }: { ok: boolean; name: string; why: string }) {
  return (
    <li className="flex items-start gap-[8px]">
      <span className={`mt-[1px] text-[13px] font-bold ${ok ? "text-[#16794f]" : "text-[#c4c7cc]"}`}>{ok ? "✓" : "✕"}</span>
      <span className="leading-[18px]">
        {name} {!ok && <span className="block text-[12px] text-[#9ea1a6]">{why}</span>}
      </span>
    </li>
  );
}

/** 로그인한 내 계정의 단계별 데이터 (사용자 권한 — RLS로 내 것만 보인다) */
async function readLive(): Promise<{ live: Record<Live, Check> | null; user: string | null }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { live: null, user: null };
  const provider = String((claims.app_metadata as { provider?: string } | undefined)?.provider ?? "");
  const how = claims.is_anonymous ? "시험 계정" : provider === "google" ? "구글" : provider === "kakao" ? "카카오" : provider || "로그인";
  const user = `${how}${typeof claims.email === "string" && claims.email ? ` (${claims.email})` : ""}`;

  // 표의 내 줄 수 (notEmpty: 이 칸이 빈 글이 아닌 줄만)
  const n = async (table: string, notEmpty?: string) => {
    const q = supabase.from(table).select("id", { count: "exact", head: true });
    const { count } = await (notEmpty ? q.neq(notEmpty, "") : q);
    return count ?? 0;
  };
  const [records, connections, projects, goals, cards, feedbacks, changes, drafts, connected, lastHistory] = await Promise.all([
    supabase.from("raw_records").select("source").limit(10000),
    supabase.from("connections").select("service, status"),
    n("projects"),
    n("projects", "goal"),
    n("experience_cards"),
    n("feedbacks"),
    n("changes"),
    n("changes", "draft"),
    n("connected_cards"),
    supabase.from("history").select("at").order("at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const bySource = new Map<string, number>();
  for (const r of records.data ?? []) bySource.set(r.source, (bySource.get(r.source) ?? 0) + 1);
  const recordText = [...bySource].map(([s, c]) => `${SOURCE_NAME[s as SourceApp] ?? s} ${c}`).join(" · ");
  const conns = (connections.data ?? []).map((c) => `${SOURCE_NAME[c.service as SourceApp] ?? c.service} ${c.status === "on" ? "연결됨" : c.status === "error" ? "확인 필요" : "해제"}`);
  const last = lastHistory.data?.at ? new Date(lastHistory.data.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }) : null;

  return {
    user,
    live: {
      login: { ok: true, text: `${how}${how === "시험 계정" ? "으로" : "로"} 로그인됨` },
      records: {
        ok: bySource.size > 0,
        text: bySource.size ? `기록 ${recordText}${conns.length ? ` / ${conns.join(", ")}` : ""}` : `저장된 기록 없음${conns.length ? ` / ${conns.join(", ")}` : ""}`,
      },
      projects: { ok: projects > 0, text: projects ? `프로젝트 ${projects}개` : "프로젝트 없음" },
      goals: { ok: goals > 0, text: goals ? `목표 정한 프로젝트 ${goals}개` : "목표 정한 프로젝트 없음" },
      cards: { ok: cards > 0, text: cards ? `경험 카드 ${cards}장 · 피드백 ${feedbacks}개` : "경험 카드 없음" },
      screens: {
        ok: changes + cards > 0,
        text: `변경 카드 ${changes}개 (초안 있음 ${drafts}) · 연결된 경험 ${connected}개`,
      },
      nightly: { ok: Boolean(last), text: last ? `마지막 정리 ${last}` : "아직 정리 기록 없음" },
    },
  };
}
