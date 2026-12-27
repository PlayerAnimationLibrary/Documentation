const {readOutputHTMLFile} = require('@docusaurus/utils');
const {load} = require('cheerio');
const {readFile, writeFile} = require('node:fs/promises');
const path = require('node:path');

const projects = {
  emotecraft: 'Emotecraft',
  pal: 'PlayerAnimationLibrary (PAL)',
  mochafloats: 'MochaFloats',
};

// Use the published article and its actual anchors so MDX, admonitions, and
// generated headings have the same content and links as the site.
function sectionsFor(html, route, project) {
  const $ = load(html.toString());
  const article = $('article .theme-doc-markdown');
  article.find('button, script, style, svg, .hash-link, [aria-hidden=true]').remove();
  article.find('li, tr, .token-line, .theme-admonition > div').append('\n');
  article.find('td, th').append(' ');
  article.find('br').replaceWith('\n');
  const heading = article.find('header h1').first().text().trim();
  if (!heading) throw new Error('Missing documentation title at ' + route);

  const page = project + ' / ' + heading;
  const sections = [];
  let title = page;
  let link = route;
  let text = '';
  function flush() {
    if (text) sections.push({title, path: link, text});
    text = '';
  }
  for (const element of article.children().not('header')) {
    const node = $(element);
    const value = node.text().replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    if (!value) continue;
    if (node.is('h1,h2,h3,h4,h5,h6')) {
      flush();
      title = page + ' / ' + value;
      link = route + (element.attribs.id ? '#' + element.attribs.id : '');
      continue;
    }
    // Keep a code sample or table together when it fits. Split larger blocks at line boundaries.
    const blocks = value.length <= 1800 ? [value] : value.split('\n');
    for (const block of blocks) {
      if (text.length + 1 + block.length > 1200) flush();
      text += (text ? '\n' : '') + block;
    }
  }
  flush();
  return sections;
}

module.exports = function docsSearchPlugin() {
  return {
    name: 'docs-search',
    async postBuild({siteDir, siteConfig, outDir, routesBuildMetadata}) {
      const sections = [];
      for (const route of Object.keys(routesBuildMetadata).sort()) {
        const projectId = route.split('/')[1];
        if (!Object.hasOwn(projects, projectId) || routesBuildMetadata[route].noIndex) continue;
        const project = projects[projectId];
        const html = await readOutputHTMLFile(route, outDir, siteConfig.trailingSlash);
        sections.push(...sectionsFor(html, route, project));
      }
      for (const project of Object.keys(projects)) {
        if (!sections.some(section => section.path.startsWith('/' + project + '/'))) {
          throw new Error('Missing documentation for ' + project);
        }
      }
      const license = await readFile(path.join(siteDir, 'LICENSE'), 'utf8');
      await writeFile(path.join(outDir, 'docs-search.json'),
        JSON.stringify({version: 1, license, sections}, null, 2) + '\n');
    },
  };
};
