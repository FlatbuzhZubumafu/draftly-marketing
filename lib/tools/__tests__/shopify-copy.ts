// Helpers for shopify-claims.test.ts: pull the copy (string and template literals, string
// concatenations and JSX text) out of the site's source and split it into sentences, so each
// sentence that names Shopify is judged on its own, never with help from the line after it.
// Not a test file itself (npm test runs *.test.ts only).
import ts from "typescript";
import { CMS_WITH_SHOPIFY, ONE_CLICK_AND, ONE_CLICK_OR, PUBLISHES_TO, SHOPIFY_NOTE, SHOPIFY_TODAY } from "../../publishing.ts";

/** "Shopify" as a word. Identifiers such as CMS_WITH_SHOPIFY or SiShopify don't count. */
export const SHOPIFY = /(?<![A-Za-z_])Shopify/;

/** Wording that tells the truth about Shopify today. A sentence naming Shopify needs one. */
export const HONEST = /copy and paste|ready to paste|Shopify app|logos of/i;

/**
 * Words that say a post gets to a platform without the owner pasting it: one click, going live,
 * automatic or direct publishing, "publishes to", "sends it to".
 */
export const CLAIM =
  /\bone[- ]click\b|\bauto-?publish|\bautomatic(ally)? publish|\bdirect(ly)? publish|\bpublish(es|ed|ing)? (live|straight|directly)\b|\bgo(es)? live\b|\bpublish(es|ed|ing)? (it |them |posts? |the post )?to\b|\bsends? (it |them |posts? |the post )?to\b/i;

/** In a sentence with a CLAIM word, each clause naming Shopify must say one of these. */
const CLAUSE_HONEST = /copy and paste|ready to paste|Shopify app is on the way|logos of/i;

/**
 * True when a sentence says a post reaches Shopify in one click, live, automatically or by
 * "publishing to" it. A Shopify mention passes only when its own clause (split at commas and
 * semicolons) says copy and paste, ready to paste or "a Shopify app is on the way". So "in one
 * click, or copy and paste it into Shopify" passes, and "to Shopify and Ghost in one click" fails
 * even when the next sentence says copy and paste.
 */
export function claimsShopifyPublishing(sentence: string): boolean {
  if (!SHOPIFY.test(sentence) || !CLAIM.test(sentence)) return false;
  return sentence.split(/[,;]/).some((clause) => SHOPIFY.test(clause) && !CLAUSE_HONEST.test(clause));
}

/** Split text into sentences: at . ! or ? followed by a space, and at line or block breaks. */
export function sentences(text: string): string[] {
  return text
    .split(/[\n\u2029]+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** The shared wording, put back where a template, concatenation or JSX uses it. */
const KNOWN: Record<string, string> = { CMS_WITH_SHOPIFY, ONE_CLICK_AND, ONE_CLICK_OR, PUBLISHES_TO, SHOPIFY_NOTE, SHOPIFY_TODAY };

/** Tags that run inline in a sentence. Any other element starts and ends a block of its own. */
const INLINE = new Set(["a", "abbr", "b", "cite", "code", "em", "i", "kbd", "mark", "q", "s", "small", "span", "strong", "sub", "sup", "time", "u", "B", "Link", "AccentText"]);
const BREAK = "\u2029";
const ENTITIES: Record<string, string> = { "&apos;": "'", "&#39;": "'", "&#x27;": "'", "&quot;": '"', "&amp;": "&", "&nbsp;": " ", "&rsquo;": "\u2019", "&lsquo;": "\u2018", "&ldquo;": "\u201c", "&rdquo;": "\u201d" };
const decode = (s: string) => s.replace(/&(apos|#39|#x27|quot|amp|nbsp|rsquo|lsquo|ldquo|rdquo);/g, (m) => ENTITIES[m]);

const unwrap = (e: ts.Node): ts.Node => (ts.isParenthesizedExpression(e) ? unwrap(e.expression) : e);
const isStringy = (n: ts.Node): boolean => {
  const e = unwrap(n);
  return ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) || ts.isTemplateExpression(e) || isConcat(e);
};
/** `"a" + b + "c"`: a string built with +. */
const isConcat = (e: ts.Node): e is ts.BinaryExpression =>
  ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken && (isStringy(e.left) || isStringy(e.right));
const isJsxParent = (n: ts.Node | undefined) => !!n && (ts.isJsxElement(n) || ts.isJsxFragment(n));

/**
 * The pieces of copy in a source file: each string, template literal or + concatenation, and each
 * JSX tree as one run of text. Strings that are part of a bigger piece (a concatenation, a
 * template, a JSX tree) are not pieces of their own. Constants from lib/publishing.ts and string
 * constants declared in the same file are filled in. Text and Markdown files are one piece.
 */
export function copyPieces(file: string, source: string): string[] {
  if (!/\.tsx?$/.test(file)) return [source];
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const locals = new Map<string, string>();

  const text = (node: ts.Node): string => {
    const e = unwrap(node);
    if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
    if (ts.isTemplateExpression(e)) return e.head.text + e.templateSpans.map((s) => text(s.expression) + s.literal.text).join("");
    if (isConcat(e)) return text(e.left) + text(e.right);
    if (ts.isIdentifier(e)) {
      const v = locals.get(e.text) ?? KNOWN[e.text];
      if (v !== undefined) return v;
    }
    if (ts.isIdentifier(e) || ts.isPropertyAccessExpression(e)) return `{${e.getText(sf)}}`;
    return "{…}";
  };

  // String constants declared in this file, in source order, so `"publish to " + CMS_LINE` reads in full.
  const collect = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
      const init = unwrap(n.initializer);
      if (isStringy(init) || (ts.isIdentifier(init) && (locals.has(init.text) || init.text in KNOWN))) locals.set(n.name.text, text(init));
    }
    ts.forEachChild(n, collect);
  };
  collect(sf);

  const jsxText = (root: ts.JsxElement | ts.JsxFragment): string => {
    const parts: string[] = [];
    const walk = (n: ts.Node) => {
      if (ts.isJsxText(n)) parts.push(decode(n.text).replace(/\s+/g, " "));
      else if (ts.isJsxExpression(n)) {
        if (n.expression) parts.push(text(n.expression));
      } else if (ts.isJsxElement(n)) {
        const block = !INLINE.has(n.openingElement.tagName.getText(sf));
        if (block) parts.push(BREAK);
        n.children.forEach(walk);
        if (block) parts.push(BREAK);
      } else if (ts.isJsxSelfClosingElement(n)) {
        if (!INLINE.has(n.tagName.getText(sf))) parts.push(BREAK);
      } else if (ts.isJsxFragment(n)) n.children.forEach(walk);
    };
    root.children.forEach(walk);
    return parts.join("");
  };

  /** True when the node is read as part of a bigger piece. */
  const partOfLarger = (n: ts.Node): boolean => {
    let p = n.parent;
    while (p && ts.isParenthesizedExpression(p)) p = p.parent;
    if (!p) return false;
    if (isConcat(p) || ts.isTemplateSpan(p)) return true;
    return ts.isJsxExpression(p) && isJsxParent(p.parent);
  };

  const pieces: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if ((ts.isJsxElement(n) || ts.isJsxFragment(n)) && !isJsxParent(n.parent)) pieces.push(jsxText(n));
    else if (isStringy(n) && !ts.isParenthesizedExpression(n) && !partOfLarger(n)) pieces.push(text(n));
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return pieces;
}

/** Every sentence of copy in a source file. */
export const copySentences = (file: string, source: string): string[] => copyPieces(file, source).flatMap(sentences);
