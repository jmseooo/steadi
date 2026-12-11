"use client";

/* eslint-disable @next/next/no-img-element -- 미리 보기는 잠깐 쓰는 서명 주소·브라우저 blob이라 next/image 최적화를 거치지 않는다 */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { deletePhoto, updatePhotoDescription } from "@/lib/photos/actions";
import { photoUrls, uploadPhoto } from "@/lib/photos/upload";
import { listMyPhotos, type LabPhoto } from "./actions";

/*
 * 사진 업로드 시험 (로컬 개발 전용)
 * 1) 사진 고르기(여러 장) → 장마다 설명 적기 2) 올리기: 줄이기 → 내 폴더 → 기록 저장 3) 내 사진: 설명 고치기·지우기
 * 005_photos.sql(버킷·정책·media_path)이 실행돼야 동작한다
 */

const box = "rounded-[20px] border border-black/10 bg-white p-[20px]";
const btn = "rounded-full bg-[#292c2d] px-[18px] py-[10px] text-[14px] font-semibold text-white disabled:opacity-40";
const sub = "text-[13px] text-black/45";
const input = "rounded-[10px] border border-black/15 px-[12px] py-[8px] text-[14px]";

type Picked = { key: string; file: File; preview: string; description: string };
const kb = (n: number) => `${Math.round(n / 1024).toLocaleString()}KB`;

export default function PhotoLab({ user }: { user: { id: string; name: string } | null }) {
  const [pending, start] = useTransition();
  const [log, setLog] = useState<string[]>([]);
  const [title, setTitle] = useState("밴드 공연");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [photos, setPhotos] = useState<LabPhoto[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const say = (line: string) => setLog((l) => [...l, `${new Date().toLocaleTimeString("ko-KR")}  ${line}`]);

  const refresh = useCallback(async () => {
    const r = await listMyPhotos();
    if (!r.ok) return say(`내 사진 읽기 실패: ${r.message}`);
    setPhotos(r.photos);
    setDrafts(Object.fromEntries(r.photos.map((p) => [p.id, p.text])));
    try {
      setUrls(await photoUrls(r.photos.map((p) => p.path)));
    } catch (e) {
      say(`미리 보기 주소 실패: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => {
    if (user) start(refresh);
  }, [user, refresh]);

  // 고른 사진 미리 보기 주소(blob:)는 새로 고를 때와 페이지를 떠날 때 정리
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const pick = (files: FileList | null) => {
    previews.current.forEach((u) => URL.revokeObjectURL(u));
    const next = [...(files ?? [])].map((file) => ({ key: `${file.name}-${file.lastModified}`, file, preview: URL.createObjectURL(file), description: "" }));
    previews.current = next.map((p) => p.preview);
    setPicked(next);
  };

  const upload = () =>
    start(async () => {
      for (const p of picked) {
        const r = await uploadPhoto(p.file, { description: p.description, title });
        say(r.ok ? `${p.file.name}: ${kb(p.file.size)} → ${kb(r.bytes)} (${r.width}×${r.height}) 올림 · ${r.path.split("/")[1]}` : `${p.file.name}: 실패 — ${r.message}`);
      }
      setPicked([]);
      await refresh();
    });

  if (!user)
    return (
      <main className="mx-auto max-w-[760px] p-[24px]">
        <p className={box}>
          로그인이 필요해요 → <a className="underline" href="/api/dev/login?next=/dev/photos">시험용 로그인</a>
        </p>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-[16px] p-[24px] text-[14px]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-[20px] font-bold">사진 업로드 시험</h1>
        <p className={sub}>
          {user.name || "이름 없음"} ({user.id}) · <Link href="/dev/onboarding" className="underline">온보딩 시험</Link> ·{" "}
          <a href="/api/dev/login?logout=1" className="underline">로그아웃</a>
        </p>
      </header>

      <section className={box}>
        <h2 className="font-bold">1. 사진 고르기</h2>
        <p className={sub}>긴 변 1600px·webp로 줄여 photos/내 id/ 에 올려요. 설명은 적어도 되고 비워 두면 새벽 배치가 AI로 채워요 (PR #10)</p>
        <div className="mt-[10px] flex flex-wrap items-center gap-[8px]">
          <label className="flex items-center gap-[6px]">
            묶음 이름 <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <input type="file" accept="image/*" multiple disabled={pending} onChange={(e) => pick(e.target.files)} />
        </div>
        {picked.length > 0 && (
          <ul className="mt-[12px] flex flex-col gap-[10px]">
            {picked.map((p, i) => (
              <li key={p.key} className="flex gap-[10px]">
                <img src={p.preview} alt="" className="size-[72px] rounded-[10px] object-cover" />
                <div className="flex flex-1 flex-col gap-[4px]">
                  <p className={sub}>
                    {p.file.name} · {kb(p.file.size)} · {p.file.type || "형식 모름"}
                  </p>
                  <textarea
                    className={`${input} h-[56px]`}
                    placeholder="사진 설명 (비워 두면 새벽에 AI가 채워요)"
                    value={p.description}
                    onChange={(e) => setPicked((all) => all.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <button className={`${btn} mt-[12px]`} disabled={pending || !picked.length} onClick={upload}>
          {picked.length}장 올리기
        </button>
      </section>

      <section className={box}>
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">2. 내 사진 ({photos.length})</h2>
          <button className="underline" disabled={pending} onClick={() => start(refresh)}>
            새로 읽기
          </button>
        </div>
        <ul className="mt-[12px] flex flex-col gap-[12px]">
          {photos.map((p) => (
            <li key={p.id} className="flex gap-[10px]">
              {urls[p.path] ? <img src={urls[p.path]} alt="" className="size-[96px] rounded-[10px] object-cover" /> : <div className="size-[96px] rounded-[10px] bg-black/5" />}
              <div className="flex flex-1 flex-col gap-[4px]">
                <p className={sub}>
                  {p.title} · {new Date(p.at).toLocaleString("ko-KR")} · {p.analyzed ? "AI가 읽음" : "아직 안 읽음"}
                </p>
                <textarea className={`${input} h-[56px]`} placeholder="설명 없음 — 새벽에 AI가 채워요" value={drafts[p.id] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))} />
                <div className="flex gap-[8px]">
                  <button
                    className={btn}
                    disabled={pending || drafts[p.id] === p.text}
                    onClick={() =>
                      start(async () => {
                        const r = await updatePhotoDescription(p.id, drafts[p.id] ?? "");
                        say(r.ok ? "설명 고침 (새벽 배치가 다시 읽음)" : `설명 고치기 실패: ${r.message}`);
                        await refresh();
                      })
                    }
                  >
                    설명 저장
                  </button>
                  <button
                    className="rounded-full border border-black/15 px-[18px] py-[10px] disabled:opacity-40"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const r = await deletePhoto(p.id);
                        say(r.ok ? "사진·기록 지움" : `지우기 실패: ${r.message}`);
                        await refresh();
                      })
                    }
                  >
                    지우기
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-bold">기록</h2>
        <pre className="mt-[8px] max-h-[240px] overflow-auto text-[12px] whitespace-pre-wrap">{log.join("\n") || "—"}</pre>
      </section>
    </main>
  );
}
