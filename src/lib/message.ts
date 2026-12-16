import { firstName } from './format';

export const DEFAULT_TEMPLATE =
  '¡Hola {nombre}! ¿Se te notan huecos? Reservá tu relleno esta semana y la limpieza corre por nuestra cuenta. {link}';

/** Variables: {nombre} (primer nombre), {link}, {beneficio}, {estudio}. */
export function renderTemplate(template: string, vars: { nombre: string; link: string; beneficio?: string; estudio?: string }): string {
  const map: Record<string, string> = {
    nombre: firstName(vars.nombre),
    link: vars.link,
    beneficio: vars.beneficio ?? '',
    estudio: vars.estudio ?? '',
  };
  return template.replace(/\{(nombre|link|beneficio|estudio)\}/g, (_, k: string) => map[k]).replace(/[ \t]+\n/g, '\n').trim();
}
