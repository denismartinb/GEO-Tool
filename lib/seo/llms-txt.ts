import { BLOG_POSTS, BLOG_CLUSTERS } from "@/lib/blog/posts";
import { GLOSSARY_TERMS } from "@/lib/glosario/terms";
import { DOCS_NAV } from "@/lib/docs/nav";
import { CANONICAL_DEFINITION } from "@/lib/brand/canonical-definition";
import { SITE_URL } from "./metadata";

/**
 * Constructor de `/llms.txt` (SEO-POS-1, T6).
 *
 * Antes era un fichero estático en `public/`, mantenido a mano, y había
 * derivado hasta listar 5 de 10 artículos, 1 de 3 comparativas y ninguna de
 * las 15 páginas de glosario. Es precisamente el fichero sobre el que el
 * producto publica una guía: que estuviera rancio no era solo un problema de
 * cobertura, era un problema de credibilidad.
 *
 * Se genera desde las mismas fuentes de verdad que el sitemap, así que una
 * pieza nueva entra sola. `llms-txt.test.ts` exige que no falte ninguna.
 */

/** Comparativas publicadas. No tienen SSOT propia de rutas — esta es la lista. */
export const COMPARATIVAS = [
  {
    path: "/comparativas/mejores-herramientas-geo-en-espanol",
    title: "Las mejores herramientas GEO en 2026",
    note: "comparativa de las herramientas de visibilidad en IA, con precios."
  },
  {
    path: "/comparativas/genscore-vs-otterly",
    title: "GenScore vs Otterly",
    note: "comparativa honesta, incluidas las filas donde gana Otterly."
  },
  {
    path: "/comparativas/genscore-vs-rankscale",
    title: "GenScore vs RankScale",
    note: "comparativa honesta, incluidas las filas donde gana RankScale."
  },
  {
    path: "/comparativas/genscore-vs-peec-ai",
    title: "GenScore vs Peec AI",
    note: "comparativa honesta, incluidas las filas donde gana Peec AI."
  },
  {
    path: "/comparativas/genscore-vs-profound",
    title: "GenScore vs Profound",
    note: "comparativa honesta, incluidas las filas donde gana Profound."
  },
  {
    path: "/comparativas/alternativas-a-otterly",
    title: "Alternativas a Otterly en 2026",
    note: "cinco alternativas ordenadas por el límite que te hace buscarlas, con lo que cada una no resuelve."
  },
  {
    path: "/comparativas/profound-vs-peec-ai-vs-otterly",
    title: "Profound vs Peec AI vs Otterly",
    note: "comparativa neutral a tres, con fuentes fechadas en cada fila."
  },
  {
    path: "/comparativas/alternativas-a-peec-ai",
    title: "Alternativas a Peec AI en 2026",
    note: "siete alternativas ordenadas por el límite que te hace buscarlas, con lo que cada una no resuelve."
  }
] as const;

function line(title: string, path: string, note?: string): string {
  return `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;
}

export function buildLlmsTxt(): string {
  const sections: string[] = [];

  sections.push(
    `# GenScore

> ${CANONICAL_DEFINITION} Escanea prompts reales de tu categoría y
> calcula el GEO Score, una puntuación de 0 a 100 que resume si la IA
> menciona la marca, con qué protagonismo, cómo sale frente a su
> competencia, si cita su web como fuente y si esa web está técnicamente
> preparada para ser citada. Después genera recomendaciones concretas
> para mejorarlo.`
  );

  sections.push(
    `## Producto

${line("Qué es GenScore", "/que-es-genscore", "qué es el producto, qué mide y en qué se diferencia del SEO.")}
${line("Quiénes somos", "/sobre-genscore", "quién hace GenScore, desde dónde, cómo mide y cómo contactar.")}
${line("Estudios", "/estudios", "estudios de GenScore sobre búsqueda con IA en España: dato propio y recopilaciones con fuente.")}
${line("Qué es el GEO", "/geo", "guía visual de Generative Engine Optimization.")}
${line("Precios", "/precios", "planes Starter, Pro y Agencia, mensuales y sin permanencia.")}
${line("¿Aparece tu marca en ChatGPT?", "/gratis/aparece-mi-marca-en-chatgpt", "comprobación real y anónima contra ChatGPT, sin registro.")}
${line("Crear cuenta", "/signup", "registro y elección de plan, mensual y sin permanencia.")}
${line("Versión completa de este fichero", "/llms-full.txt", "el contenido clave del sitio en texto plano, en un solo documento.")}`
  );

  sections.push(
    `## Docs

${line("Documentación", "/docs", "índice.")}
${DOCS_NAV.flatMap((section) =>
  section.pages.map((page) => line(page.title, `/docs/${page.slug}`, page.description))
).join("\n")}`
  );

  sections.push(
    `## Comparativas

${line("Comparativas", "/comparativas", "índice.")}
${COMPARATIVAS.map((c) => line(c.title, c.path, c.note)).join("\n")}`
  );

  sections.push(
    `## Blog

${line("Blog", "/blog", "índice por cluster temático.")}
${BLOG_CLUSTERS.map((c) => line(c.title, `/blog/${c.key}`, c.description)).join("\n")}
${BLOG_POSTS.map((p) => line(p.title, `/blog/${p.slug}`, p.description)).join("\n")}`
  );

  sections.push(
    `## Glosario

${line("Glosario GEO", "/glosario", "términos clave explicados en una frase.")}
${GLOSSARY_TERMS.map((t) => line(t.term, `/glosario/${t.slug}`, t.definition)).join("\n")}`
  );

  sections.push(
    `## Legal

${line("Privacidad", "/privacidad")}
${line("Cookies", "/cookies")}
${line("Términos", "/terminos")}`
  );

  return `${sections.join("\n\n")}\n`;
}
