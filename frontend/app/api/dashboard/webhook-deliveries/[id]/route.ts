import { scopedProxy } from "../../_scoped"

type Context = { params: Promise<{ id: string }> }

export async function GET(request: Request, context: Context) {
  const id = (await context.params).id
  return scopedProxy(request, `/api/v1/webhook-deliveries/${id}`, `/api/v1/webhook-deliveries/${id}`, "GET")
}
