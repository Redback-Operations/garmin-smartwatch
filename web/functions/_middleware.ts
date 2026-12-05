interface Env {
  SITE_USER?: string;
  SITE_PASSWORD?: string;
}

type Context = {
    request: Request;
    env: Env;
    next: () => Promise<Response>;
}

function askToLogIn(): Response {
  return new Response("Login required.", {
    status: 401,
    headers: {
      "WWW-Authenticate":
        'Basic realm="Garmin Cadence dashboard", charset="UTF-8"',
    },
  });
}

async function sameText(a: string, b: string): Promise<boolean> {
    const enc = new TextEncoder();
    const [ha, hb] = await Promise.all([
        crypto.subtle.digest("SHA-256", enc.encode(a)),
        crypto.subtle.digest("SHA-256", enc.encode(b)),
    ]);
    const x = new Uint8Array(ha);
    const y = new Uint8Array(hb);
    let diff = 0;
    for (let i = 0; i < x.length; i++) {
        diff |= x[i] ^ y[i];
    }
    return diff === 0;
}

export const onRequest = async (context: Context): Promise<Response> =>{
    const {SITE_USER, SITE_PASSWORD} = context.env;

    if (!SITE_USER || !SITE_PASSWORD) {
        return new Response("Login is not set up yet.", { status: 503 });
    }

    const header = context.request.headers.get("Authorization") ?? "";
    if (!header.startsWith("Basic ")) return askToLogIn();

    let decoded: string;
    try{
        decoded = new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0)))
    } catch {
        return askToLogIn();
    }

    const split = decoded.indexOf(":");
    if (split < 0) return askToLogIn();

    const userOk = await sameText(decoded.slice(0, split), SITE_USER);
    const passwordOk = await sameText(decoded.slice(split + 1), SITE_PASSWORD);
    
    if (!userOk || !passwordOk) return askToLogIn();

    return context.next();
}
