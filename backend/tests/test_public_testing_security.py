"""Security tests verifying privileged demo account lockdown & privacy redaction in Public Testing Mode."""
from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_public_testing_mode_locks_privileged_demo_accounts_and_redacts_feedback(monkeypatch):
    monkeypatch.setenv("ATHAR_PUBLIC_TESTING_MODE", "true")

    # 1. Health endpoint reflects public_testing_mode=True without leaking secrets
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    h = health.json()
    assert h["public_testing_mode"] is True
    assert "secret_key" not in h and "gemini_api_key" not in h

    # 2. Demo accounts list MUST NOT expose artisan or organizer credentials
    demos = client.get("/api/v1/auth/demo-accounts")
    assert demos.status_code == 200
    roles = [a["role"] for a in demos.json()["accounts"]]
    assert roles == ["visitor"]

    # 3. Direct login to privileged demo artisan & organizer MUST return 403
    for priv_email in ("artisan@athar-demo.ae", "organizer@athar-demo.ae"):
        r = client.post("/api/v1/auth/login", json={"email": priv_email, "password": "DemoPassword123!"})
        assert r.status_code == 403, f"Expected 403 for {priv_email}, got {r.status_code}"

    # 4. Demo Visitor login MUST still work
    vis = client.post("/api/v1/auth/login", json={"email": "visitor@athar-demo.ae", "password": "DemoPassword123!"})
    assert vis.status_code == 200

    # 5. Self-registering as artisan MUST return 403 in public testing mode
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "attacker-artisan@example.com",
            "password": "StrongPassword123!",
            "full_name": "Remote Tester",
            "role": "artisan",
        },
    )
    assert reg.status_code == 403

    # 6. Feedback summary MUST redact individual free-text responses for unauthenticated callers
    fb = client.get("/api/v1/feedback/summary")
    assert fb.status_code == 200
    assert fb.json()["responses"] == []
