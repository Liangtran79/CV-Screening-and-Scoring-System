from functools import lru_cache


def tfidf_score(cv_text: str, jd_text: str) -> float:
    """Baseline: TF-IDF + Cosine Similarity (0.0 -> 1.0)."""
    if not cv_text.strip() or not jd_text.strip():
        return 0.0
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    vec = TfidfVectorizer(ngram_range=(1, 2), max_features=5000)
    matrix = vec.fit_transform([jd_text, cv_text])
    sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    return max(0.0, min(1.0, sim))


@lru_cache(maxsize=2)
def _load_embedding_model(model_name: str):
    """Lazy-load SentenceTransformer để không làm chậm Django CLI (migrate/test)."""
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(model_name)


def semantic_score(cv_text: str, jd_text: str, model_name: str = "paraphrase-multilingual-MiniLM-L12-v2") -> float:
    """Improved: Multilingual Sentence-Transformers Cosine Similarity (0.0 -> 1.0)."""
    if not cv_text.strip() or not jd_text.strip():
        return 0.0
    from sklearn.metrics.pairwise import cosine_similarity

    model = _load_embedding_model(model_name)
    embeddings = model.encode([jd_text, cv_text[:4000]], normalize_embeddings=True)
    sim = float(cosine_similarity([embeddings[0]], [embeddings[1]])[0][0])
    return max(0.0, min(1.0, sim))
