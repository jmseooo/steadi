/*
 * 새벽 배치 실행 파일. GitHub Actions(.github/workflows/nightly.yml)가 매일 부른다.
 * 로컬에서 한 번 돌려 보기 (secret 키가 .env.local에 있을 때):
 *   npx tsx --conditions=react-server --env-file=.env.local scripts/batch/nightly.mts
 */
import { runNightly } from "@/lib/batch/nightly";
import { createAdminClient } from "@/lib/supabase/admin";

const started = Date.now();
const LIMIT_MIN = Number(process.env.BATCH_LIMIT_MIN ?? 50); // 이 시간이 지나면 남은 사용자는 내일

const summary = await runNightly(createAdminClient(), { deadline: started + LIMIT_MIN * 60_000 });
const { errors, ...counts } = summary;

console.log(`새벽 배치 끝 (${Math.round((Date.now() - started) / 1000)}초)`);
console.table(counts);
if (errors.length) {
  console.error("오류:\n" + errors.join("\n"));
  process.exitCode = 1; // Actions에 실패로 표시 → 민서에게 메일
}
