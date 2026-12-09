"use client";

import { createClient } from "@/lib/supabase/client";
import { compressPhoto, PhotoError } from "./compress";
import { savePhoto } from "./actions";

/*
 * 사진 올리기 (브라우저에서 부른다): 줄이기 → 내 폴더(photos/<user_id>/<uuid>.webp)에 바로 올리기 → 기록 저장(서버 액션).
 * 파일은 서버를 거치지 않는다 (서버 액션 요청 크기 제한 1MB를 피하고, Storage 정책이 내 폴더만 허용).
 * 기록 저장이 실패하면 올린 파일을 지워 주인 없는 파일이 남지 않게 한다.
 * 화면(다현)은 이 함수만 부르면 된다:
 *   const r = await uploadPhoto(file, { description, title: "밴드 공연" });
 *   if (!r.ok) 안내(r.message)
 */

const BUCKET = "photos"; // 005_photos.sql

export type UploadResult =
  | { ok: true; path: string; bytes: number; width: number; height: number }
  | { ok: false; error: "login" | "invalid" | "failed"; message: string };

export async function uploadPhoto(file: File, opts: { description: string; title: string }): Promise<UploadResult> {
  if (!opts.description.trim()) return { ok: false, error: "invalid", message: "사진 설명을 적어 주세요" };

  let photo;
  try {
    photo = await compressPhoto(file);
  } catch (e) {
    return { ok: false, error: "invalid", message: e instanceof PhotoError ? e.message : "사진을 줄이지 못했어요" };
  }

  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "login", message: "로그인이 필요해요" };

  const path = `${data.user.id}/${crypto.randomUUID()}.${photo.ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, photo.blob, { contentType: photo.type, upsert: false });
  if (error) {
    console.error("사진 올리기 실패", error);
    return { ok: false, error: "failed", message: "사진을 올리지 못했어요" };
  }

  const saved = await savePhoto({
    path,
    description: opts.description,
    title: opts.title,
    takenAt: new Date(file.lastModified || Date.now()).toISOString(), // 찍은 날 대신 파일 수정 시각 (EXIF 날짜는 줄일 때 빠진다)
  }).catch(() => ({ ok: false as const, error: "failed" as const, message: "사진 기록을 저장하지 못했어요" }));
  if (!saved.ok) {
    await supabase.storage.from(BUCKET).remove([path]);
    return saved;
  }
  return { ok: true, path, bytes: photo.blob.size, width: photo.width, height: photo.height };
}

/** 내 사진 미리 보기 주소 (비공개 버킷이라 잠깐 쓰는 서명 주소, 10분) */
export async function photoUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await createClient().storage.from(BUCKET).createSignedUrls(paths, 600);
  if (error) throw error;
  const urls: Record<string, string> = {};
  for (const d of data) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl;
  return urls;
}
