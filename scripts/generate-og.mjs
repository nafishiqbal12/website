// Creates the images that show when someone shares a link. Run "npm run og" after you add an article, then commit the images.
// The text uses Archivo. Install the font first (https://fonts.google.com/specimen/Archivo), or Arial is used.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';
import { renderSvg } from '../src/assets/og/template.js';
import { toSlug } from '../src/assets/og/routes.js';

const root = process.cwd();
const output = path.join(root, 'public', 'og');

const PAGES = {
  'static/home': ['Know who can take over your smart contract', 'A free contract scanner for Base, and a small engineering team that helps you fix what it finds.'],
  'static/default': ['Safer releases for Web3 projects', 'Release pipelines, automation with limits, and a free contract scanner for Base.'],
  'static/scan': ['See who controls any contract on Base', 'Paste an address. See the owner and whether the code can change. Free, no wallet connection.'],
  'static/blog-index': ['Practical guides for Web3 teams', 'Safe releases, contract ownership, front-end security, automation and community support.'],
  'static/case-studies': ['Case studies', 'We publish one only when a client agrees and the numbers can be checked.'],
  'services/build': ['Web3 releases that anyone on your team can run', 'We set up your cloud, access and release pipeline.'],
  'services/automate': ['Web3 workflow automation that leaves the decisions to you', 'We automate one repeated task, with written limits.'],
  'services/operate': ['Web3 release management with a plan, a record and an owner', 'We coordinate releases and incidents with your team.'],
  'services/grow': ['Web3 content that says only what your product can prove', 'We connect your content and community to the real product.'],
};

function frontMatter(folder) {
  const directory = path.join(root, 'src', 'content', folder);
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory).filter((file) => file.endsWith('.mdx')).map((file) => {
    const { data } = matter(fs.readFileSync(path.join(directory, file), 'utf8'));
    return { slug: toSlug(data.slug || path.parse(file).name), title: String(data.title), description: String(data.description ?? ''), tags: data.tags ?? [] };
  });
}

const images = Object.entries(PAGES);
const posts = frontMatter('blog');
for (const post of posts) images.push([`blog/${post.slug}`, [post.title, post.description]]);
for (const tag of new Set(posts.flatMap((post) => post.tags))) images.push([`tags/${toSlug(tag)}`, [`Guides about ${tag}`, 'Short, practical articles for Web3 teams.']]);
for (const study of frontMatter('case-studies')) images.push([`case-studies/${study.slug}`, [study.title, study.description]]);

fs.rmSync(output, { recursive: true, force: true });
for (const [name, [title, subtitle]] of images) {
  const file = path.join(output, `${name}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp(Buffer.from(renderSvg({ title, subtitle }))).png({ compressionLevel: 9, palette: true }).toFile(file);
}
console.log(`Created ${images.length} share images.`);
