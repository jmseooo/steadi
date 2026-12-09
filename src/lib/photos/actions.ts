"use server";

import { revalidatePath } from "next/cache";
import { saveRawRecords } from "@/lib/records";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/*
 * 사진 기록 서버 액션 — 사진 파일은 브라우저가 Storage(photos 버킷, 내 폴더)에 바로 올리고(src/lib/photos/upload.ts),
 * 여기서는 raw_records 한 줄(source = 'photo', media_path = 그 경로)만 다룬다. 모두 로그인 사용자 권한(RLS).
 * 업로드 화면 위치는 다현과 정하는 중 — 지금은 시험 페이지 /dev/photos에서 부른다.
 */

const PHOTO_BUCKET = "photos"; // 005_photos.sql의 버킷 (upload.ts와 같은 이름)
const MAX_DESCRIPTION = 2000; // 사진 설명 글 상한

type Fail = { ok: false; error: "login" | "invalid" | "failed"; message: string };
const fail = (error: Fail["error"], message: string): Fail => ({ ok: false, error, message });

// 내 폴더 안, 업로드 함수가 만드는 이름(<user_id>/<uuid>.webp|jpg)만 받는다
const isMyPath = (userId: string, path: unknown): path is string =>
  typeof path === "string" && new RegExp(`^${userId}/[0-9a-f-]{36}\\.(webp|jpg)$`).test(path);

/**
 * 올린 사진을 기록으로 저장한다. description: 사진 설명 (AI 설명이 붙기 전까지는 사용자가 적는다 — PR #10에서 정하는 중).
 * title: 사진 묶음 이름 (sourceTitle). takenAt: 찍은 날 (지금은 파일 수정 시각).
 */
export async function savePhoto(input: { path: string; description: string; title: string; takenAt: string }): Promise<{ ok: true } | Fail> {
  const user = await getCurrentUser();
  if (!user) return fail("login", "로그인이 필요해요");
  if (!isMyPath(user.id, input.path)) return fail("invalid", "사진 경로가 올바르지 않아요");
  const description = String(input.description ?? "").trim();
  if (!description) return fail("invalid", "사진 설명을 적어 주세요");
  try {
    await saveRawRecords([
      {
        source: "photo",
        sourceTitle: String(input.title ?? "").trim() || "사진",
        text: description.slice(0, MAX_DESCRIPTION),
        at: input.takenAt,
        mediaPath: input.path,
        externalId: input.path, // 같은 사진은 한 줄 (경로가 사진마다 새로 만들어진다)
      },
    ]);
  } catch (e) {
    console.error("사진 기록 저장 실패", e);
    return fail("failed", "사진 기록을 저장하지 못했어요");
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 사진 설명 고치기. 고치면 새벽 배치가 다시 읽게 analyzed_at을 비운다 */
export async function updatePhotoDescription(id: string, description: string): Promise<{ ok: true } | Fail> {
  const user = await getCurrentUser();
  if (!user) return fail("login", "로그인이 필요해요");
  const text = String(description ?? "").trim();
  if (!text) return fail("invalid", "사진 설명을 적어 주세요");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("raw_records")
    .update({ text: text.slice(0, MAX_DESCRIPTION), analyzed_at: null })
    .eq("id", id)
    .eq("source", "photo")
    .select("id");
  if (error) {
    console.error("사진 설명 저장 실패", error);
    return fail("failed", "사진 설명을 저장하지 못했어요");
  }
  if (!data.length) return fail("invalid", "사진 기록을 찾지 못했어요");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 사진 지우기: Storage 파일과 기록 줄을 같이 지운다 (이미 만든 경험 카드는 남는다) */
export async function deletePhoto(id: string): Promise<{ ok: true } | Fail> {
  const user = await getCurrentUser();
  if (!user) return fail("login", "로그인이 필요해요");
  const supabase = await createClient();
  const { data: row, error: findError } = await supabase.from("raw_records").select("media_path").eq("id", id).eq("source", "photo").maybeSingle();
  if (findError) return fail("failed", "사진을 지우지 못했어요");
  if (!row) return fail("invalid", "사진 기록을 찾지 못했어요");
  if (row.media_path) {
    const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([row.media_path]);
    if (error) {
      console.error("사진 파일 삭제 실패", error);
      return fail("failed", "사진을 지우지 못했어요");
    }
  }
  const { error } = await supabase.from("raw_records").delete().eq("id", id);
  if (error) return fail("failed", "사진 기록을 지우지 못했어요");
  revalidatePath("/", "layout");
  return { ok: true };
}
