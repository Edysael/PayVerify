"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "../lib/supabase";

const ERRORS: Record<string, string> = {
  confirm_name_mismatch: "El nombre no coincide. Escríbelo exactamente igual.",
  organization_has_activity: "No se puede eliminar: ya tiene pagos, conciliaciones, extractos u órdenes pagadas. Son registros contables.",
  forbidden: "Solo el propietario puede eliminar la organización.",
  organization_not_found: "La organización ya no existe.",
};

/** Eliminar una organización creada por error o de prueba (solo propietario, confirmando el nombre). */
export default function DeleteOrganizationButton({ organizationId, name }: { organizationId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function remove() {
    setBusy(true); setMessage("");
    try {
      const res = supabase
        ? await supabase.functions.invoke("organization-delete", { body: { organizationId, confirmName: typed } })
        : { data: null, error: new Error("Supabase no configurado") };
      if (res.error) {
        // supabase-js entrega el cuerpo de error HTTP en error.context (Response).
        let code = "";
        const ctx = (res.error as { context?: Response }).context;
        if (ctx && typeof ctx.json === "function") { try { code = (await ctx.json())?.error ?? ""; } catch { /* sin cuerpo */ } }
        setMessage(ERRORS[code] ?? "No se pudo eliminar la organización.");
        return;
      }
      if (!res.data?.ok) { setMessage("No se pudo eliminar la organización."); return; }
      // Si era la organización activa, getOrganizations ignora la cookie vieja y el panel pide elegir otra.
      setOpen(false); router.refresh();
    } catch {
      setMessage("No se pudo eliminar la organización.");
    } finally { setBusy(false); }
  }

  if (!open) return <button onClick={() => { setOpen(true); setTyped(""); setMessage(""); }}>Eliminar</button>;
  return <div role="alertdialog" aria-label={`Eliminar ${name}`} style={{ textAlign: "left", maxWidth: 320 }}>
    <p style={{ margin: "0 0 8px" }}><strong>Eliminar «{name}»</strong><br />
      <small>Se borran sus llaves de API, dispositivos, cuentas bancarias y remitentes. No se puede deshacer. Escribe el nombre para confirmar.</small></p>
    <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={name} aria-label="Nombre de la organización" maxLength={160} />
    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
      <button disabled={busy || typed.trim() !== name.trim()} onClick={() => void remove()}>{busy ? "Eliminando…" : "Eliminar definitivamente"}</button>
      <button disabled={busy} onClick={() => setOpen(false)}>Cancelar</button>
    </div>
    {message && <small role="status">{message}</small>}
  </div>;
}
