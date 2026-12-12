import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SESSION_COOKIE = "bill2excel_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_BODY_BYTES = 4096;

const sendJson = (response, status, value) => {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(value));
};

const parseCookies = (header = "") =>
  Object.fromEntries(
    header.split(";").flatMap((part) => {
      const separator = part.indexOf("=");
      if (separator < 0) return [];
      return [
        [
          part.slice(0, separator).trim(),
          part.slice(separator + 1).trim(),
        ],
      ];
    })
  );

const readJsonBody = (request) =>
  new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    let oversized = false;

    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        oversized = true;
        body = "";
        return;
      }
      if (!oversized) body += chunk;
    });

    request.on("end", () => {
      if (oversized) {
        reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { status: 400 }));
      }
    });

    request.on("error", reject);
  });

const isSameOrigin = (request) => {
  const origin = request.headers.origin;
  if (!origin) return true;

  try {
    const parsedOrigin = new URL(origin);
    return (
      (parsedOrigin.protocol === "http:" ||
        parsedOrigin.protocol === "https:") &&
      parsedOrigin.host === request.headers.host
    );
  } catch {
    return false;
  }
};

export const createAuthApi = (environment = {}) => {
  const adminLoginId = environment.ADMIN_LOGIN_ID || "";
  const adminPassword = environment.ADMIN_PASSWORD || "";
  const sessionSecret = environment.SESSION_SECRET || "";
  const configured =
    adminLoginId.trim() !== "" &&
    adminPassword.length >= 6 &&
    sessionSecret.length >= 32;
  const passwordSalt = `bill2excel-admin:${sessionSecret}`;
  const expectedPasswordHash = configured
    ? scryptSync(adminPassword, passwordSalt, 64)
    : null;
  const failedAttempts = new Map();
  const activeSessions = new Set();
  const useSecureCookie = environment.NODE_ENV === "production";

  const signSession = (encodedPayload) =>
    createHmac("sha256", sessionSecret)
      .update(encodedPayload)
      .digest("base64url");

  const getSession = (request) => {
    if (!configured) return null;

    const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
    if (!token) return null;

    const separator = token.lastIndexOf(".");
    if (separator < 1) return null;
    const encodedPayload = token.slice(0, separator);
    const signature = token.slice(separator + 1);
    const expectedSignature = signSession(encodedPayload);
    const actualBytes = Buffer.from(signature);
    const expectedBytes = Buffer.from(expectedSignature);

    if (
      actualBytes.length !== expectedBytes.length ||
      !timingSafeEqual(actualBytes, expectedBytes)
    ) {
      return null;
    }

    try {
      const payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf8")
      );
      if (
        payload.loginId !== adminLoginId ||
        typeof payload.sessionId !== "string" ||
        !activeSessions.has(payload.sessionId) ||
        !Number.isFinite(payload.expiresAt) ||
        payload.expiresAt <= Date.now()
      ) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  };

  const setSessionCookie = (response, loginId) => {
    const sessionId = randomBytes(32).toString("base64url");
    activeSessions.clear();
    activeSessions.add(sessionId);
    const payload = Buffer.from(
      JSON.stringify({
        loginId,
        sessionId,
        expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
      })
    ).toString("base64url");
    const token = `${payload}.${signSession(payload)}`;
    const secure = useSecureCookie ? "; Secure" : "";
    response.setHeader(
      "Set-Cookie",
      `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure}`
    );
  };

  const clearSessionCookie = (response) => {
    const secure = useSecureCookie ? "; Secure" : "";
    response.setHeader(
      "Set-Cookie",
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`
    );
  };

  const isRateLimited = (address) => {
    const now = Date.now();
    const current = failedAttempts.get(address);
    if (!current || now - current.startedAt >= LOGIN_WINDOW_MS) {
      failedAttempts.set(address, { startedAt: now, count: 0 });
    }
    return failedAttempts.get(address).count >= MAX_LOGIN_ATTEMPTS;
  };

  const recordFailedAttempt = (address) => {
    const current = failedAttempts.get(address);
    current.count += 1;
    if (failedAttempts.size > 10000) {
      for (const [key, value] of failedAttempts) {
        if (Date.now() - value.startedAt >= LOGIN_WINDOW_MS) {
          failedAttempts.delete(key);
        }
      }
    }
  };

  return (request, response, next) => {
    let pathname;
    try {
      pathname = new URL(request.url, "http://localhost").pathname;
    } catch {
      sendJson(response, 400, { error: "Invalid request URL." });
      return;
    }

    if (!pathname.startsWith("/api/auth/")) {
      next();
      return;
    }

    const handleRequest = async () => {
      if (!configured) {
        sendJson(response, 503, {
          error:
            "Server login is not configured. Set ADMIN_LOGIN_ID, ADMIN_PASSWORD, and a 32-character SESSION_SECRET in the server environment.",
        });
        return;
      }

      if (pathname === "/api/auth/session" && request.method === "GET") {
        const session = getSession(request);
        sendJson(
          response,
          200,
          session
            ? { authenticated: true, loginId: session.loginId }
            : { authenticated: false }
        );
        return;
      }

      if (pathname === "/api/auth/login" && request.method === "POST") {
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { error: "Cross-origin login is not allowed." });
          return;
        }

        const address = request.socket.remoteAddress || "unknown";
        if (isRateLimited(address)) {
          sendJson(response, 429, {
            error: "Too many login attempts. Wait 15 minutes and try again.",
          });
          return;
        }

        const contentType = request.headers["content-type"] || "";
        if (!contentType.toLowerCase().includes("application/json")) {
          sendJson(response, 415, { error: "Login requests must use JSON." });
          return;
        }

        const body = await readJsonBody(request);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          sendJson(response, 400, { error: "Login details must be a JSON object." });
          return;
        }
        const loginId =
          typeof body.loginId === "string" ? body.loginId.trim() : "";
        const password =
          typeof body.password === "string" ? body.password : "";

        if (loginId.length > 128 || password.length > 1024) {
          recordFailedAttempt(address);
          sendJson(response, 401, { error: "Invalid login ID or password." });
          return;
        }

        const candidateHash = scryptSync(password, passwordSalt, 64);
        const passwordMatches = timingSafeEqual(
          candidateHash,
          expectedPasswordHash
        );
        if (loginId !== adminLoginId || !passwordMatches) {
          recordFailedAttempt(address);
          sendJson(response, 401, { error: "Invalid login ID or password." });
          return;
        }

        failedAttempts.delete(address);
        setSessionCookie(response, adminLoginId);
        sendJson(response, 200, {
          authenticated: true,
          loginId: adminLoginId,
        });
        return;
      }

      if (pathname === "/api/auth/logout" && request.method === "POST") {
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { error: "Cross-origin logout is not allowed." });
          return;
        }
        const session = getSession(request);
        if (session) activeSessions.delete(session.sessionId);
        clearSessionCookie(response);
        sendJson(response, 200, { authenticated: false });
        return;
      }

      sendJson(response, 404, { error: "Authentication endpoint not found." });
    };

    handleRequest().catch((error) => {
      sendJson(
        response,
        Number.isInteger(error.status) ? error.status : 500,
        {
          error:
            error instanceof Error
              ? error.message
              : "Authentication request failed.",
        }
      );
    });
  };
};
