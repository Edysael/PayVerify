// Redirección relativa: detrás de un proxy, request.url trae la dirección interna del servidor
// (http://localhost:3000), así que el navegador debe resolver la ruta contra el dominio que visita.
export function redirectTo(path: string): Response {
  return new Response(null, { status: 307, headers: { Location: path } });
}
