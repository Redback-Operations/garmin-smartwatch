import { session, type SessionContext } from "../../../server/sessions";

export function onRequest(context: SessionContext & { params: { id: string | string[] } }) {
  return session(context, context.params.id);
}
