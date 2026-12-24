# Library tokens

Library properties own the shared thickness, corner radius and line-end radius. Values are in drawing-plane units. The Library tokens card defines local values or binds each property to a named token from a JSON file. Its overflow menu links/replaces a file, disconnects while retaining resolved values, or exports tokens. Linked fields are read-only; their selectors expose the token name.

Supported interchange is the number and color subset of the [DTCG 2025.10 format](https://www.designtokens.org/TR/2025.10/format/): named number and color tokens using `$value`, inherited `$type`, and curly-brace aliases. Dimension/composite tokens and JSON Pointer references are not implemented. Files may contain tokens of other types. Example:

```json
{
  "icon": {
    "$type": "number",
    "thickness": {"$value": 1.6},
    "cornerRadius": {"$value": 0.5},
    "endRadius": {"$value": 0.5}
  }
}
```

A link stores the filename, embedded file contents and explicit bindings with the working library. Browser file selection does not continuously watch the disk: reselect the file to update. The embedded snapshot works after reload and transfer. Missing bound names, cyclic references and out-of-range drawing values reject before changing the library. Unbound properties remain locally defined.

JSON/ZIP libraries and named checkpoints retain `libraryProperties`. Import has an explicit Use imported library tokens checkbox, off by default; otherwise the destination library retains its token ownership. Tokens apply to all icons including subsequent imports, and geometry Reset preserves library tokens. Changes and disconnect participate in chronological Undo/Redo. Per-icon history restores geometry under the current library tokens.

An empty library can still define or link tokens. These edits have library-only Undo/Redo entries and never create placeholder icons. Empty checkpoints retain token values and file bindings when restored.

## Colors

Color tokens (`$type: color`) are read as hex or sRGB. Transparent colors, other color spaces without a `hex` fallback, and broken references are skipped and counted in the status line; they never stop a file from linking.

Library Fill, Stroke and Accent, a layer's color, an app icon's fill and each gradient stop can use a color token by name. Linking a file never picks a color token by itself. Artwork stores the token's name beside its last hex color (`colorToken`, `fillToken`, and `token` on a gradient stop), so an icon still draws without the file. Linking a newer file updates every color that uses one of its tokens. If a layer's token is missing from the newer file, the layer keeps its color and the inspector says so; if a library color's token is missing, the file is refused.

With Export SVG color tokens on, a token color is written as `var(--token-name, #hex)`. The name is the token's path in kebab case: `color.icon.primaryHover` becomes `--color-icon-primary-hover`. The names for library Fill, Stroke and Accent can be edited.

While a library has no color tokens, a warning stays at the top of the right-hand panel.
