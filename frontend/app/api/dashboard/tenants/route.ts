import { proxy } from "../_proxy"
export const GET = (request: Request) => proxy(request, "/api/v1/auth/me/tenants")
export const POST = (request: Request) => proxy(request, "/api/v1/auth/create-tenant")
