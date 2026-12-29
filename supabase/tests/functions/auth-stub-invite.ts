// Stub de _shared/auth.ts para client-invite: administrador válido; la invitación la define la prueba.
export const cors = {};
export const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
export const sha256Hex = async (v: string) => v;
const table = {
  select: () => table, eq: () => table, insert: () => table, delete: () => table,
  maybeSingle: async () => ({ data: { user_id: "u1" }, error: null }),
  single: async () => ({ data: { id: "o1", name: "Tienda" }, error: null }),
};
export const ctx: any = { url: "http://x", anon: "a", invite: null };
ctx.admin = { from: () => table, auth: { admin: {
  inviteUserByEmail: async (email: string, options: unknown) => ctx.invite(email, options),
  listUsers: async () => ({ data: { users: [] }, error: null }),
} } };
export const adminClient = () => ctx;
export const createClient = () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } }, error: null }) } });
