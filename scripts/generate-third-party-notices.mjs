import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const noticesPath = join(rootDir, 'docs', 'development', 'third-party-notices.md');

const LICENSE_FILE = /^(licen[cs]e|copying)(\.(md|txt))?$/i;
const NOTICE_FILE = /^notice(\.(md|txt))?$/i;

// Type-only packages are not part of the built library.
// Nexus is developed by the same laboratory as newHOP; only its compiled package and
// the corto worker are shipped, not its own dependency tree.
function isExcluded(key) {
  return key.includes('node_modules/@types/')
    || key.endsWith('/undici-types')
    || key.startsWith('node_modules/nexus3d/node_modules/');
}

const ISC_TEXT = `Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.`;

// Packages that ship no license file get their text from here.
const LICENSE_OVERRIDES = {
  nexus3d: `Copyright (c) Visual Computing Laboratory, ISTI-CNR\n\n${ISC_TEXT}`
};

function normalize(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
}

function packageName(key) {
  return key.slice(key.lastIndexOf('node_modules/') + 'node_modules/'.length);
}

function sourceUrl(name, metadata) {
  const repository = typeof metadata.repository === 'string' ? metadata.repository : metadata.repository?.url;
  if (repository) {
    const shorthand = /^[\w.-]+\/[\w.-]+$/.test(repository) ? `https://github.com/${repository}` : repository;
    return shorthand
      .replace(/^git\+/, '')
      .replace(/^github:/, 'https://github.com/')
      .replace(/^git:\/\//, 'https://')
      .replace(/\.git$/, '');
  }
  return metadata.homepage ?? `https://www.npmjs.com/package/${name}`;
}

function readFirstMatching(directory, pattern) {
  const names = readdirSyncSafe(directory).filter((entry) => pattern.test(entry)).sort();
  return names.length ? normalize(readFileSync(join(directory, names[0]), 'utf8')) : undefined;
}

function readdirSyncSafe(directory) {
  return existsSync(directory) ? readdirSync(directory) : [];
}

function collectPackages() {
  const lock = JSON.parse(readFileSync(join(rootDir, 'package-lock.json'), 'utf8'));
  const packages = [];
  for (const [key, entry] of Object.entries(lock.packages)) {
    if (!key || entry.dev || isExcluded(key)) continue;
    const directory = join(rootDir, key);
    if (!existsSync(join(directory, 'package.json'))) {
      throw new Error(`Cannot read third-party package ${key}; run "npm install" first.`);
    }
    const metadata = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    const name = packageName(key);
    packages.push({
      name,
      version: metadata.version,
      license: typeof metadata.license === 'string' ? metadata.license : entry.license ?? 'UNKNOWN',
      source: sourceUrl(name, metadata),
      licenseText: LICENSE_OVERRIDES[name] ?? readFirstMatching(directory, LICENSE_FILE),
      noticeText: readFirstMatching(directory, NOTICE_FILE)
    });
  }
  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

function fence(text) {
  return `\`\`\`\`text\n${text}\n\`\`\`\``;
}

export function buildThirdPartyNotices() {
  const packages = collectPackages();
  const unknown = packages.filter((entry) => entry.license === 'UNKNOWN');
  if (unknown.length) throw new Error(`Packages without a license field: ${unknown.map((entry) => entry.name).join(', ')}`);

  const groups = new Map();
  const withoutText = [];
  for (const entry of packages) {
    if (!entry.licenseText) {
      withoutText.push(entry);
      continue;
    }
    const group = groups.get(entry.licenseText) ?? [];
    group.push(entry);
    groups.set(entry.licenseText, group);
  }
  const apacheTextIncluded = [...groups.keys()].some((text) => /Apache License\s+Version 2\.0/.test(text));
  for (const entry of withoutText) {
    if (entry.license !== 'Apache-2.0' || !apacheTextIncluded) {
      throw new Error(`No license text available for ${entry.name} (${entry.license}).`);
    }
  }

  const lines = [
    '# Third-Party Notices',
    '',
    'newHOP is licensed under the MIT License (see `LICENSE`). The built library in `dist/` can include or load the third-party software listed below. Each component remains under its own license, reproduced in this file as those licenses require.',
    '',
    'This file is generated from `package-lock.json` and installed package metadata by `npm run notices` or the authoring distribution build. Do not edit it by hand. Type-declaration packages and development tools are not part of the built library and are not listed.',
    '',
    '## Components',
    '',
    '| Package | Version | License | Source |',
    '| --- | --- | --- | --- |',
    ...packages.map((entry) => `| ${entry.name} | ${entry.version} | ${entry.license} | ${entry.source} |`),
    '',
    '## Nexus',
    '',
    'The `nexus3d` package and the `corto.em.js` decoder worker that accompanies the built library are compiled Nexus components. Nexus is developed by the Visual Computing Laboratory, ISTI-CNR, which also develops newHOP. They are distributed under the ISC license reproduced below.',
    '',
    '## License texts',
    ''
  ];

  for (const [text, group] of groups) {
    lines.push(`### ${group.map((entry) => `${entry.name} ${entry.version}`).join(', ')}`, '', fence(text), '');
  }

  const notices = packages.filter((entry) => entry.noticeText);
  if (notices.length) {
    lines.push('## Notice files', '');
    for (const entry of notices) {
      lines.push(`### ${entry.name} ${entry.version}`, '', fence(entry.noticeText), '');
    }
  }

  if (withoutText.length) {
    lines.push(
      '## Packages without a license file',
      '',
      'These packages declare the Apache License 2.0 but do not include a license file in their distribution. The standard text of that license is reproduced above.',
      '',
      ...withoutText.map((entry) => `- ${entry.name} ${entry.version} (${entry.license}): ${entry.source}`),
      ''
    );
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(noticesPath, buildThirdPartyNotices());
  console.log(`Third-party notices written to ${noticesPath}`);
}
