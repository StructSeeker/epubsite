/**
 * A chapter is XHTML; an HTML parse is not an XML parse (spec §5.15).
 *
 * The book that produced this test is *Handbook of Financial Risk Management*,
 * whose every formula is `<mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML">`
 * and whose display equations are `mtable`s whose rows begin with an empty
 * `<mml:mtd />`. Both facts are invisible to an HTML parse, in two different
 * ways, and both had to be measured in a real browser to be believed:
 *
 *   - **Prefixes are not a thing.** Only an unprefixed `<math>` start tag puts
 *     the parser into MathML mode, so `<mml:math>` became an unknown HTML
 *     element, `display: inline`, and 280 formulas collapsed into lines of glued
 *     characters.
 *   - **The self-closing flag only counts inside foreign content.** `<mml:mtd />`
 *     opened a cell that never closed, so the next cell became its child: each
 *     equation row ended up with *one* cell instead of two, and the derivation
 *     stacked vertically.
 *
 * The first was repaired by renaming elements on the HTML-parsed tree; the
 * second cannot be, because the nesting is already wrong. So the shell now parses
 * the response as XHTML before htmx sees it — normalising the prefixes away and
 * letting the HTML parser rebuild the foreign subtrees from unambiguous markup —
 * and this file measures both properties, plus the fallback for a chapter that is
 * not well-formed XML.
 *
 * Every detector is a value only a correct parse can produce: `mfrac` computes to
 * `display: block math` (an unknown element is `inline`), an SVG `rect` paints
 * its `fill` (an unknown element ignores it), and a row of `mtable` holds two
 * cells, the first of them empty.
 */
