
import secrets

from contextlib import asynccontextmanager
from pathlib import Path
from uuid import UUID

from fastapi import (
    FastAPI,
    Depends,
    Header,
    HTTPException
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from config import ADMIN_TOKEN, MCP_TOKEN
from mcp_server import mcp
from schemas import (
    ProposalCreate,
    ProposalUpdate,
    MilestoneCreate,
    MilestoneUpdate,
    ClientDecision
)

import services


mcp_app = mcp.streamable_http_app()


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with mcp.session_manager.run():
        yield


app = FastAPI(
    title="ClientFlow API",
    version="1.0.0",
    description="Client proposal and project management",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"]
)


def require_admin(authorization: str | None = Header(None)):
    expected = f"Bearer {ADMIN_TOKEN}"

    if not authorization or not secrets.compare_digest(
        authorization.encode(),
        expected.encode()
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid administrative token"
        )


@app.exception_handler(ValueError)
async def value_error_handler(request, exc):
    return JSONResponse(
        status_code=400,
        content={"detail": str(exc)}
    )


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "application": "ClientFlow",
        "version": "1.0.0"
    }


@app.get(
    "/api/proposals",
    dependencies=[Depends(require_admin)]
)
def list_proposals():
    return services.list_proposals()


@app.post(
    "/api/proposals",
    status_code=201,
    dependencies=[Depends(require_admin)]
)
def create_proposal(data: ProposalCreate):
    return services.create_proposal(data)


@app.get(
    "/api/proposals/{proposal_id}",
    dependencies=[Depends(require_admin)]
)
def get_proposal(proposal_id: UUID):
    return services.get_proposal(proposal_id)


@app.patch(
    "/api/proposals/{proposal_id}",
    dependencies=[Depends(require_admin)]
)
def update_proposal(
    proposal_id: UUID,
    data: ProposalUpdate
):
    return services.update_proposal(proposal_id, data)


@app.delete(
    "/api/proposals/{proposal_id}",
    dependencies=[Depends(require_admin)]
)
def delete_proposal(proposal_id: UUID):
    return services.delete_proposal(proposal_id)


@app.post(
    "/api/proposals/{proposal_id}/publish",
    dependencies=[Depends(require_admin)]
)
def publish_proposal(proposal_id: UUID):
    return services.publish_proposal(proposal_id)


@app.post(
    "/api/proposals/{proposal_id}/milestones",
    dependencies=[Depends(require_admin)]
)
def add_milestone(
    proposal_id: UUID,
    data: MilestoneCreate
):
    return services.add_milestone(proposal_id, data)


@app.patch(
    "/api/milestones/{milestone_id}",
    dependencies=[Depends(require_admin)]
)
def update_milestone(
    milestone_id: UUID,
    data: MilestoneUpdate
):
    return services.update_milestone(
        milestone_id, data.status
    )


@app.get("/api/public/proposals/{share_token}")
def get_public_proposal(share_token: UUID):
    return services.get_public_proposal(share_token)


@app.post("/api/public/proposals/{share_token}/decision")
def client_decision(
    share_token: UUID,
    data: ClientDecision
):
    return services.submit_client_decision(
        share_token,
        data.decision,
        data.feedback
    )


# Mount the MCP server at a private capability URL.
app.mount(f"/mcp/{MCP_TOKEN}", mcp_app)


# Serve the compiled React application in production.
FRONTEND_DIR = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "dist"
)

if FRONTEND_DIR.exists():
    assets = FRONTEND_DIR / "assets"

    if assets.exists():
        app.mount(
            "/assets",
            StaticFiles(directory=assets),
            name="assets"
        )


@app.get("/", include_in_schema=False)
def home():
    index = FRONTEND_DIR / "index.html"

    if index.exists():
        return FileResponse(index)

    return {
        "application": "ClientFlow",
        "status": "Backend running",
        "documentation": "/docs"
    }


@app.get("/share/{share_token}", include_in_schema=False)
def share_page(share_token: UUID):
    index = FRONTEND_DIR / "index.html"

    if index.exists():
        return FileResponse(index)

    raise HTTPException(
        status_code=503,
        detail="Frontend has not been built yet"
    )
