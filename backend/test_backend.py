
import httpx
from config import ADMIN_TOKEN

BASE_URL = "http://127.0.0.1:8000"

headers = {
    "Authorization": f"Bearer {ADMIN_TOKEN}"
}


def check(response, expected=200):
    if response.status_code != expected:
        raise RuntimeError(
            f"Expected {expected}, got "
            f"{response.status_code}: {response.text}"
        )

    return response.json()


with httpx.Client(timeout=30) as client:

    # 1. Health check
    check(client.get(f"{BASE_URL}/api/health"))
    print("[PASS] Health check")

    # 2. Verify authentication
    response = client.get(f"{BASE_URL}/api/proposals")
    assert response.status_code == 401
    print("[PASS] Authentication protection")

    # 3. Create proposal
    payload = {
        "client_name": "Alex Morgan",
        "client_email": "alex@example.com",
        "client_company": "Nova Studios",
        "title": "Brand Identity Design",
        "description": "Create a modern brand identity.",
        "scope": "Logo, typography and brand guidelines",
        "budget": 1500,
        "currency": "USD",
        "duration": "3 weeks",
        "milestones": [
            {
                "title": "Discovery and research",
                "description": "Understand client requirements"
            },
            {
                "title": "Initial design",
                "description": "Present design concepts"
            },
            {
                "title": "Final delivery",
                "description": "Deliver brand assets"
            }
        ]
    }

    proposal = check(
        client.post(
            f"{BASE_URL}/api/proposals",
            json=payload,
            headers=headers
        ),
        201
    )

    proposal_id = proposal["id"]
    share_token = proposal["share_token"]
    milestone_id = proposal["milestones"][0]["id"]

    assert proposal["status"] == "draft"
    assert len(proposal["milestones"]) == 3

    print("[PASS] Proposal and milestones created")

    # 4. Retrieve proposal
    proposal = check(
        client.get(
            f"{BASE_URL}/api/proposals/{proposal_id}",
            headers=headers
        )
    )

    print("[PASS] Proposal retrieved from database")

    # 5. List proposals
    proposals = check(
        client.get(
            f"{BASE_URL}/api/proposals",
            headers=headers
        )
    )

    assert any(p["id"] == proposal_id for p in proposals)
    print("[PASS] Proposal listing")

    # 6. Edit proposal
    proposal = check(
        client.patch(
            f"{BASE_URL}/api/proposals/{proposal_id}",
            json={
                "title": "Complete Brand Identity Design",
                "budget": 1800
            },
            headers=headers
        )
    )

    assert float(proposal["budget"]) == 1800
    print("[PASS] Proposal edited")

    # 7. Verify draft is private
    response = client.get(
        f"{BASE_URL}/api/public/proposals/{share_token}"
    )

    assert response.status_code == 400
    print("[PASS] Draft privacy")

    # 8. Publish proposal
    proposal = check(
        client.post(
            f"{BASE_URL}/api/proposals/{proposal_id}/publish",
            headers=headers
        )
    )

    assert proposal["status"] == "published"
    print("[PASS] Proposal published")

    # 9. Public client access
    public_proposal = check(
        client.get(
            f"{BASE_URL}/api/public/proposals/{share_token}"
        )
    )

    assert public_proposal["status"] == "published"
    assert "client_email" not in public_proposal
    print("[PASS] Public client access")

    # 10. Client approval
    decision = check(
        client.post(
            f"{BASE_URL}/api/public/proposals/{share_token}/decision",
            json={
                "decision": "approved",
                "feedback": "Looks great. Let's proceed!"
            }
        )
    )

    assert decision["status"] == "approved"
    print("[PASS] Client approval")

    # 11. Milestone tracking
    milestone = check(
        client.patch(
            f"{BASE_URL}/api/milestones/{milestone_id}",
            json={"status": "completed"},
            headers=headers
        )
    )

    assert milestone["status"] == "completed"
    print("[PASS] Milestone status updated")

    print("\nALL BACKEND TESTS PASSED!")
    print(f"Test proposal ID: {proposal_id}")
