// Mapa del sitio. Cada página sale de secciones "##" de los documentos de src/<idioma>/docs.
// Las secciones van por posición: los documentos tienen la misma estructura en los dos idiomas.
//   'intro'  lo que hay entre el título y la primera sección
//   0, 1…    la sección en esa posición
export const DOCS = {
  readme: { es: 'README.md', en: 'README.md' },
  adoption: { es: 'ADOPTION.md', en: 'ADOPTION.md' },
  guide: { es: 'GUIA-DE-USO.md', en: 'USAGE-GUIDE.md' },
};

export const GROUPS = [
  {
    title: { es: 'Empezar', en: 'Get started' },
    pages: [
      { slug: 'introduction', title: { es: 'Qué es', en: 'What it is' }, from: [['readme', 'intro'], ['readme', 1], ['readme', 2], ['readme', 0]] },
      { slug: 'install', title: { es: 'Instalar', en: 'Install' }, from: [['adoption', 0]] },
      { slug: 'setup', title: { es: 'Configurar el proyecto', en: 'Set up the project' }, from: [['adoption', 1]] },
      { slug: 'first-run', title: { es: 'Primera corrida', en: 'First run' }, from: [['adoption', 2], ['readme', 4]] },
      { slug: 'update', title: { es: 'Actualizar', en: 'Update' }, from: [['adoption', 5]] },
    ],
  },
  {
    title: { es: 'Usar el flujo', en: 'Use the flow' },
    pages: [
      { slug: 'overview', title: { es: 'Mapa general', en: 'Overview' }, from: [['guide', 0]] },
      { slug: 'walkthrough', title: { es: 'Un issue de punta a punta', en: 'One issue end to end' }, from: [['guide', 1]] },
      { slug: 'steps', title: { es: 'Paso por paso', en: 'Step by step' }, from: [['guide', 2]] },
      { slug: 'review-rules', title: { es: 'Reglas del revisor', en: 'Reviewer rules' }, from: [['guide', 3]] },
      { slug: 'defects', title: { es: 'Clases de defecto', en: 'Defect classes' }, from: [['guide', 4]] },
      { slug: 'what-if', title: { es: 'Qué hacer si…', en: 'What to do if…' }, from: [['guide', 7]] },
    ],
  },
  {
    title: { es: 'Referencia', en: 'Reference' },
    pages: [
      { slug: 'design', title: { es: 'Decisiones de diseño', en: 'Design decisions' }, from: [['readme', 3]] },
      { slug: 'context', title: { es: 'Cómo cargan contexto', en: 'How agents load context' }, from: [['guide', 5]] },
      { slug: 'decisions', title: { es: 'Decisiones del equipo', en: 'Team decisions' }, from: [['guide', 6]] },
      { slug: 'troubleshooting', title: { es: 'Dónde se arregla cada cosa', en: 'Where each thing gets fixed' }, from: [['adoption', 3]] },
      { slug: 'runtime', title: { es: 'Claude Code y Cursor', en: 'Claude Code and Cursor' }, from: [['adoption', 6]] },
      { slug: 'glossary', title: { es: 'Glosario', en: 'Glossary' }, from: [['guide', 8]] },
    ],
  },
];

export const LANGS = ['es', 'en'];
/** El español va en la raíz y el inglés en /en/. */
export const prefix = (lang) => (lang === 'es' ? '/' : `/${lang}/`);
export const GUIDE_HTML = { es: 'guia-interactiva.html', en: 'interactive-guide.html' };
