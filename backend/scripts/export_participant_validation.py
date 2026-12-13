"""
Export Genuine Participant Validation Responses to CSV & Generate Factual Summary.
NEVER creates synthetic responses; strictly reports exact count (including 0 when pending).
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select

from app.database import SessionLocal, init_db
from app.models.entities import ParticipantFeedback


def export_validation_data() -> dict:
    init_db()
    out_dir = PROJECT_ROOT / "data" / "validation"
    out_dir.mkdir(parents=True, exist_ok=True)
    csv_path = out_dir / "genuine_participant_feedback.csv"
    summary_path = out_dir / "validation_summary.json"

    with SessionLocal() as db:
        rows = db.execute(select(ParticipantFeedback).order_by(ParticipantFeedback.created_at.asc())).scalars().all()

    fieldnames = [
        "id",
        "participant_code",
        "participant_role",
        "locale",
        "consent_given",
        "ease_of_navigation",
        "clarity_of_solution",
        "ease_of_onboarding",
        "discovery_usefulness",
        "post_festival_saving_usefulness",
        "likelihood_to_use",
        "most_valuable_feature",
        "main_difficulty",
        "suggested_improvements",
        "created_at",
    ]
    with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in rows:
            writer.writerow(
                {
                    "id": r.id,
                    "participant_code": r.participant_code,
                    "participant_role": r.participant_role,
                    "locale": r.locale,
                    "consent_given": r.consent_given,
                    "ease_of_navigation": r.ease_of_navigation,
                    "clarity_of_solution": r.clarity_of_solution,
                    "ease_of_onboarding": r.ease_of_onboarding,
                    "discovery_usefulness": r.discovery_usefulness,
                    "post_festival_saving_usefulness": r.post_festival_saving_usefulness,
                    "likelihood_to_use": r.likelihood_to_use,
                    "most_valuable_feature": r.most_valuable_feature,
                    "main_difficulty": r.main_difficulty,
                    "suggested_improvements": r.suggested_improvements,
                    "created_at": r.created_at.isoformat() if r.created_at else "",
                }
            )

    def _avg(vals):
        return round(sum(vals) / len(vals), 2) if vals else None

    summary = {
        "genuine_participant_count": len(rows),
        "milestone_3_threshold_met": len(rows) >= 2,
        "csv_export_path": str(csv_path),
        "status": "COMPLETE" if len(rows) >= 2 else "INCOMPLETE_PENDING_REAL_PARTICIPANTS",
        "averages": {
            "ease_of_navigation": _avg([r.ease_of_navigation for r in rows]),
            "clarity_of_solution": _avg([r.clarity_of_solution for r in rows]),
            "ease_of_onboarding": _avg([r.ease_of_onboarding for r in rows]),
            "discovery_usefulness": _avg([r.discovery_usefulness for r in rows]),
            "post_festival_saving_usefulness": _avg([r.post_festival_saving_usefulness for r in rows]),
            "likelihood_to_use": _avg([r.likelihood_to_use for r in rows]),
        },
        "roles_represented": sorted({r.participant_role for r in rows}),
    }
    summary_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    return summary


if __name__ == "__main__":
    print(json.dumps(export_validation_data(), indent=2, ensure_ascii=False))
