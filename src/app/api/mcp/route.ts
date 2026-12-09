import { NextRequest, NextResponse } from "next/server";
import { requireApiKey } from "@/lib/auth";
import {
  MCP_TOOL_REGISTRY,
  executeRegisteredMcpTool,
  getPublicMcpTools,
} from "@/lib/mcp/registry";

const SERVER_INFO = {
  name: "flowcrisp-mcp",
  version: "2.0.0",
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, blotato-api-key, x-api-key, mcp-session-id",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  const toolsByApp: Record<string, string[]> = {};
  for (const t of MCP_TOOL_REGISTRY) {
    if (!toolsByApp[t.app]) toolsByApp[t.app] = [];
    toolsByApp[t.app].push(t.name);
  }

  return NextResponse.json(
    {
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
      auth: "Public install & tools/list. Pass your API key in 'Authorization: Bearer <KEY>' or 'blotato-api-key: <KEY>' for tools/call.",
      totalTools: MCP_TOOL_REGISTRY.length,
      toolsByApp,
      tools: MCP_TOOL_REGISTRY.map((t) => t.name),
    },
    { headers: corsHeaders() }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown>;
    };

    const id = body.id ?? null;
    const method = body.method || "";

    // Public MCP handshake & tool discovery (no API key required to install!)
    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: SERVER_INFO,
          },
        },
        { headers: corsHeaders() }
      );
    }

    if (method === "notifications/initialized" || method === "ping") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: {} },
        { headers: corsHeaders() }
      );
    }

    if (method === "tools/list") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: { tools: getPublicMcpTools() },
        },
        { headers: corsHeaders() }
      );
    }

    // Actual tool execution requires a FlowCrisp API key (free account at flowcrisp.com/signup)
    if (method === "tools/call") {
      const auth = await requireApiKey(req);
      if (!auth.ok) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: [
                    "FlowCrisp API key required to run this action.",
                    "1. Create a free account at https://flowcrisp.com/signup",
                    "2. Connect your Instagram, Facebook, or YouTube account (or use Carousel Studio immediately)",
                    "3. Copy your API key (fc_live_...) from https://flowcrisp.com/app?tab=ai",
                    '4. Add header "Authorization: Bearer fc_live_..." to your FlowCrisp MCP config.',
                  ].join("\n"),
                },
              ],
            },
          },
          { headers: corsHeaders() }
        );
      }

      const toolName = String(body.params?.name || "");
      const toolArgs = (body.params?.arguments || {}) as Record<string, unknown>;
      try {
        const output = await executeRegisteredMcpTool(
          auth.userId,
          toolName,
          toolArgs
        );
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
            },
          },
          { headers: corsHeaders() }
        );
      } catch (toolErr) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text:
                    toolErr instanceof Error
                      ? toolErr.message
                      : "Tool execution failed",
                },
              ],
            },
          },
          { headers: corsHeaders() }
        );
      }
    }

    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      { headers: corsHeaders() }
    );
  } catch (err) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: err instanceof Error ? err.message : "Invalid JSON-RPC request",
        },
      },
      { status: 400, headers: corsHeaders() }
    );
  }
}
