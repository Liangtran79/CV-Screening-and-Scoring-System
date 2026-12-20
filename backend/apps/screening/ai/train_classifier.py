"""Script tự huấn luyện & so sánh 3 thuật toán phân loại ngành nghề CV."""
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
MODEL_OUT = BASE_DIR / "data" / "models" / "industry_classifier.pkl"


def train_and_compare(dataset_csv: Path) -> dict:
    df = pd.read_csv(dataset_csv)
    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["industry"], test_size=0.2, random_state=42, stratify=df["industry"]
    )

    candidates = {
        "MultinomialNB": MultinomialNB(),
        "LogisticRegression": LogisticRegression(max_iter=1000),
        "LinearSVC": LinearSVC(),
    }

    best_name, best_f1, best_pipe = "", -1.0, None
    results = []
    for name, clf in candidates.items():
        pipe = Pipeline([("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=10000)), ("clf", clf)])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        acc = accuracy_score(y_test, preds)
        f1 = f1_score(y_test, preds, average="macro")
        results.append({"model": name, "accuracy": round(acc, 4), "macro_f1": round(f1, 4)})
        if f1 > best_f1:
            best_name, best_f1, best_pipe = name, f1, pipe

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    with MODEL_OUT.open("wb") as f:
        pickle.dump(best_pipe, f)

    print("Comparison:", results)
    print(f"Saved best model: {best_name} (macro_f1={best_f1:.4f}) -> {MODEL_OUT}")
    print(classification_report(y_test, best_pipe.predict(X_test)))
    return {"best_model": best_name, "results": results, "model_path": str(MODEL_OUT)}


if __name__ == "__main__":
    default_csv = BASE_DIR / "data" / "resume_industries.csv"
    if not default_csv.exists():
        raise SystemExit(f"Chưa có file dữ liệu train: {default_csv} (cần cột: text, industry)")
    train_and_compare(default_csv)
