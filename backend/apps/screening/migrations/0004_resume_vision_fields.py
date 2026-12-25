from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("screening", "0003_candidateanalysis"),
    ]

    operations = [
        migrations.AddField(
            model_name="resume",
            name="file_hash",
            field=models.CharField(blank=True, db_index=True, default="", max_length=64),
        ),
        migrations.AddField(
            model_name="resume",
            name="ocr_confidence",
            field=models.FloatField(default=0.0),
        ),
        migrations.AddField(
            model_name="resume",
            name="ocr_engine",
            field=models.CharField(blank=True, default="", max_length=64),
        ),
        migrations.AddField(
            model_name="resume",
            name="source_type",
            field=models.CharField(blank=True, default="text", max_length=20),
        ),
        migrations.AddField(
            model_name="resume",
            name="structured_data",
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name="candidateanalysis",
            name="ocr_preview",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="candidateanalysis",
            name="source_type",
            field=models.CharField(blank=True, default="text", max_length=20),
        ),
        migrations.AddField(
            model_name="candidateanalysis",
            name="structured_data",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
