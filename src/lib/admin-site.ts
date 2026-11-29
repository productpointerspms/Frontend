export function adminSiteUrl(pathname: string, search = "") {
  const origin = process.env.ADMIN_WEB_APP_BASE_URL;
  if (!origin) return null;

  try {
    const target = new URL(origin);
    if (!["https:", "http:"].includes(target.protocol) || target.username || target.password) return null;
    target.pathname = pathname;
    target.search = search;
    target.hash = "";
    return target;
  } catch {
    return null;
  }
}
