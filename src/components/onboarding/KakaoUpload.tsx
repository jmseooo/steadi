"use client";

import { useState, useTransition, type DragEvent } from "react";
import { previewKakaoFiles, saveKakaoFiles } from "@/lib/kakao/actions";
import { KAKAO_FILES, KAKAO_MAX_BYTES, type KakaoChoice, type KakaoRoom } from "@/lib/kakao/upload";
import { Button, Checkbox, Heading } from "./ui";

/*
 * 카톡 파일 올리기 (이슈 #3): 파일 고르기 → 대화방마다 "이 방에서 나는 누구인가요?" + AI 분석 동의 → 가져오기.
 * 내 이름과 동의를 한 화면에서 묻는다. 이름을 골라야 동의를 켤 수 있고, 동의하지 않은 방은 가져오지 않는다
 * (경험 카드는 내가 한 말로만 만들기 때문에, 나를 모르면 그 방에서 카드가 0장이 된다).
 * 저장은 제나의 서버 액션(src/lib/kakao/actions.ts), 주고받는 모양은 src/lib/kakao/upload.ts.
 * 배치는 서비스 목록 화면과 같다: (273, 200) 894×442, 왼쪽 제목·오른쪽 내용, 아래 버튼
 */

type Pick = { myName: string; agreed: boolean };
const CHIPS = 8; // 말한 사람 칩은 처음에 8명까지, 나머지는 "+N명"

