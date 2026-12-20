import pickle
from functools import lru_cache
from pathlib import Path

DEFAULT_MODEL_PATH = Path(__file__).resolve().parents[3] / "data" / "models" / "industry_classifier.pkl"


@lru_cache(maxsize=1)
def _load_classifier(path_str: str):
    path = Path(path_str)
    if not path.exists():
        return None
    with path.open("rb") as f:
        return pickle.load(f)


def predict_industry(cv_text: str, model_path: Path = DEFAULT_MODEL_PATH) -> str:
    """Phân loại ngành nghề CV từ model .pkl đã train; trả về 'General' nếu chưa train."""
    if not cv_text.strip():
        return "Unknown"
    clf = _load_classifier(str(model_path))
    if clf is None:
        return "General"
    return str(clf.predict([cv_text])[0])
