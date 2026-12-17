# tree-sitter-drift

Tree-sitter grammar for the [Drift](https://github.com/Patient1012/Drift-Docs) programming language (`.drf`).

This repository contains a standalone Tree-sitter grammar, generated C parser, Tree-sitter corpus tests, and Neovim highlight queries for Drift. The grammar is based on the Drift documentation in `Patient1012/Drift-Docs` (the authoritative reference used for this implementation).

## Status

The grammar covers the documented Drift syntax, including implemented core features and syntax forms that are documented as planned/unspecified in Drift-Docs. Where the documentation is ambiguous or conflicting, the grammar follows the concrete syntax shown in the docs and the ambiguity is recorded below.

## Requirements

- [Tree-sitter CLI](https://tree-sitter.github.io/tree-sitter/) (for generating/building/testing)
- A C compiler (for building the parser)
- Neovim 0.10+ (for the built-in Tree-sitter API examples below)

No JavaScript runtime is required to use the generated parser. `grammar.js` is the Tree-sitter grammar definition used by the Tree-sitter CLI.

## Repository layout

- `grammar.js` — Tree-sitter grammar definition
- `src/` — generated C parser (`parser.c`) and headers
- `queries/drift/highlights.scm` — syntax highlighting queries
- `test/corpus/` — Tree-sitter corpus tests
- `tree-sitter.json` — Tree-sitter grammar metadata

## Build

Regenerate the parser from `grammar.js`:

```sh
tree-sitter generate
```

Build the shared parser library:

```sh
tree-sitter build
```

`tree-sitter build` produces a shared library in the current directory (the exact filename depends on platform, e.g. `drift.so` on Linux).

## Test

Run the corpus tests:

```sh
tree-sitter test
```

The corpus covers the documented core syntax (functions, declarations, control flow, expressions, calls, comments, strings/chars, booleans/null) and documented planned syntax sketches (arrays, structs, enums, hash maps, switch, nullable/heap type markers).

## Neovim integration (built-in Tree-sitter API)

The steps below use Neovim's built-in Tree-sitter API and do not require a Neovim distribution or plugin framework.

### 1. Register the `.drf` filetype

Add this to your Neovim config (`init.lua`):

```lua
vim.filetype.add({
  extension = {
    drf = "drift",
  },
})
```

### 2. Install the parser

Build the parser and place it where Neovim can find it as `parser/drift.so` (Linux/macOS naming follows Neovim's runtime parser convention; on Windows Neovim looks for `drift.dll`).

Example (Linux):

```sh
git clone https://github.com/Patient1012/tree-sitter-drift.git
cd tree-sitter-drift
tree-sitter generate
tree-sitter build
mkdir -p ~/.config/nvim/parser
cp drift.so ~/.config/nvim/parser/
```

Alternatively, place the repository (or a copy containing `parser/drift.so`) on Neovim's `runtimepath`.

If you prefer to register a parser from an explicit path:

```lua
vim.treesitter.language.add("drift", { path = "/absolute/path/to/drift.so" })
vim.treesitter.language.register("drift", "drift")
```

### 3. Install highlight queries

Neovim discovers Tree-sitter queries on the runtimepath at `queries/drift/*.scm`.

Example:

```sh
mkdir -p ~/.config/nvim/queries/drift
cp queries/drift/highlights.scm ~/.config/nvim/queries/drift/
```

If the `tree-sitter-drift` repository is on your `runtimepath`, Neovim can also use the queries from the repository directly.

### 4. Enable highlighting for Drift buffers

For Neovim's built-in Tree-sitter highlighting, start Treesitter for the `drift` filetype:

```lua
vim.api.nvim_create_autocmd("FileType", {
  pattern = "drift",
  callback = function(args)
    vim.treesitter.start(args.buf, "drift")
  end,
})
```

Open a `.drf` file and confirm the filetype/parser:

```vim
:set filetype?
:InspectTree
```

## Updating the parser

```sh
cd tree-sitter-drift
git pull
tree-sitter generate
tree-sitter build
cp drift.so ~/.config/nvim/parser/
cp queries/drift/highlights.scm ~/.config/nvim/queries/drift/
```

If you registered an explicit parser path with `vim.treesitter.language.add`, rebuilding in place is enough (restart Neovim or reload as needed).

## Supported Drift syntax

Based on Drift-Docs:

- **Lexical:** `//` line comments, `/* ... */` block comments, identifiers, integer/float/string/char/boolean literals, escape sequences (`\n`, `\r`, `\t`, `\0`, `\\`, `\'`, `\"`), `null` literal (documented in nullable sketch).
- **Declarations:** `var type name = expr;`, `type name = expr;`, `const type name = expr;`.
- **Types:** signed/unsigned integers (`i8`..`i64`, `ui8`..`ui64`), floats (`f16`..`f64`, `uf16`..`uf64`), `bool`, `char`, `str`, `str16` (documented/planned), `void`.
- **Type markers (documented/planned):** nullable `?`, heap `!`, combined `!?` (e.g. `i32?`, `i32!`, `i32!?`).
- **Functions:** `returnType name(type param, ...) { ... }`, calls, return statements, recursion.
- **Control flow:** `if` / `elif` / `else` blocks, `while` loops, `switch` arms in the documented `value -> ...` sketch, `foreach (key, value in collection)` (documented sketch), `break;` / `continue;` (planned/reserved; minimal form).
- **Error handling (documented sketch):** `try(statement) { catch ...; else ... }` as shown in Drift-Docs.
- **Expressions:** binary arithmetic/comparison/equality, unary `-` and `!`, parenthesized expressions, field access (`obj.field`), index access (`arr[i]`), calls.
- **Statements:** assignment, expression statements, `println(...)` statement form.
- **Data structures (documented/planned sketches):** struct definitions/field declarations, enum definitions, fixed/dynamic array dimension forms, hash map `hash<K, V>` type and brace initializers.

## Known limitations / ambiguities

The following are limitations or unresolved items from Drift-Docs (not invented by this grammar):

- **No import/module syntax is defined** in Drift-Docs (`Planned`/unspecified). This grammar does not invent one.
- **`for` / `do`** are planned/reserved in docs but have no established syntax; they are not parsed as dedicated statements (the docs explicitly mark the draft `for` sketch as invalid). `break`/`continue` are accepted as minimal `;`-terminated statements.
- **Try/catch/else** is parsed from the documented sketch in `error-handling.md`; its semantics are unspecified.
- **`switch` syntax is conflicting** in docs (newer `->` arm sketch vs older C-style sketch). The grammar supports the newer documented `->` sketch.
- **Arrays/heap/dynamic-array syntax is conflicting/unspecified** (e.g. `i32![20] name;` vs `i32 name[!]`). The grammar accepts the documented forms it can represent.
- **Struct initialization/instantiation syntax is unspecified** in docs; only the documented declaration/field sketch is represented.
- **`str16` is documented as planned** but not recognized by the reference lexer; it is accepted as a type keyword by this grammar for forward compatibility.
- **`null` is shown in nullable docs** but not recognized by the reference lexer; it is parsed as a literal.
- **Generic syntax beyond `hash<K,V>` is not specified**; only the documented hash map type form is parsed.
- **Pointer operators/address-of/deref are not specified**; only documented `?`/`!` type suffix markers are parsed.
- **Implicit conversion / `as` cast semantics** are unspecified/planned in docs; `as` is not parsed.
- **Source encoding / Unicode identifier rules** are unspecified in docs; identifiers are parsed as ASCII identifier tokens (`[A-Za-z_][A-Za-z0-9_]*`).

## Development notes

- The grammar is intentionally conservative: it follows documented Drift syntax and avoids inventing missing constructs.
- Generated parser source is C (`src/parser.c`).
- Tree-sitter corpus tests are in `test/corpus/`.

## License

GPL-3.0 (see repository metadata). The Drift documentation reference is the Drift-Docs project.
