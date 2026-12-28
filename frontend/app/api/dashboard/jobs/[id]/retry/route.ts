import { scopedProxy } from "../../../_scoped"

type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: Context) {
  const id = (await context.params).id
  return scopedProxy(request, `/api/v1/jobs/${id}/retry`, `/api/v1/jobs/${id}`, "POST")
}
