/**
 * Re-reading a chapter the way it was written: as XHTML (spec §5.15).
 *
 * A book's chapter is an XML document. The shell hands it to htmx, which parses
 * the response as **HTML** — and an HTML parse is not an XML parse in two ways
 * that both break real books:
 *
 *   1. **There are no namespace prefixes.** The parser only enters the MathML
 *      foreign-content mode for an unprefixed `<math>` start tag, so a book that
 *      writes `<mml:math xmlns:mml="…">` — *Handbook of Financial Risk
 *      Management* writes it 14,583 times in one chapter — gets an unknown HTML
 *      element named `mml:math`, `display: inline`, and its formulas collapse
 *      into lines of glued characters.
 *   2. **The self-closing flag is ignored outside foreign content.** `<mml:mtd />`
 *      opens an element that is never closed, so the *next* cell becomes its
 *      child. In that same chapter every display equation is an `mtable` whose
 *      rows begin with an empty `<mml:mtd />`; parsed as HTML, each row ended up
 *      with one cell instead of two and the derivation stacked vertically.
 *   3. **The same flag is ignored for *any* unprefixed container element.** A
 *      book that writes `<code/>` — XML's empty element — hands the HTML parser
 *      a `<code>` start tag that is never closed, and every following sibling
 *      becomes its child. *Backend Developer in 30 Days* writes it twice in a row
 *      mid-chapter, and 35,000 characters of prose ended up inside two nested
 *      `<code>` elements, i.e. rendered entirely in monospace.
 *
 * Repairing names on the HTML-parsed tree (an earlier attempt) fixes the first
 * and cannot fix the second: the nesting is already wrong, and no amount of
 * renaming recovers which child was a sibling. So the tree has to be built by an
 * XML parse in the first place, and htmx has to be handed a *string* that its
 * own HTML parse will get right.
 *
 * That string is what this module produces: parse the response as XHTML, import
 * its body into an HTML document, rename each prefixed element to its local name
 * in the namespace the document itself declared, and serialise. The result is
 * markup whose foreign subtrees are spelled `<math>`/`<svg>` — which the HTML
 * parser *does* recognise — with every empty element given an explicit end tag.
 *
 * Three deliberate refusals:
 *
 *   - **No guessing.** The namespace comes from the XML parse, i.e. from the
 *     book's own `xmlns:*` declarations, including ones on `<html>`. A prefix
 *     whose namespace the document does not define is not a namespace this
 *     project can invent.
 *   - **No partial normalisation.** If the XML parse fails the response is
 *     swapped as it arrives, exactly as before. Half-normalised markup would be
 *     a third behaviour to reason about, and the books that do not parse are
 *     not well-formed XML in the first place — most are old HTML-in-EPUB, where
 *     nothing was ever namespaced.
 *   - **No work for books that need none.** The scan below runs on every
 *     response; the parse does not. A book with no prefixed markup and no
 *     self-closed container pays two regular expressions over its own text.
 */

/**
 * A start or end tag whose name carries a namespace prefix.
 *
 * Anchored on the `<`, so `xmlns:mml="…"` — an attribute, and the thing a book
 * *does* keep when it has no prefixed elements — does not match. `[\w.-]` is the
 * name syntax both XML and HTML accept; the colon is what makes it a prefix.
 */
const PREFIXED_ELEMENT = /<\/?[A-Za-z][\w.-]*:[A-Za-z]/

/**
 * HTML's void elements: the ones the parser never gives children, so their
 * self-closing spelling (`<br/>`, `<img/>`) means the same thing to both parsers.
 *
 * Every other name is a container, and for a container the flag is the whole
 * difference: `<code/>` is an empty element in XML but an unclosed `<code>` in
 * HTML. `basefont`, `bgsound`, `frame` and `keygen` are obsolete, but the HTML
 * parser still treats them as void, so they belong on the same list.
 */
const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'basefont',
  'bgsound',
  'br',
  'col',
  'embed',
  'frame',
  'hr',
  'img',
  'input',
  'keygen',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

