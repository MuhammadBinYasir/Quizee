export function sessionKey() {
  const key = process.env.JWT_SECRET;
  if (!key) throw new Error("Configure JWT_SECRET before enabling sign-in");
  return new TextEncoder().encode(key);
}
