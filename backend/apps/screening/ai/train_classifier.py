"""Script tự huấn luyện & so sánh 3 thuật toán phân loại ngành nghề CV."""
import argparse
import json
import pickle
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

BASE_DIR = Path(__file__).resolve().parents[3]
DEFAULT_CSV = BASE_DIR / "data" / "resume_industries.csv"
MODEL_OUT = BASE_DIR / "data" / "models" / "industry_classifier.pkl"
METRICS_OUT = BASE_DIR / "data" / "models" / "classifier_metrics.json"


def load_dataset(base_csv: Path, extra_csv: Path | None = None, text_col: str = "text", label_col: str = "industry") -> pd.DataFrame:
    df = pd.read_csv(base_csv)[["text", "industry"]]
    if extra_csv is not None:
        ext = pd.read_csv(extra_csv)[[text_col, label_col]].rename(columns={text_col: "text", label_col: "industry"})
        df = pd.concat([df, ext], ignore_index=True)
    df = df.dropna(subset=["text", "industry"]).copy()
    df["text"] = df["text"].astype(str).str.strip()
    df["industry"] = df["industry"].astype(str).str.strip()
    df = df[(df["text"] != "") & (df["industry"] != "")].drop_duplicates(subset=["text"])
    return df


def train_and_compare(
    dataset_csv: Path = DEFAULT_CSV,
    extra_csv: Path | None = None,
    text_col: str = "text",
    label_col: str = "industry",
) -> dict:
    df = load_dataset(dataset_csv, extra_csv, text_col, label_col)
    if len(df) < 10:
        raise ValueError(f"Dữ liệu quá ít ({len(df)} dòng), cần ít nhất 10 dòng để chia train/test.")

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["industry"], test_size=0.25, random_state=42, stratify=df["industry"]
    )

    candidates = {
        "MultinomialNB": MultinomialNB(),
        "LogisticRegression": LogisticRegression(max_iter=1000, class_weight="balanced"),
        "LinearSVC": LinearSVC(class_weight="balanced"),
    }

    best_name, best_f1, best_pipe = "", -1.0, None
    results = []
    for name, clf in candidates.items():
        pipe = Pipeline([("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=15000)), ("clf", clf)])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        acc = accuracy_score(y_test, preds)
        f1 = f1_score(y_test, preds, average="macro", zero_division=0)
        results.append({"model": name, "accuracy": round(acc, 4), "macro_f1": round(f1, 4)})
        if f1 > best_f1:
            best_name, best_f1, best_pipe = name, f1, pipe

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    with MODEL_OUT.open("wb") as f:
        pickle.dump(best_pipe, f)

    summary = {
        "dataset_rows": len(df),
        "industries": sorted(df["industry"].unique().tolist()),
        "best_model": best_name,
        "best_macro_f1": round(best_f1, 4),
        "comparison": results,
        "model_path": str(MODEL_OUT),
    }
    METRICS_OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    print("Comparison:", results)
    print(f"Saved best model: {best_name} (macro_f1={best_f1:.4f}) -> {MODEL_OUT}")
    print(classification_report(y_test, best_pipe.predict(X_test), zero_division=0))
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train multi-industry CV classifier")
    parser.add_argument("--data", type=Path, default=DEFAULT_CSV, help="Đường dẫn file CSV chính (cột: text, industry)")
    parser.add_argument("--extra", type=Path, default=None, help="File CSV bổ sung (VD từ Kaggle/HuggingFace)")
    parser.add_argument("--text-col", default="text", help="Tên cột text trong file --extra")
    parser.add_argument("--label-col", default="industry", help="Tên cột nhãn trong file --extra")
    args = parser.parse_args()

    if not args.data.exists():
        raise SystemExit(f"Chưa có file dữ liệu train: {args.data}")
    train_and_compare(args.data, args.extra, args.text_col, args.label_col)
