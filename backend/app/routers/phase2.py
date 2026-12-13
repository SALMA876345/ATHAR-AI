from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import SavedJourney, User
from app.security.auth import get_current_user, get_optional_user, record_audit_log, require_roles
from app.services.analytics.analytics_service import log_analytics_event
from app.services.impact.impact_simulator import PRESET_SCENARIOS, run_economic_continuity_simulation
from app.services.journey.journey_service import plan_cultural_journey, save_user_journey
from app.services.memory.memory_service import build_cultural_memory_experience, clear_visitor_memory_history
from app.utils.serializers import safe_json_loads

router = APIRouter(tags=["Phase 2 Innovations — Journey, Memory & Impact"])


# --- Innovation A: ATHAR Journey ---

class JourneyPlanRequest(BaseModel):
    available_minutes: int = Field(90, ge=20, le=480)
    budget_aed: float = Field(300.0, ge=30, le=20000)
    product_interests: List[str] = Field(default_factory=list, max_length=8)
    cultural_interests: List[str] = Field(default_factory=list, max_length=6)
    preferred_stops: int = Field(3, ge=1, le=8)
    accessibility_step_free: bool = False
    relaxed_pace: bool = False
    exclude_artisan_ids: List[int] = Field(default_factory=list, max_length=10)
    locale: str = "en"


class JourneySaveRequest(BaseModel):
    journey: Dict[str, Any]


@router.post("/journey/plan")
def create_journey_plan(
    payload: JourneyPlanRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    result = plan_cultural_journey(
        db=db,
        available_minutes=payload.available_minutes,
        budget_aed=payload.budget_aed,
        product_interests=payload.product_interests,
        cultural_interests=payload.cultural_interests,
        preferred_stops=payload.preferred_stops,
        accessibility_step_free=payload.accessibility_step_free,
        relaxed_pace=payload.relaxed_pace,
        exclude_artisan_ids=payload.exclude_artisan_ids,
        user=user,
    )
    log_analytics_event(
        db,
        event_type="discovery_query",
        user_id=user.id if user else None,
        session_id=f"user-{user.id}" if user else "journey-planner",
        locale=payload.locale if payload.locale in {"en", "ar"} else "en",
        metadata={"source": "athar_journey", "stops_planned": result["summary"]["stops_planned"]},
        is_demo=False,
    )
    db.commit()
    return result


@router.get("/journey/saved")
def list_saved_journeys(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.execute(select(SavedJourney).where(SavedJourney.user_id == user.id).order_by(SavedJourney.created_at.desc()))
        .scalars()
        .all()
    )
    return [
        {
            "id": r.id,
            "title_en": r.title_en,
            "title_ar": r.title_ar,
            "estimated_minutes": r.estimated_minutes,
            "estimated_budget_aed": r.estimated_budget_aed,
            "stops_count": r.stops_count,
            "created_at": r.created_at,
            "itinerary": safe_json_loads(r.itinerary_json, {}),
        }
        for r in rows
    ]


@router.post("/journey/saved", status_code=status.HTTP_201_CREATED)
def save_journey(
    payload: JourneySaveRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = save_user_journey(db, user, payload.journey)
    record_audit_log(db, "journey_save", "saved_journey", str(row.id), actor_user_id=user.id, request=request)
    db.commit()
    return {"id": row.id, "title_en": row.title_en, "title_ar": row.title_ar, "saved": True}


@router.delete("/journey/saved/{journey_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_journey(
    journey_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.get(SavedJourney, journey_id)
    if not row or row.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved journey not found.")
    db.delete(row)
    db.commit()


# --- Innovation B: ATHAR Memory ---

class MemoryClearRequest(BaseModel):
    clear_browsing_events: bool = True
    clear_saved_journeys: bool = False


@router.get("/memory/me")
def get_my_cultural_memory(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_cultural_memory_experience(db, user)


@router.post("/memory/clear")
def clear_my_memory_history(
    payload: MemoryClearRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = clear_visitor_memory_history(
        db,
        user,
        clear_browsing_events=payload.clear_browsing_events,
        clear_saved_journeys=payload.clear_saved_journeys,
    )
    record_audit_log(db, "memory_history_clear", "user", str(user.id), actor_user_id=user.id, details=result, request=request)
    db.commit()
    return result


# --- Innovation C: ATHAR Impact (Economic Continuity Simulator) ---

class ImpactSimulationRequest(BaseModel):
    festival_visitors: int = Field(40000, ge=100, le=5000000)
    artisan_discovery_rate: float = Field(0.28, ge=0.0, le=1.0)
    artisan_save_rate: float = Field(0.22, ge=0.0, le=1.0)
    post_festival_return_rate: float = Field(0.25, ge=0.0, le=1.0)
    purchase_inquiry_rate: float = Field(0.18, ge=0.0, le=1.0)
    inquiry_to_purchase_conversion: float = Field(0.35, ge=0.0, le=1.0)
    avg_order_value_aed: float = Field(165.0, ge=10.0, le=20000.0)
    participating_artisans: int = Field(35, ge=1, le=5000)


@router.get("/impact/presets")
def get_impact_presets():
    return {
        "presets": PRESET_SCENARIOS,
        "default_simulation": run_economic_continuity_simulation(PRESET_SCENARIOS["moderate"]["params"]),
    }


@router.post("/impact/simulate")
def simulate_economic_impact(
    payload: ImpactSimulationRequest,
    _user: Optional[User] = Depends(get_optional_user),
):
    return run_economic_continuity_simulation(payload.model_dump())
