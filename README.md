# ClientFlow

**From conversations to client commitments.**

ClientFlow is a Claude-connected proposal and project management workspace designed for freelancers, consultants, and small agencies.

It transforms natural-language client requirements into persistent, editable business proposals that can be published, approved, and managed independently of Claude.

## Live Application

https://clientflow-633a.onrender.com

## The Problem

Freelancers often use AI assistants to generate proposals, but the resulting content remains trapped inside conversations. They must manually transfer it into documents, communicate revisions, collect client approvals, and track project progress using separate tools.

ClientFlow brings these activities into a single workspace.

## Key Features

- Create structured client proposals directly from Claude using MCP.
- Store proposals and milestones in a persistent PostgreSQL database.
- Review and edit AI-generated proposals before publishing.
- Generate unique client-facing proposal links.
- Allow clients to approve or reject proposals with feedback.
- Track project milestones after approval.
- Monitor proposal status and approved project value.
- Create proposals manually without Claude.

## Architecture

Claude → MCP Server → FastAPI → Neon PostgreSQL

React Dashboard → REST API → FastAPI → Neon PostgreSQL

Client Portal → Public REST API → FastAPI

Claude handles reasoning and content generation. ClientFlow handles persistent storage, business rules, human editing, publishing, client approvals, and project tracking.

ClientFlow does not require any AI model API keys.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Integration | Model Context Protocol (MCP) |
| Database | Neon PostgreSQL |
| Database driver | Psycopg |
| Deployment | Render |
| Version control | Git and GitHub |

## MCP Tools

| Tool | Description |
|---|---|
| create_proposal | Create a structured proposal with milestones |
| list_proposals | Retrieve existing proposals |
| get_proposal | Retrieve detailed proposal information |
| update_proposal | Modify proposal content |
| add_milestone | Add project milestones |
| publish_proposal | Publish a proposal for client review |

## Connecting Claude

1. Open Claude and navigate to Plugins or Connectors.
2. Select Add custom connector.
3. Enter the private MCP server URL supplied by the developer.
4. Select No authentication as the sign-in method.
5. Name the connector ClientFlow and complete the connection.
6. Enable ClientFlow in a Claude conversation.

The private connector URL is supplied separately to authorized evaluators.

## Example Prompt

Create a client proposal for a responsive company website with a CMS for GreenLeaf Technologies. Set the budget to 3500 USD and duration to six weeks. Include five project milestones and save the proposal as a draft using ClientFlow.

## Business Workflow

1. Create a proposal through Claude.
2. Review the saved proposal in ClientFlow.
3. Edit the scope, budget, or timeline.
4. Publish the proposal.
5. Share the public proposal link with the client.
6. Collect client approval or rejection.
7. Track project milestones.

## Local Development

Clone the repository:

```bash
git clone https://github.com/Mohan2618/ClientFlow.git
cd ClientFlow
```

### Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment and install dependencies:

```bash
pip install -r requirements.txt
```

Configure the following environment variables in backend/.env:

```env
DATABASE_URL=your_postgresql_connection_string
APP_BASE_URL=http://localhost:8000
ADMIN_TOKEN=your_admin_token
MCP_TOKEN=your_mcp_token
```

Initialize the required PostgreSQL tables before starting the backend.

```bash
python -m uvicorn main:app --port 8000 --no-access-log
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Business Model

ClientFlow is designed as a subscription-based SaaS product for freelancers and small agencies.

The proposed pricing model includes a free entry-level plan, a $12/month professional plan, and a future $29/month agency plan.

Customers use their own Claude accounts, allowing ClientFlow to focus on business infrastructure rather than AI inference costs.

## Validation

- Backend functional tests passed.
- Local and remote MCP tests passed.
- Claude connector integration verified.
- Live proposal creation, editing, approval, and milestone tracking verified.

## Current Limitations

ClientFlow is a functional single-workspace MVP. Multi-tenant authentication, subscription billing, advanced access control, and production-grade OAuth are planned future improvements.

The application currently contains demonstration data rather than actual customer transactions.

## Developer

Mohan Lingabathina

Built for the Volopay Product & Growth Internship assignment.