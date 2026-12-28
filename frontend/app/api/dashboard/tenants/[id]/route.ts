import { tenantProxy } from "../../_scoped"

type Context = { params: Promise<{ id: string }> }

export async function DELETE(request: Request, context: Context) {
  const id = (await context.params).id
  return tenantProxy(request, `/api/v1/tenants/${id}`, id, "DELETE")
}
