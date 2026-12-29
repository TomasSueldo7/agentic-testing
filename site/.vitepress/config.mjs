import { defineConfig } from 'vitepress';
import { AUTHOR, LICENSE_URL, ORIGIN, REPO_NAME, REPO_URL, SITE_URL, VERSION } from '../../scripts/meta.mjs';
import { GROUPS, GUIDE_HTML, prefix } from '../pages.mjs';

const base = `/${REPO_NAME}/`;

const T = {
  es: {
    guide: 'Guía', downloads: 'Descargas', interactive: 'Guía interactiva', changes: 'Cambios por versión', more: 'Más',
    description: 'Agentes de QA para Claude Code y Cursor: del requerimiento al plan Gherkin, y de ahí a tests automatizados o a una ejecución manual en la app real, con evidencia.',
    license: ['Gratis, con el nombre del autor y sin modificarlo.', 'Ver la licencia'],
    ui: {
      outline: { label: 'En esta página', level: [2, 3] }, docFooter: { prev: 'Anterior', next: 'Siguiente' },
      darkModeSwitchLabel: 'Apariencia', lightModeSwitchTitle: 'Usar tema claro', darkModeSwitchTitle: 'Usar tema oscuro',
      sidebarMenuLabel: 'Menú', returnToTopLabel: 'Volver arriba', langMenuLabel: 'Cambiar idioma', skipToContentLabel: 'Ir al contenido',
      notFound: { title: 'Página no encontrada', quote: 'La dirección no existe o cambió de lugar.', linkText: 'Ir al inicio', linkLabel: 'Ir al inicio' },
    },
  },
  en: {
    guide: 'Guide', downloads: 'Downloads', interactive: 'Interactive guide', changes: 'Changes per version', more: 'More',
    description: 'QA agents for Claude Code and Cursor: from the requirement to the Gherkin plan, and from there to automated tests or a manual execution on the real app, with evidence.',
    license: ["Free to use, with the author's name and without modifying it.", 'See the license'],
    ui: {
      outline: { label: 'On this page', level: [2, 3] },
      notFound: { title: 'Page not found', quote: 'The address does not exist or has moved.', linkText: 'Go to the home page', linkLabel: 'Go to the home page' },
    },
  },
};

function theme(lang) {
  const t = T[lang];
  const p = prefix(lang);
  return {
    ...t.ui,
    nav: [
      { text: t.guide, link: `${p}guide/introduction`, activeMatch: `^${p}guide/` },
      { text: t.interactive, link: `/${GUIDE_HTML[lang]}`, target: '_self', noIcon: true },
      { text: t.downloads, link: `${p}downloads` },
      { text: `v${VERSION}`, link: `${p}changelog` },
    ],
    sidebar: [
      ...GROUPS.map((g) => ({ text: g.title[lang], items: g.pages.map((x) => ({ text: x.title[lang], link: `${p}guide/${x.slug}` })) })),
      { text: t.more, items: [{ text: t.downloads, link: `${p}downloads` }, { text: t.changes, link: `${p}changelog` }] },
    ],
    footer: { message: LICENSE_URL ? `${t.license[0]} <a href="${LICENSE_URL}">${t.license[1]}</a>` : undefined, copyright: `© 2026 ${AUTHOR}` },
  };
}

export default defineConfig({
  base,
  srcDir: '.pages',
  cleanUrls: true,
  title: 'Agentic Testing',
  titleTemplate: ':title · Agentic Testing',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Agentic Testing' }],
  ],
  ...(SITE_URL && { sitemap: { hostname: SITE_URL } }),
  locales: {
    root: { label: 'Español', lang: 'es', description: T.es.description, themeConfig: theme('es') },
    en: { label: 'English', lang: 'en', link: '/en/', description: T.en.description, themeConfig: theme('en') },
  },
  themeConfig: {
    pkg: { version: VERSION, origin: ORIGIN },
    ...(REPO_URL && { socialLinks: [{ icon: 'github', link: REPO_URL }] }),
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar' },
              modal: {
                displayDetails: 'Mostrar detalles', resetButtonTitle: 'Borrar la búsqueda', backButtonTitle: 'Cerrar', noResultsText: 'Sin resultados para',
                footer: { selectText: 'abrir', navigateText: 'moverse', closeText: 'cerrar' },
              },
            },
          },
        },
      },
    },
  },
  markdown: {
    config(md) {
      const fence = md.renderer.rules.fence;
      md.renderer.rules.fence = (tokens, i, ...rest) => (tokens[i].info.trim() === 'mermaid'
        ? `<Mermaid code="${encodeURIComponent(tokens[i].content)}" />`
        : fence(tokens, i, ...rest));
    },
  },
  vite: { build: { chunkSizeWarningLimit: 1500 } },
});
