import Schema from "@deepseek-ai/schemastery";
import { createService, routes } from "../src/server.mjs";
export const name = "find-museum-main";
export const inject = ["webServer", "connection"];
export const Config = Schema.object({});
// Only older hosts omit the peer. Never retry a rejected peer using headers.
function requestRejection(connection, req, peer) {
  if (peer !== undefined) {
    if (peer?.signal?.aborted !== false) return 401;
    return peer.principal?.kind === "owner" ? undefined : 403;
  }
  if (typeof connection?.requestRejection !== "function") return 503;
  return connection.requestRejection(req);
}

export function apply(ctx) {
  const service = createService();
  ctx.effect(() => () => service.close());
  for (const path of routes)
    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: "exact",
          path,
          auth: "required",
          handler(req, res, peer) {
            const rejection = requestRejection(ctx.connection, req, peer);
            if (rejection !== undefined) {
              res.writeHead(rejection);
              res.end(rejection === 503 ? "Connection authentication unavailable" : "Authentication required");
              return;
            }
            return service.handle(req, res);
          },
        }),
      "find-museum " + path,
    );
}