import { expect, test, type Page } from '@playwright/test'
import { mkdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { build } from '../../src/build/build'
import { startServer, type RunningServer } from '../../src/serve/server'
import { sampleEpub, sampleOpf } from '../fixtures/zip-writer'
import { writeEpub } from '../fixtures/tmp'

const MATHML = 'http://www.w3.org/1998/Math/MathML'
const SVG = 'http://www.w3.org/2000/svg'

/** The deployed shape: the declaration travels with the element that uses it. */
const DECLARED_HERE = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Formulas</title></head>
<body>
  <h1>Formulas</h1>
  <p id="inline">An inline <mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML" display="inline"><mml:mi>x</mml:mi><mml:mo>+</mml:mo><mml:mn>1</mml:mn></mml:math> formula.</p>
  <mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML" display="block"><mml:mfrac><mml:mn>1</mml:mn><mml:mn>2</mml:mn></mml:mfrac></mml:math>
  <mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML" display="block" id="aligned"><mml:mtable columnalign="right left"><mml:mtr><mml:mtd/><mml:mtd><mml:mi>a</mml:mi></mml:mtd></mml:mtr><mml:mtr><mml:mtd/><mml:mtd><mml:mi>b</mml:mi></mml:mtd></mml:mtr></mml:mtable></mml:math>
  <p id="drawing"><svg:svg xmlns:svg="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><svg:rect width="40" height="40" fill="rgb(4, 5, 6)"/></svg:svg></p>
</body>
</html>`

/**
 * The other shape: `xmlns:mml` is on `<html>`, which a fragment swap would not
 * keep.
 *
 * Nothing is written on the `mml:math` elements, so the namespace has to come
 * from the document's own declaration — which is what the XHTML parse reads, and
 * what a repair looking at the swapped fragment alone could not. Four formulas,
 * so a pass that fixed only the first would show up; the fourth declares an
 * unusual prefix (`mm`) on the element that names it.
 */
const DECLARED_ABOVE = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:mml="http://www.w3.org/1998/Math/MathML">
<head><title>Prefixless</title></head>
<body>
  <h1>Prefixless</h1>
  <p><mml:math><mml:mn>1</mml:mn></mml:math>
     <mml:math><mml:mn>2</mml:mn></mml:math>
     <mml:math display="block"><mml:msup><mml:mi>e</mml:mi><mml:mn>2</mml:mn></mml:msup></mml:math>
     <mm:math xmlns:mm="http://www.w3.org/1998/Math/MathML"><mm:mn>3</mm:mn></mm:math></p>
</body>
</html>`

/**
 * A chapter that is not well-formed XML — an unescaped `&`, which HTML allows
 * and XML does not — while still being a book that uses prefixes.
 *
 * The normalisation refuses it and htmx swaps the response as it arrived. The
 * assertion is only that the reader still gets the chapter: a parse that cannot
 * be trusted must degrade to the previous behaviour, not to an empty pane.
 */
const MALFORMED = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Malformed</title></head>
<body>
  <h1>Malformed</h1>
  <p id="awkward">Salt &amp; pepper is fine, but a raw & is not XML.</p>
  <p><mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML"><mml:mn>1</mml:mn></mml:math></p>
</body>
</html>`

/**
 * The no-prefix shape: self-closed *container* elements.
 *
 * XML's `<code/>` is an empty element, but an HTML parse reads it as an unclosed
 * `<code>` start tag, so every following sibling becomes its child. Two in a row
 * is the shape *Backend Developer in 30 Days* ships, and it swallowed a third of
 * the chapter into nested `<code>` — monospace prose, not an obvious parse bug.
 * There is no prefix anywhere here, so the prefix scan alone never ran the parse.
 */
const SELF_CLOSED = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Self-closing</title></head>
<body>
  <h1>Self-closing</h1>
  <p class="code1"><code/></p>
  <p class="code1"><code/></p>
  <p id="after">ordinary prose</p>
</body>
</html>`

/**
 * Extends the shared fixture's package document and navigation with a fourth
 * chapter, rather than widening the shared fixture for every suite: only this
 * file needs a chapter whose markup has no prefix at all.
 */
function withFourthChapter(): { opf: string; nav: string } {
  const opf = sampleOpf()
    .replace(
      '<item id="deep" href="text/deep/ch03.xhtml" media-type="application/xhtml+xml"/>',
      '<item id="deep" href="text/deep/ch03.xhtml" media-type="application/xhtml+xml"/>\n    <item id="sc" href="text/ch04.xhtml" media-type="application/xhtml+xml"/>',
    )
    .replace('<itemref idref="deep"/>', '<itemref idref="deep"/>\n    <itemref idref="sc"/>')

  const nav = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>Contents</title></head>
<body>
  <nav epub:type="toc">
    <ol>
      <li><a href="text/ch01.xhtml">Chapter 1</a></li>
      <li><a href="text/ch02.xhtml">Chapter 2</a></li>
      <li><a href="text/deep/ch03.xhtml">Chapter 3</a></li>
      <li><a href="text/ch04.xhtml">Chapter 4</a></li>
    </ol>
  </nav>
</body>
</html>`

  return { opf, nav }
}

function namespacedBook(): Buffer {
  const { opf, nav } = withFourthChapter()
  return sampleEpub({
    'OEBPS/content.opf': opf,
    'OEBPS/nav.xhtml': nav,
    'OEBPS/text/ch01.xhtml': DECLARED_HERE,
    'OEBPS/text/ch02.xhtml': DECLARED_ABOVE,
    'OEBPS/text/deep/ch03.xhtml': MALFORMED,
    'OEBPS/text/ch04.xhtml': SELF_CLOSED,
  })
}

const WORKER = process.env['TEST_PARALLEL_INDEX'] ?? '0'
const workDir = resolve(process.cwd(), '.tmp', 'e2e', `${process.ppid}`, `ns-w${WORKER}`)
const siteDir = join(workDir, 'site')

/**
 * One worker for this file, because the builds are the cost and the tests are not.
 *
 * Under `fullyParallel` every `beforeAll` runs once per worker, so five workers
 * would build the same fixture five times and serve it five times while five
 * other suites are doing the same — and the extra contention is not free for the
 * suites that measure layout and computed styles right after a swap.
 */
test.describe.configure({ mode: 'serial' })

let server: RunningServer
let baseURL: string

test.beforeAll(async () => {
  await rm(workDir, { recursive: true, force: true })
  await mkdir(siteDir, { recursive: true })
  const epubPath = await writeEpub(workDir, namespacedBook(), 'namespaces.epub')
  await build(epubPath, { out: siteDir })
  server = await startServer({ root: siteDir })
  baseURL = server.url
})

test.afterAll(async () => {
  await server?.close()
})

/** Loads the reader, without opening a chapter. */
async function startReader(page: Page): Promise<void> {
  await page.goto(`${baseURL}/epubsite.html`)
  await page.waitForFunction(() => document.documentElement.dataset['epubsite'] === 'ready')
}

/**
 * Opens a chapter through the sidebar of the reader already on screen.
 *
 * `.click()` on the link rather than `goto`, because the defect only exists on
 * the swapped path: `goto` would load the chapter as a document, and the XML
 * parser resolves everything there.
 */
async function clickChapter(page: Page, key: string): Promise<void> {
  await page.evaluate((entryKey) => {
    document
      .querySelector<HTMLAnchorElement>(`#epubsite-toc a[data-key="${entryKey}"]`)
      ?.click()
  }, key)
  await page.waitForFunction(
    (entryKey) =>
      document.querySelector('#epubsite-toc a[aria-current="page"]')?.getAttribute('data-key') ===
      entryKey,
    key,
  )
}