/**
 * A self-closing start tag.
 *
 * Scanned over the whole response like `PREFIXED_ELEMENT`, and tolerant of false
 * positives for the same reason: a hit costs one XML parse, and a document that
 * does not parse falls back to the response unchanged.
 */
const SELF_CLOSING = /<([A-Za-z][\w.:-]*)(?:\s[^<>]*?)?\/>/g

/** Whether an HTML parse would misread this response. */
function needsXmlParse(response: string): boolean {
  if (PREFIXED_ELEMENT.test(response)) return true

  for (const match of response.matchAll(SELF_CLOSING)) {
    const name = match[1]!.toLowerCase()
    // A prefixed name is never one of HTML's void elements, and a declaration
    // (`xmlns:svg="…"`) is an attribute rather than a `<`-led tag, so neither can
    // be mistaken for one here.
    if (!name.includes(':') && VOID_ELEMENTS.has(name)) continue
    return true
  }
  return false
}

/**
 * The response htmx should swap, or `undefined` to leave it alone.
 *
 * Returning `undefined` is the common case, and it is not an error: it means the
 * response is already something an HTML parse gets right.
 */
export function normalizeXhtml(response: string): string | undefined {
  if (!needsXmlParse(response)) return undefined

  const parsed = new DOMParser().parseFromString(response, 'application/xhtml+xml')
  // Browsers disagree on how a failed XML parse is reported — a `<parsererror>`
  // subtree in Chrome and Firefox, a document with no root in some others — so
  // both shapes are checked before believing the result.
  if (
    parsed.documentElement === null ||
    parsed.documentElement.localName === 'parsererror' ||
    parsed.querySelector('parsererror') !== null
  ) {
    return undefined
  }
  const body = parsed.body
  if (body === null) return undefined

  // The import is what makes the serialisation behave: `innerHTML` on the XML
  // document would use the XML serialiser and print `mml:math` again, while the
  // HTML serialiser prints the local name.
  const host = document.createElement('div')
  host.append(document.importNode(body, true))

  for (const element of [...host.querySelectorAll('*')]) {
    // In an XML-parsed tree the prefix is where the namespace is written down,
    // and it is exactly what an HTML parse cannot represent — so it is both the
    // detector and the thing being normalised away.
    if (element.prefix === null) continue
    const namespace = element.namespaceURI
    if (namespace === null) continue

    const replacement = document.createElementNS(namespace, element.localName)
    for (const attribute of element.attributes) {
      // Declarations are dropped: the namespace they named is now carried by the
      // element itself, and htmx's re-parse derives the rest from the tag name.
      if (attribute.name === 'xmlns' || attribute.name.startsWith('xmlns:')) continue
      // Copied by qualified name rather than by namespace, because that is what
      // the HTML parse will rebuild: the parser's own "adjust foreign attributes"
      // step puts `xlink:href` and `xml:lang` back into their namespaces, and an
      // attribute it does not know (`epub:type`) stays a plain attribute — which
      // is exactly what the same book produces today.
      replacement.setAttribute(attribute.name, attribute.value)
    }
    while (element.firstChild !== null) replacement.appendChild(element.firstChild)
    element.replaceWith(replacement)
  }

  return host.innerHTML
}

/**
 * Wires the normalisation into htmx, for every swap this shell performs.
 *
 * `htmx:beforeSwap` is the only place this can happen: htmx reads the response
 * text into `detail.serverResponse`, lets listeners replace it, and only then
 * parses and swaps it. Boosted links, the pager and a search result all end up
 * in the same handler, which is why there is one listener rather than a hook per
 * entry path — and why it must be registered before the entry chapter is
 * requested (§5.4.1).
 */
export function wireXhtmlNormalization(): void {
  document.body.addEventListener('htmx:beforeSwap', (event) => {
    const detail = (event as CustomEvent<{ serverResponse?: unknown }>).detail
    if (typeof detail.serverResponse !== 'string') return
    const normalized = normalizeXhtml(detail.serverResponse)
    if (normalized !== undefined) detail.serverResponse = normalized
  })
}
