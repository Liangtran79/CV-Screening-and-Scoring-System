from pathlib import Path

import pandas as pd
from django.conf import settings
from django.core.management.base import BaseCommand

from apps.screening.ai.classifier import _load_classifier
from apps.screening.ai.train_classifier import DEFAULT_CSV, train_and_compare
from apps.screening.models import Resume


class Command(BaseCommand):
    help = "Xuất các CV đã duyệt (is_verified=True) từ DB và train lại bộ phân loại ngành."

    def handle(self, *args, **options):
        verified = Resume.objects.filter(is_verified=True).exclude(detected_industry="")
        rows = [
            {"text": r.anonymized_text.strip(), "industry": r.detected_industry.strip()}
            for r in verified
            if len(r.anonymized_text.strip()) >= 100
        ]
        if not rows:
            self.stdout.write(self.style.WARNING("Chưa có CV nào được tick is_verified=True và đủ dài (>=100 ký tự)."))
            return

        real_csv = Path(settings.BASE_DIR) / "data" / "real_cvs.csv"
        pd.DataFrame(rows).to_csv(real_csv, index=False, encoding="utf-8")
        self.stdout.write(f"Đã xuất {len(rows)} CV đã duyệt ra {real_csv}")

        summary = train_and_compare(dataset_csv=DEFAULT_CSV, extra_csv=real_csv)
        _load_classifier.cache_clear()
        self.stdout.write(self.style.SUCCESS(f"Retrain xong! Best model: {summary['best_model']} (F1={summary['best_macro_f1']})"))
