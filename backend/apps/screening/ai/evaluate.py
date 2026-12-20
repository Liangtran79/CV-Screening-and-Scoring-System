import json
import time
from pathlib import Path
import pandas as pd
from .matchers import semantic_score, tfidf_score


def precision_at_k(rows: list[dict], score_key: str, k: int) -> float:
    ranked = sorted(rows, key=lambda r: r[score_key], reverse=True)[:k]
    if not ranked:
        return 0.0
    return round(sum(r["label"] for r in ranked) / len(ranked), 4)


def run_benchmark(benchmark_csv: Path, model_name: str = "paraphrase-multilingual-MiniLM-L12-v2") -> dict:
    df = pd.read_csv(benchmark_csv)
    scored_rows = []
    t0_tfidf = time.perf_counter()
    for idx, row in df.iterrows():
        scored_rows.append(
            {
                "pair_id": str(row.get("pair_id", f"P{idx+1}")),
                "label": int(row["label"]),
                "tfidf": tfidf_score(str(row["cv_text"]), str(row["jd_text"])),
            }
        )
    tfidf_ms = ((time.perf_counter() - t0_tfidf) * 1000) / max(len(scored_rows), 1)

    t0_sem = time.perf_counter()
    for idx, row in df.iterrows():
        scored_rows[idx]["semantic"] = semantic_score(str(row["cv_text"]), str(row["jd_text"]), model_name)
    sem_ms = ((time.perf_counter() - t0_sem) * 1000) / max(len(scored_rows), 1)

    # Phân tích ca lỗi: nhãn = 1 nhưng semantic < 0.45 hoặc nhãn = 0 nhưng semantic > 0.6
    error_cases = []
    for r in scored_rows:
        if r["label"] == 1 and r["semantic"] < 0.45:
            error_cases.append(
                {
                    "pair_id": r["pair_id"],
                    "expected_label": r["label"],
                    "predicted_score": round(r["semantic"], 4),
                    "reason": "False Negative: CV phù hợp nhưng từ ngữ diễn đạt khác JD hoặc quá ngắn.",
                }
            )
        elif r["label"] == 0 and r["semantic"] > 0.60:
            error_cases.append(
                {
                    "pair_id": r["pair_id"],
                    "expected_label": r["label"],
                    "predicted_score": round(r["semantic"], 4),
                    "reason": "False Positive: CV trùng ngữ cảnh ngành nhưng thiếu kỹ năng/điều kiện cứng.",
                }
            )

    return {
        "dataset_size": len(scored_rows),
        "metrics": [
            {
                "model_name": "Baseline (TF-IDF)",
                "precision_at_3": precision_at_k(scored_rows, "tfidf", 3),
                "precision_at_5": precision_at_k(scored_rows, "tfidf", 5),
                "avg_latency_ms": round(tfidf_ms, 2),
            },
            {
                "model_name": "Hybrid (Sentence-BERT)",
                "precision_at_3": precision_at_k(scored_rows, "semantic", 3),
                "precision_at_5": precision_at_k(scored_rows, "semantic", 5),
                "avg_latency_ms": round(sem_ms, 2),
            },
        ],
        "error_cases": error_cases,
    }


def load_or_run_benchmark(base_dir: Path, rerun: bool = False) -> dict:
    cache_path = base_dir / "data" / "benchmark_cache.json"
    csv_path = base_dir / "data" / "benchmark.csv"
    if cache_path.exists() and not rerun:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    report = run_benchmark(csv_path)
    cache_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    base = Path(__file__).resolve().parents[3]
    print(json.dumps(load_or_run_benchmark(base, rerun=True), ensure_ascii=False, indent=2))
