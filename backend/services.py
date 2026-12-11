
from uuid import UUID

from config import APP_BASE_URL
from database import get_db_connection
from schemas import ProposalCreate, ProposalUpdate


def _get_proposal(conn, proposal_id):
    proposal = conn.execute(
        """
        SELECT p.*, c.name AS client_name,
               c.email AS client_email,
               c.company AS client_company
        FROM proposals p
        JOIN clients c ON p.client_id = c.id
        WHERE p.id = %s
        """,
        (proposal_id,)
    ).fetchone()

    if not proposal:
        raise ValueError("Proposal not found")

    proposal["milestones"] = conn.execute(
        """
        SELECT * FROM milestones
        WHERE proposal_id = %s
        ORDER BY position, created_at
        """,
        (proposal_id,)
    ).fetchall()

    proposal["share_url"] = (
        f"{APP_BASE_URL}/share/{proposal['share_token']}"
        if proposal["status"] != "draft"
        else None
    )

    return proposal


def create_proposal(data: ProposalCreate, source="manual"):
    with get_db_connection() as conn:
        client = conn.execute(
            """
            INSERT INTO clients (name, email, company)
            VALUES (%s, %s, %s)
            RETURNING id
            """,
            (
                data.client_name,
                data.client_email,
                data.client_company
            )
        ).fetchone()

        proposal = conn.execute(
            """
            INSERT INTO proposals (
                client_id, title, description,
                scope, budget, currency, duration, source
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                client["id"],
                data.title,
                data.description,
                data.scope,
                data.budget,
                data.currency,
                data.duration,
                source
            )
        ).fetchone()

        proposal_id = proposal["id"]

        for position, milestone in enumerate(data.milestones):
            conn.execute(
                """
                INSERT INTO milestones (
                    proposal_id, title, description,
                    due_date, position
                )
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    proposal_id,
                    milestone.title,
                    milestone.description,
                    milestone.due_date,
                    position
                )
            )

        return _get_proposal(conn, proposal_id)


def list_proposals():
    with get_db_connection() as conn:
        return conn.execute(
            """
            SELECT p.*, c.name AS client_name,
                   c.company AS client_company
            FROM proposals p
            JOIN clients c ON p.client_id = c.id
            ORDER BY p.created_at DESC
            """
        ).fetchall()


def get_proposal(proposal_id: UUID):
    with get_db_connection() as conn:
        return _get_proposal(conn, proposal_id)


def update_proposal(proposal_id: UUID, data: ProposalUpdate):
    updates = data.model_dump(exclude_none=True)

    allowed_fields = {
        "title", "description", "scope",
        "budget", "currency", "duration"
    }

    updates = {
        key: value
        for key, value in updates.items()
        if key in allowed_fields
    }

    with get_db_connection() as conn:
        current = conn.execute(
            """
            SELECT status FROM proposals
            WHERE id = %s FOR UPDATE
            """,
            (proposal_id,)
        ).fetchone()

        if not current:
            raise ValueError("Proposal not found")

        if current["status"] == "approved":
            raise ValueError("Approved proposals cannot be edited")

        if updates:
            fields = ", ".join(
                f"{key} = %s" for key in updates
            )

            conn.execute(
                f"""
                UPDATE proposals
                SET {fields},
                    status = 'draft',
                    client_feedback = NULL,
                    approved_at = NULL
                WHERE id = %s
                """,
                (*updates.values(), proposal_id)
            )

        return _get_proposal(conn, proposal_id)


def delete_proposal(proposal_id: UUID):
    with get_db_connection() as conn:
        result = conn.execute(
            """
            DELETE FROM proposals
            WHERE id = %s AND status = 'draft'
            RETURNING id
            """,
            (proposal_id,)
        ).fetchone()

        if not result:
            raise ValueError(
                "Only existing draft proposals can be deleted"
            )

        return {"message": "Proposal deleted"}


def publish_proposal(proposal_id: UUID):
    with get_db_connection() as conn:
        result = conn.execute(
            """
            UPDATE proposals
            SET status = 'published'
            WHERE id = %s AND status = 'draft'
            RETURNING id
            """,
            (proposal_id,)
        ).fetchone()

        if not result:
            raise ValueError(
                "Only existing draft proposals can be published"
            )

        return _get_proposal(conn, proposal_id)


def get_public_proposal(share_token: UUID):
    with get_db_connection() as conn:
        result = conn.execute(
            """
            SELECT id FROM proposals
            WHERE share_token = %s
            AND status != 'draft'
            """,
            (share_token,)
        ).fetchone()

        if not result:
            raise ValueError("Published proposal not found")

        proposal = _get_proposal(conn, result["id"])

        proposal.pop("client_email", None)
        proposal.pop("client_id", None)
        proposal.pop("source", None)

        return proposal


def submit_client_decision(
    share_token: UUID,
    decision: str,
    feedback: str = ""
):
    if decision not in ("approved", "rejected"):
        raise ValueError("Invalid decision")

    with get_db_connection() as conn:
        result = conn.execute(
            """
            UPDATE proposals
            SET status = %s,
                client_feedback = %s,
                approved_at = CASE
                    WHEN %s = 'approved' THEN NOW()
                    ELSE NULL
                END
            WHERE share_token = %s
            AND status = 'published'
            RETURNING id
            """,
            (
                decision,
                feedback,
                decision,
                share_token
            )
        ).fetchone()

        if not result:
            raise ValueError(
                "Proposal is unavailable or already reviewed"
            )

        return {
            "message": "Decision recorded successfully",
            "status": decision
        }


def add_milestone(proposal_id, data):
    with get_db_connection() as conn:
        proposal = conn.execute(
            """
            SELECT id FROM proposals
            WHERE id = %s AND status = 'draft'
            FOR UPDATE
            """,
            (proposal_id,)
        ).fetchone()

        if not proposal:
            raise ValueError("An existing draft is required")

        return conn.execute(
            """
            INSERT INTO milestones (
                proposal_id, title, description,
                due_date, position
            )
            VALUES (
                %s, %s, %s, %s,
                (
                    SELECT COALESCE(MAX(position), -1) + 1
                    FROM milestones WHERE proposal_id = %s
                )
            )
            RETURNING *
            """,
            (
                proposal_id,
                data.title,
                data.description,
                data.due_date,
                proposal_id
            )
        ).fetchone()


def update_milestone(milestone_id: UUID, status: str):
    if status not in ("pending", "in_progress", "completed"):
        raise ValueError("Invalid milestone status")

    with get_db_connection() as conn:
        result = conn.execute(
            """
            UPDATE milestones m
            SET status = %s
            FROM proposals p
            WHERE m.id = %s
            AND m.proposal_id = p.id
            AND p.status = 'approved'
            RETURNING m.*
            """,
            (status, milestone_id)
        ).fetchone()

        if not result:
            raise ValueError(
                "Milestone must belong to an approved proposal"
            )

        return result
