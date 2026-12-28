import { tenantProxy } from "../../../_scoped"

type Context = { params: Promise<{ id: string; action: string }> }

export async function POST(request: Request, context: Context) {
  const { id, action } = await context.params
  if (action !== "suspend" && action !== "activate") return Response.json({ error: "Unsupported action" }, { status: 404 })
  return tenantProxy(request, `/api/v1/tenants/${id}/${action}`, id, "POST")
}
