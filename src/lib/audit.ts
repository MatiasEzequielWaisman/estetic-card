export const AUDIT_LABELS: Record<string, string> = {
  visita_sumada: 'Sumó +1 relleno',
  visita_deshecha: 'Deshizo una visita',
  premio_canjeado: 'Canjeó el premio',
  recomendacion_acreditada: 'Se acreditó una recomendación',
  recordatorio_enviado: 'Envió un recordatorio',
  clienta_creada: 'Dio de alta a la clienta',
  clienta_editada: 'Editó los datos de la clienta',
  configuracion_editada: 'Editó la configuración',
  mensaje_recordatorio_editado: 'Editó el mensaje de recordatorio',
};
export const auditLabel = (action: string) => AUDIT_LABELS[action] ?? action.replace(/_/g, ' ');
