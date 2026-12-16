export const LANGUAGE_PACKAGES = [
  { package: 'c', ids: ['c'] },
  { package: 'css', ids: ['css'] },
  { package: 'go', ids: ['go'] },
  { package: 'html', ids: ['html'] },
  { package: 'ini', ids: ['ini'] },
  { package: 'java', ids: ['java'] },
  { package: 'javascript', ids: ['javascript'] },
  { package: 'json', ids: ['json'] },
  { package: 'kotlin', ids: ['kotlin'] },
  { package: 'markdown', ids: ['markdown', 'markdown_inline'] },
  { package: 'php', ids: ['php', 'php_only'] },
  { package: 'python', ids: ['python'] },
  { package: 'rust', ids: ['rust'] },
  { package: 'sql', ids: ['sql'] },
  { package: 'swift', ids: ['swift'] },
  { package: 'tsx', ids: ['tsx'] },
  { package: 'typescript', ids: ['typescript'] },
  { package: 'xml', ids: ['xml', 'dtd'] },
  { package: 'yaml', ids: ['yaml'] },
];

const EXTENSION_LANGUAGE = {
  c: 'c', h: 'c', go: 'go', htm: 'html', html: 'html',
  ini: 'ini', java: 'java', js: 'javascript', mjs: 'javascript',
  json: 'json', jsonc: 'json', kt: 'kotlin', md: 'markdown', markdown: 'markdown',
  php: 'php', phtml: 'php', py: 'python', rs: 'rust', sql: 'sql',
  swift: 'swift', ts: 'typescript', tsx: 'tsx', jsx: 'tsx',
  xml: 'xml', dtd: 'dtd', yml: 'yaml', yaml: 'yaml', css: 'css',
};

export function languageForPath(path) {
  const name = String(path || '').toLowerCase();
  if (name.endsWith('.php_only') || name.endsWith('.phponly') || name.endsWith('.phps')) return 'php_only';
  if (name.endsWith('.md.inline') || name.endsWith('.markdown_inline') || name.endsWith('.mdinline')) return 'markdown_inline';
  const extension = name.split('.').pop();
  return EXTENSION_LANGUAGE[extension];
}