async function openChapter(page: Page, key: string): Promise<void> {
  await startReader(page)
  await clickChapter(page, key)
}

/** Every element under the content pane whose name still carries a prefix. */
function prefixedNames(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('#epubsite-content *')]
      .map((element) => element.localName)
      .filter((name) => name.includes(':')),
  )
}

test('a prefixed formula arrives as MathML, not as unknown markup', async ({ page }) => {
  await openChapter(page, 'OEBPS/text/ch01.xhtml')

  expect(await prefixedNames(page)).toEqual([])

  const math = await page.evaluate((namespace) => {
    const elements = [...document.querySelectorAll('#epubsite-content math')]
    const display = elements.find((element) => element.getAttribute('display') === 'block')
    const fraction = display?.querySelector('mfrac')
    return {
      count: elements.length,
      allInNamespace: elements.every((element) => element.namespaceURI === namespace),
      // Values only the MathML UA stylesheet produces: unknown elements are
      // `inline`, and `block math` is the box the browser gives a display
      // formula. The inline formula computes to plain `math`.
      fractionDisplay:
        fraction === null || fraction === undefined ? null : getComputedStyle(fraction).display,
      displayDisplay: display === undefined ? null : getComputedStyle(display).display,
      inlineDisplay: elements.length > 0 ? getComputedStyle(elements[0] as Element).display : null,
    }
  }, MATHML)

  expect(math.count).toBe(3)
  expect(math.allInNamespace).toBe(true)
  expect(math.fractionDisplay).toBe('block math')
  expect(math.displayDisplay).toBe('block math')
  expect(math.inlineDisplay).toBe('math')
})

test('an empty self-closing cell stays empty, instead of swallowing the next one', async ({
  page,
}) => {
  // The half of the defect that renaming cannot fix. In the HTML parse of the raw
  // response, `<mml:mtd/>` opens a cell that is never closed, so the second cell
  // of every row became a child of the first — one cell per row, nested. Two
  // cells with the first empty is the shape the book wrote.
  await openChapter(page, 'OEBPS/text/ch01.xhtml')

  const rows = await page.evaluate(() => {
    const table = document.querySelector('#epubsite-content mtable')
    if (table === null) return null
    return [...table.children]
      .filter((child) => child.localName === 'mtr')
      .map((row) => {
        const cells = [...row.children].filter((child) => child.localName === 'mtd')
        return {
          cells: cells.length,
          texts: cells.map((cell) => cell.textContent.trim()),
          displays: cells.map((cell) => getComputedStyle(cell).display),
        }
      })
  })

  expect(rows).not.toBeNull()
  expect(rows).toHaveLength(2)
  for (const row of rows ?? []) {
    expect(row.cells).toBe(2)
    // A cell nested inside a cell computes to `block`, not `table-cell`.
    expect(row.displays).toEqual(['table-cell', 'table-cell'])
  }
  expect(rows?.[0]?.texts).toEqual(['', 'a'])
  expect(rows?.[1]?.texts).toEqual(['', 'b'])
})

test('a prefixed SVG is an SVG, so its fill paints', async ({ page }) => {
  await openChapter(page, 'OEBPS/text/ch01.xhtml')

  const drawing = await page.evaluate(() => {
    const svg = document.querySelector('#epubsite-content svg')
    const rect = svg?.querySelector('rect')
    return {
      svgNamespace: svg?.namespaceURI ?? null,
      rectNamespace: rect?.namespaceURI ?? null,
      // `fill` is a presentation attribute: an element in the wrong namespace
      // ignores it, and the box stays transparent.
      fill: rect === null || rect === undefined ? null : getComputedStyle(rect).fill,
      rectWidth: rect === null || rect === undefined ? null : rect.getBoundingClientRect().width,
    }
  })

  expect(drawing.svgNamespace).toBe(SVG)
  expect(drawing.rectNamespace).toBe(SVG)
  expect(drawing.fill).toBe('rgb(4, 5, 6)')
  expect(drawing.rectWidth).toBe(40)
})

test('the prefix resolves from a declaration the fragment would not carry', async ({ page }) => {
  // `xmlns:mml` on `<html>` is not part of the swapped fragment, so the namespace
  // has to come from the document's own declaration — which is what the XHTML
  // parse reads. The fourth formula declares an unusual `mm` on itself.
  await openChapter(page, 'OEBPS/text/ch02.xhtml')

  expect(await prefixedNames(page)).toEqual([])

  const count = await page.evaluate(
    (namespace) =>
      [...document.querySelectorAll('#epubsite-content math')].filter(
        (element) => element.namespaceURI === namespace,
      ).length,
    MATHML,
  )
  expect(count).toBe(4)
})

