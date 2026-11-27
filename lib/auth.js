import { SignJWT, jwtVerify } from "jose";

const TOKEN_COOKIE = "token";
const TOKEN_TTL_SECONDS = 60 * 60;

function getSecret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("JWT_SECRET must be set to a random string of at least 32 characters");
  }
  return new TextEncoder().encode(value);
}

export async function signToken(user) {
  return new SignJWT({
    fullname: user.fullname,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifyToken(token) {
  if (!token) return null;
  const secret = getSecret();

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    const id = Number(payload.sub);
    const roles = ["member", "staff", "admin", "shop"];

    if (
      !Number.isInteger(id) ||
      typeof payload.fullname !== "string" ||
      typeof payload.email !== "string" ||
      !roles.includes(payload.role)
    ) {
      return null;
    }

    return {
      id,
      fullname: payload.fullname,
      email: payload.email,
      role: payload.role,
    };
  } catch (error) {
    if (error.code?.startsWith("ERR_JWT_") || error.code?.startsWith("ERR_JWS_")) {
      return null;
    }
    throw error;
  }
}

export function setAuthCookie(response, token) {
  response.cookies.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_TTL_SECONDS,
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
