import { proxy } from "../_proxy"

export const GET = (request: Request) => proxy(request, "/api/v1/webhook-endpoints")
export const POST = (request: Request) => proxy(request, "/api/v1/webhook-endpoints")