test('going back re-creates the chapter from the snapshot intact', async ({ page }) => {
  // htmx stores a swap's innerHTML and restores it as markup. The serialiser
  // writes namespaced elements by local name, so the snapshot re-parses into
  // MathML by itself — measured rather than assumed, because a restore is the one
  // path no response normalisation can reach.
  await startReader(page)
  await clickChapter(page, 'OEBPS/text/ch01.xhtml')
  await clickChapter(page, 'OEBPS/text/ch02.xhtml')

  await page.evaluate(() => history.back())
  await page.waitForFunction(
    () =>
      document.querySelector('#epubsite-toc a[aria-current="page"]')?.getAttribute('data-key') ===
      'OEBPS/text/ch01.xhtml',
  )

  const restored = await page.evaluate((namespace) => {
    const elements = [...document.querySelectorAll('#epubsite-content math')]
    const display = elements.find((element) => element.getAttribute('display') === 'block')
    const fraction = display?.querySelector('mfrac')
    const table = document.querySelector('#epubsite-content mtable')
    const firstRow =
      table === null ? null : [...table.children].find((child) => child.localName === 'mtr')
    return {
      prefixed: [...document.querySelectorAll('#epubsite-content *')].filter((element) =>
        element.localName.includes(':'),
      ).length,
      inNamespace: elements.every((element) => element.namespaceURI === namespace),
      fractionDisplay:
        fraction === null || fraction === undefined ? null : getComputedStyle(fraction).display,
      cells:
        firstRow === null || firstRow === undefined
          ? null
          : [...firstRow.children].filter((child) => child.localName === 'mtd').length,
    }
  }, MATHML)

  expect(restored.prefixed).toBe(0)
  expect(restored.inNamespace).toBe(true)
  expect(restored.fractionDisplay).toBe('block math')
  expect(restored.cells).toBe(2)
})

test('a self-closed container stays empty instead of swallowing the chapter', async ({ page }) => {
  // `<code/>` is an empty element to the XML parser. To the HTML parser it is an
  // `<code>` start tag with no end, so `#after` would arrive nested inside two
  // `<code>` elements — monospace, and structurally wrong. No prefix appears in
  // this chapter, so only the self-closing scan can send it to the XML parse.
  await openChapter(page, 'OEBPS/text/ch04.xhtml')

  const shape = await page.evaluate(() => {
    const after = document.querySelector<HTMLElement>('#epubsite-content #after')
    const codeParagraphs = [
      ...document.querySelectorAll('#epubsite-content p.code1'),
    ].map((paragraph) => paragraph.querySelectorAll('code').length)
    return {
      leakedIntoCode: after === null ? null : after.closest('code') !== null,
      boxesPerParagraph: codeParagraphs,
      afterFont: after === null ? null : getComputedStyle(after).fontFamily,
    }
  })

  expect(shape.leakedIntoCode).toBe(false)
  // One empty `<code>` per paragraph: not nested, and not carrying the prose.
  expect(shape.boxesPerParagraph).toEqual([1, 1])
  expect(shape.afterFont).not.toContain('monospace')
})

test('a chapter that is not well-formed XML still opens', async ({ page }) => {
  // The normalisation refuses the parse and htmx swaps the response as it
  // arrived. The formula in it stays broken — that is the honest cost of not
  // inventing structure — but the reader gets the chapter, which is the
  // difference between a limitation and a bug.
  await openChapter(page, 'OEBPS/text/deep/ch03.xhtml')

  await expect(page.locator('#epubsite-content h1')).toHaveText('Malformed')
  await expect(page.locator('#epubsite-content #awkward')).toContainText('Salt &')
})

test('the bare chapter is the control, and is unchanged', async ({ page }) => {
  // Served as `application/xhtml+xml`, this file always worked — the XML parser
  // resolves the prefix and honours the self-closing cells. The assertion is here
  // so that a fixture mistake cannot masquerade as a shell defect.
  await page.goto(`${baseURL}/OEBPS/text/ch01.xhtml`)

  const shape = await page.evaluate((namespace) => {
    const math = [...document.querySelectorAll('math')].filter(
      (element) => element.namespaceURI === namespace,
    )
    const table = document.querySelector('mtable')
    const firstRow =
      table === null ? null : [...table.children].find((child) => child.localName === 'mtr')
    return {
      count: math.length,
      cells:
        firstRow === null || firstRow === undefined
          ? null
          : [...firstRow.children].filter((child) => child.localName === 'mtd').length,
    }
  }, MATHML)

  expect(shape.count).toBe(3)
  expect(shape.cells).toBe(2)
})
