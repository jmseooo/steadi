/*
 * 사진 줄이기 (브라우저에서만). 고른 사진을 긴 변 1600px로 줄여 webp(안 되면 jpeg)로 다시 만든다.
 * - 다시 그리면서 위치(GPS)·기기 정보 같은 사진 속 정보(EXIF)가 빠진다
 * - 세로로 찍은 사진은 EXIF 방향대로 돌려서 그린다 (imageOrientation)
 * - HEIC(아이폰 원본)는 크롬 등에서 열 수 없다 → 오류 문구로 안내. 아이폰 사파리는 고를 때 jpeg로 바꿔 준다
 */

export const MAX_SIDE = 1600; // 긴 변 (px)
export const MAX_BYTES = 2 * 1024 * 1024; // 줄인 뒤 한 장 상한 = Storage 버킷 제한 (005_photos.sql)
const MAX_INPUT_BYTES = 40 * 1024 * 1024; // 원본이 이보다 크면 열지 않는다 (브라우저 메모리)

export type Compressed = { blob: Blob; type: "image/webp" | "image/jpeg"; ext: "webp" | "jpg"; width: number; height: number };

export class PhotoError extends Error {}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export async function compressPhoto(file: File): Promise<Compressed> {
  if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) throw new PhotoError("사진 파일만 올릴 수 있어요");
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError("사진이 너무 커요 (40MB까지)");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError(/heic|heif/i.test(file.type + file.name) ? "HEIC 사진은 열 수 없어요. JPEG로 바꿔 올려 주세요" : "사진을 열 수 없어요");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new PhotoError("사진을 줄이지 못했어요");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // webp를 못 만드는 브라우저(옛 사파리)는 png를 돌려주므로 type으로 확인하고 jpeg로
  for (const quality of [0.8, 0.6]) {
    const webp = await toBlob(canvas, "image/webp", quality);
    if (webp?.type === "image/webp" && webp.size <= MAX_BYTES) return { blob: webp, type: "image/webp", ext: "webp", width, height };
    const jpeg = await toBlob(canvas, "image/jpeg", quality);
    if (jpeg && jpeg.size <= MAX_BYTES) return { blob: jpeg, type: "image/jpeg", ext: "jpg", width, height };
  }
  throw new PhotoError("사진을 충분히 줄이지 못했어요");
}
