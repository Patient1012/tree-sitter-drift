; Identifiers (fallback; more specific rules below override)

(identifier) @variable

; Keywords

[
  "var"
  "const"
  "return"
  "if"
  "elif"
  "else"
  "while"
  "switch"
  "try"
  "catch"
  "foreach"
  "in"
  "break"
  "continue"
  "struct"
  "enum"
] @keyword

"println" @keyword.builtin

; Types

(primitive_type) @type.builtin

(hash_type "hash" @type.builtin)

(named_type
  (identifier) @type)

; Function definitions and calls

(function_definition
  name: (identifier) @function)

(call_expression
  function: (identifier) @function.call)

(call_expression
  function: (field_expression
    field: (identifier) @method.call))

; Parameters and fields

(parameter
  name: (identifier) @variable.parameter)

(field_declaration
  name: (identifier) @property)

(field_expression
  field: (identifier) @property)

(enum_member
  name: (identifier) @constant)

; Declarations

(variable_declaration
  name: (identifier) @variable)

(constant_declaration
  name: (identifier) @constant)

(assignment_statement
  left: (identifier) @variable)

; Literals

(integer_literal) @number
(float_literal) @number.float

(string_literal) @string
(string_content) @string
(escape_sequence) @string.escape

(char_literal) @character
(char_content) @character

(boolean_literal) @boolean
(null_literal) @constant.builtin

; Comments

(comment) @comment
(line_comment) @comment
(block_comment) @comment

; Operators

[
  "+"
  "-"
  "*"
  "/"
  "%"
  "="
  "=="
  "!="
  "<"
  "<="
  ">"
  ">="
  "!"
  "->"
] @operator

; Punctuation

[
  "("
  ")"
  "{"
  "}"
  "["
  "]"
] @punctuation.bracket

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

; Type suffix markers (nullable/heap)

(type_suffix) @type.qualifier
