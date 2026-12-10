"use server";

import fs from "node:fs/promises";
import path from "node:path";

// AI 대화 시험 페이지 전용 (로컬 개발만): scripts/ai/samples/의 가짜 내보내기 파일(ai-chat-*.json)을 읽어 준다
const SAMPLES_DIR = path.join(process.cwd(), "scripts/ai/samples");

const devOnly = () => {
  if (process.env.NODE_ENV !== "development") throw new Error("개발 전용");
};

export async function aiChatSampleNames(): Promise<string[]> {
  devOnly();
  const files = await fs.readdir(SAMPLES_DIR).catch(() => []);
  return files.filter((f) => /^ai-chat-.+\.json$/.test(f)).sort();
}

export async function loadAiChatSample(name: string): Promise<string> {
  devOnly();
  if (!(await aiChatSampleNames()).includes(name)) throw new Error("없는 시험 파일이에요");
  return fs.readFile(path.join(SAMPLES_DIR, name), "utf8");
}
