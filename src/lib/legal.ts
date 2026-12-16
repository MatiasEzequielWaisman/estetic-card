import type { StudioSettings } from './types';

/** Textos base. La administradora los puede reemplazar desde Configuración. Conviene que los revise una abogada/o. */
export function defaultTerms(s: StudioSettings): string {
  return `Condiciones de la tarjeta de fidelidad de ${s.name}

1. Cómo funciona. Cada visita de relleno que ${s.name} registre suma un círculo en tu tarjeta. Con ${s.visits_per_card - 1} rellenos pagos, el ${s.visits_per_card}.º es gratis (${s.reward_name}).

2. Quién suma. Las visitas y los canjes los registra únicamente el personal del estudio. No se pueden sumar desde tu celular.

3. Recomendaciones. Cuando una amiga se registra con tu enlace y completa su primera visita, tu tarjeta suma una visita extra, una sola vez por amiga. No se puede usar el propio enlace ni repetir teléfonos o emails.

4. Vigencia y cambios. Los beneficios no son canjeables por dinero ni transferibles. ${s.name} puede modificar las condiciones o el premio avisando en la app; las visitas ya registradas se respetan.

5. Tus datos. Los usamos solo para gestionar tu tarjeta y, si lo aceptás, para enviarte promociones. Más detalle en la Política de privacidad.`;
}

export function defaultPrivacy(s: StudioSettings): string {
  return `Política de privacidad de ${s.name}

Qué datos guardamos. Nombre, WhatsApp, email, cumpleaños (si lo cargás), el historial de visitas y premios, y si aceptaste recibir promociones.

Para qué los usamos. Para identificarte, llevar tu tarjeta de fidelidad, acreditar recomendaciones y, solo si tildaste la casilla de promociones, escribirte por WhatsApp (por ejemplo, para recordarte tu próximo relleno). Podés cambiar esa opción cuando quieras desde "Mi perfil".

Con quién los compartimos. No vendemos ni cedemos tus datos. Usamos proveedores de infraestructura (alojamiento y base de datos) que los procesan por cuenta nuestra.

Seguridad. Cada clienta solo puede ver sus propios datos. Tu código QR es un identificador aleatorio: no contiene tu teléfono.

Tus derechos. Conforme a la Ley 25.326 de Protección de los Datos Personales, podés acceder, rectificar y pedir la supresión de tus datos escribiéndonos${s.whatsapp ? ' por WhatsApp' : ''}. La Agencia de Acceso a la Información Pública es el órgano de control de la ley y atiende denuncias y reclamos por incumplimientos.`;
}

export function paragraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}
