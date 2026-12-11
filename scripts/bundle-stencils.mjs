import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { gzipSync, inflateRawSync } from 'node:zlib';

function serializeStencil(node) {
  const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/"/g, '&quot;').replace(/\t/g, '&#9;').replace(/\n/g, '&#10;').replace(/\r/g, '&#13;');
  const attributes = node.attributes.map(({ name, value }) => ` ${name}="${escape(value)}"`).join('');
  if (!node.firstChild) return `<${node.nodeName}${attributes}/>`;
  let xml = `<${node.nodeName}${attributes}>`;
  for (let child = node.firstChild; child; child = child.nextSibling) xml += serializeStencil(child);
  return xml + `</${node.nodeName}>`;
}

async function readPackedStencils(webappDir, add, files) {
  let source;
  try {
    source = await readFile(join(webappDir, 'js', 'stencils.min.js'), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  const paths = [...source.matchAll(/^f\['([\w./-]+\.xml)'\] = '[A-Za-z0-9+/=]+';\r?$/gm)].map((match) => match[1]);
  if (paths.length === 0 || paths.length !== [...source.matchAll(/^f\[/gm)].length) {
    throw new Error('Unrecognized packed drawio stencil index');
  }

  // Run the upstream decoder only at build time, from the checksum-verified
  // WAR. It exposes lightweight stencil nodes, not a browser DOM. Re-encode
  // those nodes as XML so the preview only loads data and never runs the
  // upstream decoder or its network fallback.
  const stencilPath = 'stencils';
  const registry = { loadStencil: () => null };
  runInNewContext(source, {
    mxStencilRegistry: registry,
    STENCIL_PATH: stencilPath,
    atob,
    TextDecoder,
    pako: { inflateRaw: inflateRawSync },
  }, { filename: 'drawio-stencils.min.js', timeout: 5000 });
  for (const path of paths) {
    if (Object.hasOwn(files, path)) continue;
    const doc = registry.loadStencil(`${stencilPath}/${path}`);
    if (!doc?.documentElement) throw new Error(`Could not decode packed drawio stencil: ${path}`);
    add(path, serializeStencil(doc.documentElement));
  }
  return source;
}

/** Bundle the pinned webapp's stencil libraries, compressed independently so a
 * preview only inflates/parses the libraries it actually uses. */
export async function bundleStencils(webappDir, output) {
  const files = Object.create(null);
  const namespaces = Object.create(null);
  function add(path, xml) {
    files[path] = gzipSync(xml, { level: 9 }).toString('base64');
    // Index the declared namespace, not the filename; a file can declare
    // several sets.
    for (const match of xml.matchAll(/<shapes\b[^>]*\bname="([^"]+)"/g)) {
      (namespaces[match[1].toLowerCase()] ??= []).push(path);
    }
  }
  async function visit(dir, prefix = '') {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (error) {
      if (!prefix && error.code === 'ENOENT') return; // some WARs only include the packed bundle
      throw error;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    for (const entry of entries) {
      const relative = prefix + entry.name;
      if (entry.isDirectory()) {
        await visit(join(dir, entry.name), relative + '/');
      } else if (entry.name.endsWith('.xml')) {
        add(relative, await readFile(join(dir, entry.name), 'utf8'));
      }
    }
  }
  await visit(join(webappDir, 'stencils'));
  const packedSource = !namespaces['mxgraph.office.security']
    ? await readPackedStencils(webappDir, add, files) : undefined;
  if (!namespaces['mxgraph.office.security']) throw new Error('Missing pinned Office stencils');
  await writeFile(output, JSON.stringify({ files, namespaces }));
  return packedSource;
}