// "10.13" (한국 날짜)
const day = (iso: string) => {
  const p = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
  return `${p.find((x) => x.type === "month")?.value}.${p.find((x) => x.type === "day")?.value}`;
};
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1024 / 1024).toFixed(1)}MB`);

export default function KakaoUpload({ onCancel, onSaved }: { onCancel: () => void; onSaved: (notice: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [rooms, setRooms] = useState<KakaoRoom[] | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const form = () => {
    const f = new FormData();
    files.forEach((file) => f.append(KAKAO_FILES, file));
    return f;
  };

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setError("");
    const txt = [...list].filter((f) => f.name.toLowerCase().endsWith(".txt"));
    if (txt.length < list.length) setError("카카오톡에서 내보낸 .txt 파일만 올릴 수 있어요.");
    // 같은 이름·크기 파일은 한 번만
    setFiles((now) => [...now, ...txt.filter((f) => !now.some((n) => n.name === f.name && n.size === f.size))]);
  };

  const total = files.reduce((n, f) => n + f.size, 0);
  const tooBig = total > KAKAO_MAX_BYTES;

  const preview = () =>
    start(async () => {
      setError("");
      const r = await previewKakaoFiles(form()).catch(() => null);
      if (!r) return setError("파일을 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      if (!r.ok) return setError(r.message);
      if (!r.rooms.length) return setError("파일에서 대화를 찾지 못했어요. 카카오톡에서 내보낸 대화 파일이 맞는지 확인해 주세요.");
      setRooms(r.rooms);
      // 전에 고른 이름·동의가 있으면 미리 골라 둔다 (처음 보는 방만 새로 묻는다)
      setPicks(Object.fromEntries(r.rooms.map((room) => [room.title, { myName: room.myName ?? "", agreed: Boolean(room.myName && room.agreed) }])));
    });

  const choices: KakaoChoice[] = (rooms ?? []).map((room) => ({ title: room.title, ...(picks[room.title] ?? { myName: "", agreed: false }) }));
  const agreed = choices.filter((c) => c.agreed && c.myName).length;

  const save = () =>
    start(async () => {
      setError("");
      const r = await saveKakaoFiles(form(), choices).catch(() => null);
      if (!r) return setError("가져오지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      if (!r.ok) return setError(r.message);
      onSaved(`카카오톡 대화방 ${r.rooms}개에서 기록 ${r.saved}개를 가져왔어요.`);
    });

  const pick = (title: string, next: Partial<Pick>) =>
    setPicks((p) => {
      const now = { ...(p[title] ?? { myName: "", agreed: false }), ...next };
      return { ...p, [title]: now.myName ? now : { ...now, agreed: false } };
    });

  return (
    <div className="absolute top-[200px] left-[273px] flex h-[442px] w-[894px] flex-col justify-between">
      <div className="flex min-h-0 justify-between">
        <div className="flex w-[379px] flex-col gap-[16px]">
          {rooms ? (
            <Heading
              title="대화방마다 나를 골라 주세요"
              desc={"스테디는 내가 한 말로만 경험을 정리해요.\n동의한 대화방의 기록만 AI로 분석하고, 동의하지 않은 방은 가져오지 않아요."}
            />
          ) : (
            <Heading
              title="카카오톡 대화 파일을 올려 주세요"
              desc={"대화방 설정의 ‘대화 내용 내보내기’로 저장한\n.txt 파일을 골라 주세요.\n여러 대화방을 한꺼번에 올릴 수 있어요."}
            />
          )}
          {error && (
            <p role="alert" className="text-[14px] leading-[20px] font-semibold text-[#ff4a65]">
              {error}
            </p>
          )}
        </div>

        {rooms ? (
          <RoomList rooms={rooms} picks={picks} onPick={pick} />
        ) : (
          <FilePicker files={files} total={total} tooBig={tooBig} onAdd={addFiles} onRemove={(i) => setFiles((f) => f.filter((_, j) => j !== i))} />
        )}
      </div>

      <div className="flex items-center justify-between">
        {rooms ? (
          <Button variant="secondary" className="w-[120px]" onClick={() => setRooms(null)} disabled={pending}>
            다시 고르기
          </Button>
        ) : (
          <Button variant="secondary" className="w-[85px]" onClick={onCancel} disabled={pending}>
            이전
          </Button>
        )}
        {rooms ? (
          <Button className="w-[240px]" disabled={agreed === 0 || pending} onClick={save}>
            {pending ? "가져오는 중…" : `동의한 대화방 ${agreed}개 가져오기`}
          </Button>
        ) : (
          <Button className="w-[240px]" disabled={files.length === 0 || tooBig || pending} onClick={preview}>
            {pending ? "파일 읽는 중…" : "대화방 확인하기"}
          </Button>
        )}
      </div>
    </div>
  );
}

// 파일 고르기: 눌러서 고르거나 끌어다 놓기, 고른 파일 목록
function FilePicker({
  files,
  total,
  tooBig,
  onAdd,
  onRemove,
}: {
  files: File[];
  total: number;
  tooBig: boolean;
  onAdd: (list: FileList | null) => void;
  onRemove: (index: number) => void;
}) {
  const [over, setOver] = useState(false);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    onAdd(e.dataTransfer.files);
  };

  return (
    <div className="flex w-[360px] flex-col gap-[16px]">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`flex h-[180px] cursor-pointer flex-col items-center justify-center gap-[6px] rounded-[24px] border border-dashed transition-colors duration-200 ${
          over ? "border-ink bg-white/70" : "border-disabled bg-white/40 hover:bg-white/60"
        }`}
      >
        <input
          type="file"
          accept=".txt,text/plain"
          multiple
          className="sr-only"
          onChange={(e) => {
            onAdd(e.target.files);
            e.target.value = ""; // 같은 파일을 지웠다 다시 골라도 다시 읽게
          }}
        />
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
          <path d="M11 15V3M6 8l5-5 5 5M3 15v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="#9ea1a6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-[15px] leading-[21px] font-semibold text-ink-sub">파일을 끌어 놓거나 눌러서 고르기</span>
        <span className="text-[13px] leading-[18px] font-medium text-ink-muted">.txt · 한 번에 {kb(KAKAO_MAX_BYTES)}까지</span>
      </label>

      {files.length > 0 && (
        <div className="flex flex-col gap-[8px]">
          <ul className="flex max-h-[120px] flex-col gap-[6px] overflow-y-auto">
            {files.map((f, i) => (
              <li key={`${f.name}-${f.size}`} className="flex items-center justify-between gap-[10px] px-[5px] text-[14px] leading-[20px] font-medium">
                <span className="truncate">{f.name}</span>
                <span className="flex shrink-0 items-center gap-[10px] text-ink-muted">
                  {kb(f.size)}
                  <button type="button" aria-label={`${f.name} 빼기`} onClick={() => onRemove(i)} className="flex size-[20px] items-center justify-center rounded-full bg-disabled">
                    <svg width="8" height="8" viewBox="0 0 12 12" fill="none" aria-hidden>
                      <path d="M1 1L11 11M11 1L1 11" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <p className={`px-[5px] text-[13px] leading-[18px] font-medium ${tooBig ? "text-[#ff4a65]" : "text-disabled"}`}>
            {tooBig ? `합쳐서 ${kb(total)}예요. ${kb(KAKAO_MAX_BYTES)}까지 나눠서 올려 주세요.` : `파일 ${files.length}개 · ${kb(total)}`}
          </p>
        </div>
      )}
    </div>
  );
}

// 대화방 목록: 방마다 말한 사람 칩에서 나를 고르고, 동의 체크
function RoomList({
  rooms,
  picks,
  onPick,
}: {
  rooms: KakaoRoom[];
  picks: Record<string, Pick>;
  onPick: (title: string, next: Partial<Pick>) => void;
}) {
  const [more, setMore] = useState<string[]>([]); // 말한 사람을 모두 펼친 방
  const chip = "h-[30px] rounded-full px-[12px] text-[13px] leading-[19.5px] font-semibold transition-colors duration-200 hover:scale-[1.04]";

  return (
    <ul className="flex max-h-[340px] w-[449px] flex-col gap-[12px] overflow-y-auto pr-[4px]">
      {rooms.map((room) => {
        const p = picks[room.title] ?? { myName: "", agreed: false };
        const open = more.includes(room.title);
        const shown = open ? room.authors : room.authors.slice(0, CHIPS);
        return (
          <li key={room.title} className="flex flex-col gap-[12px] rounded-[20px] bg-white/60 p-[18px]">
            <div className="flex items-baseline justify-between gap-[10px]">
              <span className="truncate text-[15px] leading-[21px] font-bold text-[#292c2d]">{room.title}</span>
              <span className="shrink-0 text-[13px] leading-[18px] font-medium text-ink-muted">
                메시지 {room.messages.toLocaleString("ko-KR")}개 · {day(room.from)} ~ {day(room.to)}
              </span>
            </div>

            <div className="flex flex-col gap-[8px]" role="radiogroup" aria-label={`${room.title}에서 나는 누구인가요?`}>
              <span className="text-[13px] leading-[18px] font-semibold text-ink-sub">이 방에서 나는 누구인가요?</span>
              <div className="flex flex-wrap gap-[6px]">
                {shown.map((a) => {
                  const on = p.myName === a.name;
                  return (
                    <button
                      key={a.name}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => onPick(room.title, { myName: on ? "" : a.name })}
                      className={`${chip} ${on ? "bg-ink text-white" : "bg-[rgba(41,44,45,0.06)] text-ink-sub"}`}
                    >
                      {a.name}
                    </button>
                  );
                })}
                {room.authors.length > CHIPS && (
                  <button
                    type="button"
                    onClick={() => setMore((m) => (open ? m.filter((t) => t !== room.title) : [...m, room.title]))}
                    className={`${chip} text-ink-muted`}
                  >
                    {open ? "접기" : `+${room.authors.length - CHIPS}명`}
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              aria-pressed={p.agreed}
              disabled={!p.myName}
              onClick={() => onPick(room.title, { agreed: !p.agreed })}
              className="flex items-center gap-[10px] text-left text-[13px] leading-[18px] font-medium text-ink-sub disabled:opacity-40 enabled:hover:scale-[1.02]"
            >
              <Checkbox checked={p.agreed} />이 대화방 기록을 AI로 분석하는 데 동의해요
            </button>
          </li>
        );
      })}
    </ul>
  );
}
