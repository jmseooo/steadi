"use client";
/* eslint-disable @next/next/no-img-element -- 고른 사진 미리 보기는 브라우저 blob 주소라 next/image 최적화를 거치지 않는다 */

import { useEffect, useRef, useState, type DragEvent } from "react";
import { savePhotoConsent } from "@/lib/photos/consent";
import { PHOTO_MAX_COUNT } from "@/lib/photos/screen";
import { uploadPhoto } from "@/lib/photos/upload";
import { Button, Checkbox, Heading } from "./ui";

/*
 * 사진 올리기 (온보딩 서비스 목록 → 사진): 사진 고르기 → 어떤 활동의 사진인지(묶음 이름) → 사진마다 설명(선택) → AI 분석 동의 → 올리기.
 * 설명을 비워 두면 새벽 배치가 사진을 보고 채우고, 사용자는 나중에 고칠 수 있다 (PR #10 민서·윤진).
 * 동의 저장은 제나(src/lib/photos/consent.ts), 줄이기·올리기는 윤진(src/lib/photos/upload.ts).
 * 배치는 카톡 파일 올리기와 같다: (273, 200) 894×442, 왼쪽 제목·입력·동의, 오른쪽 사진, 아래 버튼
 */

type Picked = { key: string; file: File; preview: string; description: string };

