export type MlCv = {
  text: string; skills: string[]; years: number | null; city: string | null; prof: string | null;
};
export type MlJob = {
  text: string; skills: string[]; min_years: number | null; city: string | null;
  remote: boolean; prof: string | null;
};
export type MlItem = { cv: MlCv; job: MlJob };

/** Scores du modèle appris, ou null si le service est indisponible. */
export async function mlScores(items: MlItem[]): Promise<number[] | null> {
  if (!process.env.ML_URL || items.length === 0 || items.length > 500) return null;
  try {
    const res = await fetch(`${process.env.ML_URL}/rank`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ml-token": process.env.ML_TOKEN ?? "" },
      body: JSON.stringify({ pairs: items }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { scores: number[] };
    return data.scores.length === items.length ? data.scores : null;
  } catch {
    return null;
  }
}

/** Score relatif 0..100 dans la liste affichée (min-max). */
export function toPercent(scores: number[]): number[] {
  const lo = Math.min(...scores), hi = Math.max(...scores);
  return scores.map((s) => (hi === lo ? 50 : Math.round(((s - lo) / (hi - lo)) * 100)));
}