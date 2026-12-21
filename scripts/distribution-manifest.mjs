export const distributionManifest = {
  files: [
    { source: 'LICENSE', destination: 'LICENSE' },
    { source: 'docs/development/third-party-notices.md', destination: 'THIRD-PARTY-NOTICES.md' },
    { source: 'docs/authoring/README.md', destination: 'README.md' },
    { source: 'docs/authoring/distribution-index.html', destination: 'index.html' }
  ],
  directories: [
    { source: 'dist', destination: 'dist', exclude: ['newhop.js.map'] },
    { source: 'examples', destination: 'examples' },
    { source: 'docs/authoring', destination: 'docs', exclude: ['README.md', 'AGENTS.md', 'distribution-index.html'] }
  ]
};