export default function PhotoUpload({ onCancel, onSaved }: { onCancel: () => void; onSaved: (notice: { ok: boolean; text: string }) => void }) {
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [title, setTitle] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const busy = progress !== null;

  // 미리 보기 주소(blob:)는 화면을 떠날 때 정리
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = (list: FileList | null) => {
    if (!list) return;
    // HEIC(아이폰 원본)는 크롬 등에서 줄이지 못해 올리기에서 실패한다 → 고를 때 미리 빼고 알려 준다.
    // 아이폰 사파리는 고를 때 JPEG로 바꿔 주므로 accept는 image/* 그대로 둔다
    const all = [...list];
    const heic = all.filter(isHeic);
    const images = all.filter((f) => f.type.startsWith("image/") && !isHeic(f));
    const notes: string[] = [];
    if (heic.length) notes.push(`HEIC 사진 ${heic.length}장은 아직 못 올려요. JPEG로 바꿔서 올려 주세요. 아이폰은 사진 보관함에서 고르면 자동으로 바뀌어요.`);
    if (images.length + heic.length < all.length) notes.push("사진 파일만 올릴 수 있어요.");
    const fresh = images.filter((f) => !photos.some((p) => p.key === `${f.name}-${f.size}-${f.lastModified}`));
    const room = PHOTO_MAX_COUNT - photos.length;
    if (fresh.length > room) notes.push(`한 번에 ${PHOTO_MAX_COUNT}장까지 올릴 수 있어요.`);
    setError(notes.join(" "));
    const next = fresh.slice(0, Math.max(0, room)).map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: `${file.name}-${file.size}-${file.lastModified}`, file, preview, description: "" };
    });
    setPhotos((now) => [...now, ...next]);
  };

  const remove = (key: string) => setPhotos((now) => now.filter((p) => p.key !== key));
  const describe = (key: string, description: string) => setPhotos((now) => now.map((p) => (p.key === key ? { ...p, description } : p)));

  const name = title.trim();
  const ready = photos.length > 0 && name.length > 0 && agreed;

  const upload = async () => {
    setError("");
    // 동의를 먼저 저장한다. 실패하면 사진을 하나도 올리지 않는다
    const consent = await savePhotoConsent(name).catch(() => null);
    if (!consent) return setError("올리지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    if (!consent.ok) return setError(consent.message);

    setProgress({ done: 0, total: photos.length });
    const failed: Picked[] = [];
    let lastMessage = "";
    for (const [i, p] of photos.entries()) {
      const r = await uploadPhoto(p.file, { description: p.description.trim(), title: name }).catch(() => null);
      if (!r?.ok) {
        failed.push(p);
        lastMessage = r?.message ?? "사진을 올리지 못했어요";
      }
      setProgress({ done: i + 1, total: photos.length });
    }
    setProgress(null);

    const saved = photos.length - failed.length;
    if (saved === 0) {
      setError(`사진을 올리지 못했어요. ${lastMessage}`);
      return;
    }
    // 올리지 못한 사진은 서비스 목록 안내에 함께 적는다 (다시 고르면 된다)
    onSaved({
      ok: failed.length === 0,
      text:
        failed.length === 0
          ? `‘${name}’ 사진 ${saved}장을 올렸어요. 내일 아침까지 정리해 둘게요.`
          : `‘${name}’ 사진 ${saved}장을 올렸고, ${failed.length}장은 올리지 못했어요. (${lastMessage})`,
    });
  };

  return (
    <div className="absolute top-[200px] left-[273px] flex h-[442px] w-[894px] flex-col justify-between">
      <div className="flex min-h-0 justify-between">
        <div className="flex w-[379px] flex-col gap-[24px]">
          <Heading title="사진을 올려 주세요" desc={"활동을 담은 사진을 골라 주세요.\n사진 속 위치·기기 정보는 지우고 올려요."} />

          <label className="flex flex-col gap-[8px]">
            <span className="text-[14px] leading-[20px] font-semibold text-ink-sub">어떤 활동의 사진인가요?</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={40}
              disabled={busy}
              placeholder="예: 밴드 동아리 공연"
              className="h-[46px] rounded-[14px] border border-toggle bg-white/70 px-[16px] text-[15px] leading-[21px] font-medium text-ink outline-none placeholder:text-disabled focus:border-ink"
            />
          </label>

          <button
            type="button"
            aria-pressed={agreed}
            disabled={busy}
            onClick={() => setAgreed((a) => !a)}
            className="flex items-center gap-[10px] text-left text-[14px] leading-[20px] font-medium text-ink-sub enabled:hover:scale-[1.02]"
          >
            <Checkbox checked={agreed} />이 사진들을 AI로 분석하는 데 동의해요
          </button>

          {error && (
            <p role="alert" className="text-[14px] leading-[20px] font-semibold text-[#ff4a65]">
              {error}
            </p>
          )}
        </div>

        <div className="flex w-[449px] min-h-0 flex-col gap-[12px]">
          <DropZone compact={photos.length > 0} disabled={busy} onAdd={add} />
          {photos.length > 0 && (
            <>
              <ul className="flex max-h-[262px] flex-col gap-[10px] overflow-y-auto pr-[4px]">
                {photos.map((p) => (
                  <li key={p.key} className="flex items-center gap-[12px] rounded-[16px] bg-white/60 p-[10px]">
                    <img src={p.preview} alt="" className="size-[56px] shrink-0 rounded-[10px] object-cover" />
                    <input
                      value={p.description}
                      onChange={(e) => describe(p.key, e.target.value)}
                      disabled={busy}
                      aria-label={`${p.file.name} 설명`}
                      placeholder="사진 설명 (비워 두면 AI가 적어요)"
                      className="h-[38px] min-w-0 flex-1 rounded-[10px] border border-toggle bg-white px-[12px] text-[14px] leading-[20px] font-medium text-ink outline-none placeholder:text-disabled focus:border-ink"
                    />
                    <button
                      type="button"
                      aria-label={`${p.file.name} 빼기`}
                      disabled={busy}
                      onClick={() => remove(p.key)}
                      className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-disabled"
                    >
                      <svg width="8" height="8" viewBox="0 0 12 12" fill="none" aria-hidden>
                        <path d="M1 1L11 11M11 1L1 11" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="px-[5px] text-[13px] leading-[18px] font-medium text-disabled">
                사진 {photos.length}장 · {PHOTO_MAX_COUNT}장까지
              </p>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="secondary" className="w-[85px]" onClick={onCancel} disabled={busy}>
          이전
        </Button>
        <Button className="w-[240px]" disabled={!ready || busy} onClick={upload}>
          {progress ? `올리는 중… ${progress.done}/${progress.total}` : `사진 ${photos.length}장 올리기`}
        </Button>
      </div>
    </div>
  );
}

// 사진 고르기: 눌러서 고르거나 끌어다 놓기. 사진을 고른 뒤에는 낮게 줄여 목록 자리를 남긴다
const isHeic = (f: File) => /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

function DropZone({ compact, disabled, onAdd }: { compact: boolean; disabled: boolean; onAdd: (list: FileList | null) => void }) {
  const [over, setOver] = useState(false);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) onAdd(e.dataTransfer.files);
  };

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`flex shrink-0 cursor-pointer items-center justify-center rounded-[24px] border border-dashed transition-colors duration-200 ${
        compact ? "h-[56px] gap-[8px]" : "h-[180px] flex-col gap-[6px]"
      } ${over ? "border-ink bg-white/70" : "border-disabled bg-white/40 hover:bg-white/60"}`}
    >
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = ""; // 같은 사진을 뺐다 다시 골라도 다시 읽게
        }}
      />
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <path d="M11 15V3M6 8l5-5 5 5M3 15v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="#9ea1a6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[15px] leading-[21px] font-semibold text-ink-sub">{compact ? "사진 더 고르기" : "사진을 끌어 놓거나 눌러서 고르기"}</span>
      {!compact && <span className="text-[13px] leading-[18px] font-medium text-ink-muted">JPEG · PNG · WebP · 한 번에 {PHOTO_MAX_COUNT}장까지</span>}
    </label>
  );
}
