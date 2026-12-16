const MENSAJES: Record<string, string> = {
  MISMO_DIA: 'Esta clienta ya sumó una visita hoy.',
  PREMIO_PENDIENTE: 'Tiene el premio por canjear: usá "Canjear relleno gratis".',
  SIN_PREMIO: 'Todavía no completó los rellenos para el premio.',
  YA_ANULADA: 'Esa visita ya estaba deshecha.',
  TARJETA_CERRADA: 'Esa tarjeta ya se cerró con un canje: no se puede modificar.',
  CANJE_NO_REVERSIBLE: 'No se puede deshacer el canje: la tarjeta nueva ya tiene visitas.',
  DESHACER_ORIGEN: 'Es una visita extra por recomendación. Deshacé la primera visita de la amiga y se revierte sola.',
  RECOMENDACION_CANJEADA: 'No se puede deshacer: quien la recomendó ya canjeó ese premio.',
  NO_AUTORIZADA: 'No tenés permiso para hacer esto.',
  CLIENTA_NO_ENCONTRADA: 'No encontramos a la clienta.',
  VISITA_NO_ENCONTRADA: 'No encontramos esa visita.',
  CAMPO_PROTEGIDO: 'Ese dato no se puede modificar.',
};

export function codeOf(message: string | undefined | null): string | null {
  if (!message) return null;
  return Object.keys(MENSAJES).find((k) => message.includes(k)) ?? null;
}

export function friendlyError(message: string | undefined | null): string {
  const code = codeOf(message);
  if (code) return MENSAJES[code];
  return 'Algo salió mal. Probá de nuevo en unos segundos.';
}

export type ActionResult<T = undefined> =
  | ({ ok: true; message?: string } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; code?: string | null };

export const fail = (error: string, code?: string | null): { ok: false; error: string; code?: string | null } => ({ ok: false, error, code });
