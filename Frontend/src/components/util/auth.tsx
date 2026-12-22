type User = {
  user_id?: string;
  email?: string;
  user_role_id?: number;
  full_name?: string;
  username?: string;
};

type TokenPayload = {
  user?: {
    data?: User;
  };
};

const getAuth = async (): Promise<User> => {
  const token: unknown = JSON.parse(localStorage.getItem("token") || "null");
  if (typeof token !== "string") return {};
  return (decodeTokenPayload(token).user?.data ?? {});
};

const decodeTokenPayload = (token: string): TokenPayload => {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map((character) => `%${`00${character.charCodeAt(0).toString(16)}`.slice(-2)}`)
      .join(""),
  );
  return JSON.parse(jsonPayload) as TokenPayload;
};

export default getAuth;
