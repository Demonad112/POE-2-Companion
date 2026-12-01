// wrangler.jsonc bundles out/_headers as a Text module (rules), so the import is its contents as a string.
declare module '*/_headers' {
  const text: string
  export default text
}
