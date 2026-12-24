import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Info, Search } from 'lucide-react';
import { PageShell } from '../../components/shells';
import { Badge, Button, Container } from '../../components/ui';
import { cn } from '../../lib/cn';
import { DOC_GROUPS, DOC_PAGES, DOCS_HOME, PILLARS, resolveDoc, searchDocs, SERVICES_HOME, type DocBlock, type DocPage } from './content';

type Navigate = (target: string) => void;

export default function DocsPage({ path, onNavigate }: { path: string; onNavigate: Navigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const doc = resolveDoc(path);
  const results = useMemo(() => searchDocs(query), [query]);
  const searching = query.trim().length > 0;

  const go: Navigate = (target) => {
    setMenuOpen(false);
    setQuery('');
    onNavigate(target);
  };

  return (
    <PageShell>
      <Container>
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
          <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            <label className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 focus-within:ring-2 focus-within:ring-cyan-300">
              <Search size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
              <span className="sr-only">Search the docs</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the docs"
                className="w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-400"
              />
            </label>
            <Button variant="secondary" size="sm" full className="mt-3 lg:hidden" aria-expanded={menuOpen} aria-controls="docs-menu" onClick={() => setMenuOpen((open) => !open)}>
              All pages <ChevronDown size={16} aria-hidden="true" className={cn('transition-transform', menuOpen && 'rotate-180')} />
            </Button>
            <nav id="docs-menu" aria-label="Documentation" className={cn('mt-5 lg:block', menuOpen ? 'block' : 'hidden')}>
              <MenuLink path={DOCS_HOME.path} current={doc.path} onNavigate={go}>Overview</MenuLink>
              {DOC_GROUPS.map((group) => (
                <div key={group} className="mt-5">
                  <p className="px-3 text-sm font-semibold text-slate-100">{group}</p>
                  <div className="mt-1">
                    {group === 'Services' ? <MenuLink path={SERVICES_HOME.path} current={doc.path} onNavigate={go}>All services</MenuLink> : null}
                    {DOC_PAGES.filter((page) => page.group === group).map((page) => (
                      <MenuLink key={page.path} path={page.path} current={doc.path} onNavigate={go}>{page.navTitle ?? page.title}</MenuLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          <article className="min-w-0 max-w-3xl">
            {searching ? (
              <SearchResults query={query} results={results} onNavigate={go} />
            ) : (
              <>
                {doc.kind === 'page' && doc.page.pillar ? <Badge tone="info" className="mb-4">{doc.page.pillar}</Badge> : null}
                <h1 className="text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">{doc.title}</h1>
                <p className="mt-4 text-lg leading-8 text-slate-300">{doc.summary}</p>
                {doc.kind === 'home' ? <DocsHome onNavigate={go} /> : null}
                {doc.kind === 'services' ? <ServiceList pillar={doc.pillar} onNavigate={go} /> : null}
                {doc.kind === 'page' ? <PageBody page={doc.page} onNavigate={go} /> : null}
                {doc.kind === 'missing' ? <Button className="mt-8" onClick={() => go(DOCS_HOME.path)}>Go to the docs overview</Button> : null}
              </>
            )}
          </article>
        </div>
      </Container>
    </PageShell>
  );
}

/** A real link, so people can open a page in a new tab or copy its address. */
function DocLink({ path, onNavigate, className, current, children }: { path: string; onNavigate: Navigate; className?: string; current?: boolean; children: ReactNode }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(path);
  };
  return <a href={path} onClick={follow} aria-current={current ? 'page' : undefined} className={cn('bw-focus rounded-lg', className)}>{children}</a>;
}

function MenuLink({ path, current, onNavigate, children }: { path: string; current: string; onNavigate: Navigate; children: ReactNode }) {
  const active = path === current;
  return (
    <DocLink path={path} current={active} onNavigate={onNavigate} className={cn('block px-3 py-1.5 text-sm leading-6', active ? 'bg-cyan-400/10 font-medium text-cyan-200' : 'text-slate-400 hover:text-slate-100')}>
      {children}
    </DocLink>
  );
}

function PageRow({ page, onNavigate }: { page: Pick<DocPage, 'path' | 'title' | 'summary'>; onNavigate: Navigate }) {
  return (
    <li>
      <DocLink path={page.path} onNavigate={onNavigate} className="group block py-4">
        <span className="font-medium text-cyan-300 group-hover:text-cyan-200">{page.title}</span>
        <span className="mt-1 block leading-7 text-slate-300">{page.summary}</span>
      </DocLink>
    </li>
  );
}

function PageList({ pages, onNavigate }: { pages: Pick<DocPage, 'path' | 'title' | 'summary'>[]; onNavigate: Navigate }) {
  return <ul className="mt-2 divide-y divide-slate-800 border-y border-slate-800">{pages.map((page) => <PageRow key={page.path} page={page} onNavigate={onNavigate} />)}</ul>;
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-xl font-semibold text-slate-50">{children}</h2>;
}

function SearchResults({ query, results, onNavigate }: { query: string; results: DocPage[]; onNavigate: Navigate }) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-slate-50">Search results</h1>
      <p className="mt-4 text-slate-300 [overflow-wrap:anywhere]" role="status">
        {results.length === 0 ? `No page matches “${query.trim()}”. Try a shorter word.` : `${results.length} ${results.length === 1 ? 'page matches' : 'pages match'} “${query.trim()}”.`}
      </p>
      {results.length > 0 ? <div className="mt-6"><PageList pages={results} onNavigate={onNavigate} /></div> : null}
    </>
  );
}

function DocsHome({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button onClick={() => onNavigate('/docs/getting-started')}>Get started</Button>
        <Button variant="outline" onClick={() => onNavigate('/docs/scanner')}>Scan a contract</Button>
      </div>
      {DOC_GROUPS.map((group) => (
        <section key={group} className="mt-12">
          <Heading>{group}</Heading>
          <PageList pages={group === 'Services' ? PILLARS.map((pillar) => ({ path: pillar.path, title: pillar.code, summary: pillar.summary })) : DOC_PAGES.filter((page) => page.group === group)} onNavigate={onNavigate} />
        </section>
      ))}
    </>
  );
}

function ServiceList({ pillar, onNavigate }: { pillar?: DocPage['pillar']; onNavigate: Navigate }) {
  return (
    <>
      {PILLARS.filter((item) => !pillar || item.code === pillar).map((item) => (
        <section key={item.code} className="mt-10">
          {pillar ? null : <Heading>{item.code}</Heading>}
          <PageList pages={DOC_PAGES.filter((page) => page.pillar === item.code)} onNavigate={onNavigate} />
        </section>
      ))}
      <p className="mt-8 leading-7 text-slate-300">We price each project in a proposal. A request does not commit you to anything.</p>
      <Button className="mt-5" onClick={() => onNavigate('/contact')}>Discuss your project</Button>
    </>
  );
}

function PageBody({ page, onNavigate }: { page: DocPage; onNavigate: Navigate }) {
  const index = DOC_PAGES.indexOf(page);
  const previous = DOC_PAGES[index - 1];
  const next = DOC_PAGES[index + 1];
  return (
    <>
      <div className="mt-10 space-y-10">{page.blocks.map((block, blockIndex) => <Block key={blockIndex} block={block} onNavigate={onNavigate} />)}</div>
      <nav aria-label="Previous and next page" className="mt-14 grid gap-4 border-t border-slate-800 pt-6 sm:grid-cols-2">
        {previous ? <DocLink path={previous.path} onNavigate={onNavigate} className="flex items-center gap-2 py-2 text-cyan-300 hover:text-cyan-200"><ArrowLeft size={16} className="shrink-0" aria-hidden="true" />{previous.title}</DocLink> : <span className="hidden sm:block" />}
        {next ? <DocLink path={next.path} onNavigate={onNavigate} className="flex items-center gap-2 py-2 text-cyan-300 hover:text-cyan-200 sm:justify-end sm:text-right">{next.title}<ArrowRight size={16} className="shrink-0" aria-hidden="true" /></DocLink> : null}
      </nav>
    </>
  );
}

function Block({ block, onNavigate }: { block: DocBlock; onNavigate: Navigate }) {
  switch (block.type) {
    case 'text':
      return <section>{block.heading ? <Heading>{block.heading}</Heading> : null}<p className="mt-3 leading-8 text-slate-300">{block.text}</p></section>;
    case 'list':
      return <section><Heading>{block.heading}</Heading><ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-300 marker:text-cyan-300">{block.items.map((item) => <li key={item} className="pl-1">{item}</li>)}</ul></section>;
    case 'steps':
      return (
        <section>
          <Heading>{block.heading}</Heading>
          <ol className="mt-5 space-y-5">
            {block.items.map((item, index) => (
              <li key={item.title} className="flex gap-4">
                <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cyan-400/10 text-sm font-semibold text-cyan-200">{index + 1}</span>
                <div className="min-w-0"><p className="font-medium leading-7 text-slate-100">{item.title}</p><p className="mt-0.5 leading-7 text-slate-300">{item.text}</p></div>
              </li>
            ))}
          </ol>
        </section>
      );
    case 'table':
      return (
        <section>
          <Heading>{block.heading}</Heading>
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={block.heading}>
            <table className={cn('w-full text-left leading-7', block.columns.length > 2 && 'min-w-[34rem]')}>
              <thead><tr className="border-b border-slate-700">{block.columns.map((column) => <th key={column} scope="col" className="py-2 pr-5 font-medium text-slate-400">{column}</th>)}</tr></thead>
              <tbody>
                {block.rows.map(([first, ...rest]) => (
                  <tr key={first} className="border-b border-slate-800 align-top">
                    <th scope="row" className="w-1/3 py-3 pr-5 font-medium text-slate-100">{first}</th>
                    {rest.map((cell) => <td key={cell} className="py-3 pr-5 text-slate-300">{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    case 'note':
      return <aside className="flex gap-3 rounded-xl bg-cyan-400/[0.07] p-5"><Info size={19} aria-hidden="true" className="mt-1 shrink-0 text-cyan-300" /><div><p className="font-medium leading-7 text-slate-50">{block.title}</p><p className="mt-1 leading-7 text-slate-300">{block.text}</p></div></aside>;
    case 'questions':
      return <div className="divide-y divide-slate-800 border-y border-slate-800">{block.items.map((item) => <section key={item.question} className="py-5"><h2 className="text-lg font-medium text-slate-50">{item.question}</h2><p className="mt-2 leading-7 text-slate-300">{item.answer}</p></section>)}</div>;
    case 'links':
      return <section><Heading>{block.heading}</Heading><PageList pages={block.paths.map((path) => resolveDoc(path))} onNavigate={onNavigate} /></section>;
    case 'action':
      return <Button onClick={() => onNavigate(block.target)}>{block.label}</Button>;
  }
}
