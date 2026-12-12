import "dotenv/config";
import { db } from "@/lib/db";
import { runResumableDsaIngestion } from "@/lib/dsa/ingest";

async function main() {
  const targetEasy = Number(process.env.DSA_TARGET_EASY || 650);
  const targetMedium = Number(process.env.DSA_TARGET_MEDIUM || 450);

  console.log(
    JSON.stringify({
      event: "dsa_ingestion.start",
      targetEasy,
      targetMedium,
    })
  );

  const summary = await runResumableDsaIngestion({
    targetEasy,
    targetMedium,
    maxTacoBatches: 200,
  });

  console.log(JSON.stringify(summary, null, 2));
  await db.$disconnect();

  if (summary.status !== "completed") {
    process.exit(1);
  }
  if (
    summary.totalsByDifficulty.Easy < 600 ||
    summary.totalsByDifficulty.Medium < 400
  ) {
    console.error("Failed to meet minimum Easy (>=600) and Medium (>=400) counts.");
    process.exit(1);
  }
}

main().catch(async (err) => {
  console.error(err);
  await db.$disconnect();
  process.exit(1);
});
