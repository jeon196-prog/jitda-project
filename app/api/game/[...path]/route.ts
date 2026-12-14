import { env } from "cloudflare:workers";
import { handleGameRequest } from "../../../../lib/game-server.mjs";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGameRequest(request, env.DB);
}

export async function POST(request: Request) {
  return handleGameRequest(request, env.DB);
}
