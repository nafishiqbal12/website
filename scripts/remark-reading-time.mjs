const WORDS_PER_MINUTE = 200;

export function readingMinutes(text) {
  const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

function collectText(node) {
  if (node.type === 'yaml') return '';
  if (typeof node.value === 'string') return node.value;
  return (node.children ?? []).map(collectText).join(' ');
}

/** Adds the real reading time to the front matter. Run it after remark-frontmatter. */
export function remarkReadingTime() {
  return (tree) => {
    const frontmatter = tree.children.find((node) => node.type === 'yaml');
    if (frontmatter) frontmatter.value += `\nreadingMinutes: ${readingMinutes(collectText(tree))}`;
  };
}
