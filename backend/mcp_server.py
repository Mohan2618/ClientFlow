
from uuid import UUID
from mcp.server.transport_security import TransportSecuritySettings

from fastapi.encoders import jsonable_encoder
from mcp.server.fastmcp import FastMCP

import services
from schemas import (
    ProposalCreate,
    ProposalUpdate,
    MilestoneCreate
)


mcp = FastMCP(
    "ClientFlow",
    instructions=(
        "ClientFlow manages client proposals and project "
        "milestones. Create proposals as drafts so the user "
        "can review and edit them before publishing. "
        "Never publish without the user's explicit approval."
    ),
    stateless_http=True,
    json_response=True,
    streamable_http_path="/",
    transport_security=TransportSecuritySettings(
        enable_dns_rebinding_protection=True,
        allowed_hosts=[
            "127.0.0.1:*",
            "localhost:*",
            "clientflow-633a.onrender.com",
            "clientflow-633a.onrender.com:*",
        ],
        allowed_origins=[
            "http://127.0.0.1:*",
            "http://localhost:*",
            "https://clientflow-633a.onrender.com",
        ],
    ),
)


@mcp.tool()
def create_proposal(
    client_name: str,
    title: str,
    description: str = "",
    scope: str = "",
    budget: float = 0,
    currency: str = "USD",
    duration: str = "",
    client_email: str | None = None,
    client_company: str | None = None,
    milestones: list[MilestoneCreate] | None = None
) -> dict:
    """Create and save a new client proposal as a draft."""

    data = ProposalCreate(
        client_name=client_name,
        client_email=client_email,
        client_company=client_company,
        title=title,
        description=description,
        scope=scope,
        budget=budget,
        currency=currency,
        duration=duration,
        milestones=milestones or []
    )

    return jsonable_encoder(
        services.create_proposal(data, source="claude")
    )


@mcp.tool()
def list_proposals() -> list[dict]:
    """List proposals stored in the ClientFlow workspace."""

    return jsonable_encoder(
        services.list_proposals()
    )


@mcp.tool()
def get_proposal(proposal_id: str) -> dict:
    """Retrieve a proposal and its milestones."""

    return jsonable_encoder(
        services.get_proposal(UUID(proposal_id))
    )


@mcp.tool()
def update_proposal(
    proposal_id: str,
    title: str | None = None,
    description: str | None = None,
    scope: str | None = None,
    budget: float | None = None,
    currency: str | None = None,
    duration: str | None = None
) -> dict:
    """Edit an existing proposal. Changes require republication."""

    data = ProposalUpdate(
        title=title,
        description=description,
        scope=scope,
        budget=budget,
        currency=currency,
        duration=duration
    )

    return jsonable_encoder(
        services.update_proposal(
            UUID(proposal_id), data
        )
    )


@mcp.tool()
def add_milestone(
    proposal_id: str,
    milestone: MilestoneCreate
) -> dict:
    """Add a deliverable to an existing draft proposal."""

    return jsonable_encoder(
        services.add_milestone(
            UUID(proposal_id), milestone
        )
    )


@mcp.tool()
def publish_proposal(proposal_id: str) -> dict:
    """Publish a draft and return its shareable client link.
    Only use this after explicit user approval.
    """

    return jsonable_encoder(
        services.publish_proposal(UUID(proposal_id))
    )
