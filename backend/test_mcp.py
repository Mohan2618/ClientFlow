
import asyncio

from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

from config import MCP_TOKEN


async def main():

    url = f"https://clientflow-633a.onrender.com/mcp/{MCP_TOKEN}/"

    async with streamablehttp_client(url) as (
        read_stream,
        write_stream,
        _
    ):
        async with ClientSession(
            read_stream,
            write_stream
        ) as session:

            # 1. Initialize MCP connection
            await session.initialize()

            print("[PASS] MCP connection established")

            # 2. Discover available tools
            tools = await session.list_tools()

            print("\nAvailable MCP tools:")

            tool_names = [tool.name for tool in tools.tools]

            for name in tool_names:
                print(f" - {name}")

            expected_tools = {
                "create_proposal",
                "list_proposals",
                "get_proposal",
                "update_proposal",
                "add_milestone",
                "publish_proposal"
            }

            assert expected_tools.issubset(set(tool_names))

            print("\n[PASS] All six MCP tools discovered")

            # 3. Create a proposal using MCP
            result = await session.call_tool(
                "create_proposal",
                arguments={
                    "client_name": "Sarah Wilson",
                    "client_company": "Bright Digital",
                    "title": "Social Media Management",
                    "description": "Monthly social media services",
                    "scope": "Content planning and analytics",
                    "budget": 1200,
                    "currency": "USD",
                    "duration": "1 month",
                    "milestones": [
                        {
                            "title": "Content strategy",
                            "description": "Prepare monthly plan"
                        },
                        {
                            "title": "Content delivery",
                            "description": "Deliver campaign assets"
                        }
                    ]
                }
            )

            if result.isError:
                raise RuntimeError(str(result.content))

            print("[PASS] MCP proposal creation")

            # 4. Retrieve proposals using MCP
            result = await session.call_tool(
                "list_proposals",
                arguments={}
            )

            if result.isError:
                raise RuntimeError(str(result.content))

            assert "Social Media Management" in str(
                result.content
            )

            print("[PASS] MCP proposal retrieval")

            print("\nALL MCP TESTS PASSED!")


if __name__ == "__main__":
    asyncio.run(main())
