/**
 * Serializes a JSON-LD object for safe embedding inside a <script> tag.
 *
 * JSON.stringify alone does NOT escape `</script>`, so any user-controlled
 * string (e.g. a search query echoed into a product name) could break out of
 * the script element and inject HTML. Escaping `<`, `>`, `&` and the JS line
 * separators keeps the output valid JSON while making it inert as HTML.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
