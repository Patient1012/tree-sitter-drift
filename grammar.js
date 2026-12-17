/**
 * @file Tree-sitter grammar for the Drift programming language (.drf)
 * @author Patient1012
 * @license GPL-3.0
 *
 * Based on the Drift language documentation:
 * https://github.com/Patient1012/Drift-Docs
 *
 * Notes:
 * - The core implemented syntax (functions, variables, control flow,
 *   expressions, println, comments) is modeled after the documented
 *   reference behavior.
 * - Some documented features are planned/unspecified (arrays, structs,
 *   enums, hash maps, switch, nullable/heap markers). Their syntax is
 *   represented only where the documentation shows concrete forms.
 * - No import/module syntax is defined by the documentation; none is invented.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  assignment: 1,
  equality: 2,
  comparison: 3,
  additive: 4,
  multiplicative: 5,
  unary: 6,
  call: 7,
  member: 8,
};

export default grammar({
  name: "drift",

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  supertypes: $ => [
    $.statement,
    $.declaration,
    $.expression,
    $.type_specifier,
    $.literal,
  ],

  conflicts: $ => [
  ],

  rules: {
    source_file: $ => repeat($._top_level),

    _top_level: $ => choice(
      $.function_definition,
      $.struct_definition,
      $.enum_definition,
      $._statement,
    ),

    // --- Comments ---

    comment: $ => choice(
      $.line_comment,
      $.block_comment,
    ),

    line_comment: _ => token(seq('//', /[^\n]*/)),

    block_comment: _ => token(seq(
      '/*',
      /[^*]*\*+([^/*][^*]*\*+)*/,
      '/',
    )),

    // --- Definitions ---

    function_definition: $ => seq(
      field('return_type', $.type_specifier),
      field('name', $.identifier),
      field('parameters', $.parameter_list),
      field('body', $.block),
    ),

    parameter_list: $ => seq(
      '(',
      optional(sepBy(',', $.parameter)),
      ')',
    ),

    parameter: $ => seq(
      field('type', $.type_specifier),
      field('name', $.identifier),
    ),

    block: $ => seq(
      '{',
      repeat($._statement),
      '}',
    ),

    // Structs are planned/unspecified. The docs show:
    //   struct Player : { ui16 age; str name; }
    // We parse this documented sketch shape.
    struct_definition: $ => seq(
      'struct',
      field('name', $.identifier),
      ':',
      '{',
      repeat($.field_declaration),
      '}',
      optional(';'),
    ),

    field_declaration: $ => seq(
      field('type', $.type_specifier),
      field('name', $.identifier),
      ';',
    ),

    // Enums are planned. Docs show C-style:
    //   enum levels { LOW, MIDDLE, HIGH };
    enum_definition: $ => seq(
      'enum',
      field('name', $.identifier),
      '{',
      optional(sepBy(',', $.enum_member)),
      optional(','),
      '}',
      optional(';'),
    ),

    enum_member: $ => field('name', $.identifier),

    // --- Statements ---

    _statement: $ => choice(
      $.declaration,
      $.statement,
    ),

    statement: $ => choice(
      $.return_statement,
      $.if_statement,
      $.while_statement,
      $.switch_statement,
      $.try_statement,
      $.foreach_statement,
      $.break_statement,
      $.continue_statement,
      $.println_statement,
      $.block,
      $.assignment_statement,
      $.expression_statement,
    ),

    declaration: $ => choice(
      $.variable_declaration,
      $.constant_declaration,
    ),

    variable_declaration: $ => seq(
      optional('var'),
      field('type', $.type_specifier),
      // Accept documented heap-array sketch: i32![20] arrayName;
      optional(field('type_dimensions', $.array_dimensions)),
      field('name', $.identifier),
      // Accept documented fixed/dynamic array name forms: name[x,y], name[!]
      optional(field('dimensions', $.array_dimensions)),
      optional(choice(
        // Docs show both `=` and `:` initializer forms in different sketches.
        seq('=', field('value', choice($.expression, $.initializer_list))),
        seq(':', field('initializer', $.initializer)),
      )),
      ';',
    ),

    constant_declaration: $ => seq(
      'const',
      field('type', $.type_specifier),
      optional(field('type_dimensions', $.array_dimensions)),
      field('name', $.identifier),
      optional(field('dimensions', $.array_dimensions)),
      optional(choice(
        seq('=', field('value', choice($.expression, $.initializer_list))),
        seq(':', field('initializer', $.initializer)),
      )),
      ';',
    ),

    // Array dimensions are documented in conflicting forms:
    //   fixed:  i32 prices[2,3]
    //   dynamic: str names[!]
    //   heap fixed: i32![20] arrayName (marker on type, size in brackets)
    // We accept a bracketed dimension list after the name to cover the
    // documented name[x,y] / name[!] forms.
    array_dimensions: $ => seq(
      '[',
      optional(sepBy(',', $.array_dimension)),
      ']',
    ),

    array_dimension: $ => choice(
      $.expression,
      '!',
    ),

    // Initializer used by the documented ':' forms for arrays/structs/hash maps.
    // The docs show brace-delimited values; exact grammar is unspecified.
    // We parse a permissive brace form: { expr, expr } or { expr: expr, ... }
    // and nested initializer lists.
    initializer: $ => choice(
      $.initializer_list,
      $.expression,
    ),

    initializer_list: $ => seq(
      '{',
      optional(sepBy1(',', choice($.initializer_pair, $.expression, $.initializer_list))),
      optional(','),
      '}',
    ),

    initializer_pair: $ => seq(
      field('key', $.expression),
      ':',
      field('value', $.expression),
    ),

    assignment_statement: $ => seq(
      field('left', $._assignable),
      '=',
      field('right', $.expression),
      ';',
    ),

    _assignable: $ => choice(
      $.identifier,
      $.field_expression,
      $.index_expression,
    ),

    return_statement: $ => seq(
      'return',
      optional(field('value', $.expression)),
      ';',
    ),

    if_statement: $ => prec.right(seq(
      'if',
      field('condition', $.parenthesized_expression),
      field('consequence', $.block),
      repeat($.elif_clause),
      optional($.else_clause),
    )),

    elif_clause: $ => seq(
      'elif',
      field('condition', $.parenthesized_expression),
      field('consequence', $.block),
    ),

    else_clause: $ => seq(
      'else',
      field('body', $.block),
    ),

    while_statement: $ => seq(
      'while',
      field('condition', $.parenthesized_expression),
      field('body', $.block),
    ),

    // Switch is planned/unspecified. The newer design note shows:
    //   switch (value) { 1 -> return 10; 2, 3 -> return 20; else -> return 0; }
    // We parse this documented sketch.
    switch_statement: $ => seq(
      'switch',
      field('value', $.parenthesized_expression),
      '{',
      repeat($.switch_arm),
      '}',
    ),

    switch_arm: $ => seq(
      field('pattern', $.switch_pattern),
      '->',
      field('body', $.statement),
    ),

    switch_pattern: $ => choice(
      sepBy1(',', $.expression),
      'else',
    ),

    // Documented planned error-handling sketch (error-handling.md):
    //   try(name = name + n;) {
    //     catch return false;
    //     else { return true; }
    //   }
    // Syntax is documented as a sketch; semantics are unspecified.
    try_statement: $ => seq(
      'try',
      '(',
      field('attempt', $._statement),
      ')',
      '{',
      optional($.catch_clause),
      optional($.try_else_clause),
      '}',
    ),

    catch_clause: $ => seq(
      'catch',
      field('body', $.statement),
    ),

    try_else_clause: $ => seq(
      'else',
      field('body', $.statement),
    ),

    // Documented planned hash-map iteration sketch (hash-maps.md):
    //   foreach (key, value in scores) { ... }
    foreach_statement: $ => seq(
      'foreach',
      '(',
      field('key', $.identifier),
      ',',
      field('value', $.identifier),
      'in',
      field('collection', $.expression),
      ')',
      field('body', $.block),
    ),

    // `break` and `continue` are planned/reserved (no concrete syntax documented).
    // Minimal statement form is accepted for forward compatibility.
    break_statement: $ => seq('break', ';'),
    continue_statement: $ => seq('continue', ';'),

    // println is a statement keyword in the reference frontend.
    println_statement: $ => seq(
      'println',
      field('arguments', $.argument_list),
      ';',
    ),

    expression_statement: $ => seq(
      $.expression,
      ';',
    ),

    // --- Expressions ---

    expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.field_expression,
      $.index_expression,
      $.primary_expression,
    ),

    primary_expression: $ => choice(
      $.literal,
      $.identifier,
      $.parenthesized_expression,
    ),

    parenthesized_expression: $ => seq('(', $.expression, ')'),

    binary_expression: $ => choice(
      prec.left(PREC.multiplicative, seq($.expression, '*', $.expression)),
      prec.left(PREC.multiplicative, seq($.expression, '/', $.expression)),
      prec.left(PREC.multiplicative, seq($.expression, '%', $.expression)),
      prec.left(PREC.additive, seq($.expression, '+', $.expression)),
      prec.left(PREC.additive, seq($.expression, '-', $.expression)),
      prec.left(PREC.comparison, seq($.expression, '<', $.expression)),
      prec.left(PREC.comparison, seq($.expression, '<=', $.expression)),
      prec.left(PREC.comparison, seq($.expression, '>', $.expression)),
      prec.left(PREC.comparison, seq($.expression, '>=', $.expression)),
      prec.left(PREC.equality, seq($.expression, '==', $.expression)),
      prec.left(PREC.equality, seq($.expression, '!=', $.expression)),
    ),

    unary_expression: $ => prec(PREC.unary, choice(
      seq('-', $.expression),
      seq('!', $.expression),
    )),

    call_expression: $ => prec(PREC.call, seq(
      field('function', choice($.identifier, $.field_expression)),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq(
      '(',
      optional(sepBy(',', $.expression)),
      ')',
    ),

    field_expression: $ => prec(PREC.member, seq(
      field('object', $.expression),
      '.',
      field('field', $.identifier),
    )),

    index_expression: $ => prec(PREC.member, seq(
      field('object', $.expression),
      '[',
      optional(sepBy(',', $.expression)),
      ']',
    )),

    // --- Types ---

    type_specifier: $ => choice(
      $.primitive_type,
      $.hash_type,
      $.named_type,
    ),

    // named_type covers struct/enum names used as types.
    // The spec sketch shows `struct Player` in a parameter position; we accept
    // an optional leading `struct`/`enum` keyword for that form.
    // A bare identifier type is intentionally not accepted as a general
    // type_specifier to avoid ambiguity with expression statements; use the
    // `struct Name` / `enum Name` form or `var`-less primitive/hash declarations.
    named_type: $ => seq(
      choice('struct', 'enum'),
      $.identifier,
      optional($.type_suffix),
    ),

    type_suffix: $ => choice(
      '!?',
      '!',
      '?',
    ),

    hash_type: $ => seq(
      'hash',
      '<',
      field('key_type', $.type_specifier),
      ',',
      field('value_type', $.type_specifier),
      '>',
      optional($.type_suffix),
    ),

    primitive_type: $ => seq(
      choice(
        'i8', 'i16', 'i32', 'i64',
        'ui8', 'ui16', 'ui32', 'ui64',
        'f16', 'f32', 'f64',
        'uf16', 'uf32', 'uf64',
        'bool',
        'char',
        'str',
        'str16',
        'void',
      ),
      optional($.type_suffix),
    ),

    // --- Literals ---

    literal: $ => choice(
      $.integer_literal,
      $.float_literal,
      $.string_literal,
      $.char_literal,
      $.boolean_literal,
      $.null_literal,
    ),

    integer_literal: _ => /[0-9]+/,

    float_literal: _ => /[0-9]+\.[0-9]+/,

    string_literal: $ => seq(
      '"',
      repeat(choice($.escape_sequence, $.string_content)),
      '"',
    ),

    string_content: _ => token.immediate(prec(1, /[^"\\\n]+/)),

    char_literal: $ => seq(
      "'",
      choice($.escape_sequence, $.char_content),
      "'",
    ),

    char_content: _ => token.immediate(/[^'\\\n]/),

    escape_sequence: _ => token.immediate(seq(
      '\\',
      /[nrt0\\'"]/,
    )),

    boolean_literal: _ => choice('true', 'false'),

    // `null` is shown in nullable docs (planned/unspecified). The lexer in
    // reference impl does not recognize it as a keyword, but docs show it.
    // We parse it as a literal when present.
    null_literal: _ => 'null',

    // --- Identifiers ---

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
  },
});

/**
 * Comma-separated list helper (zero or more).
 */
function sepBy(sep, rule) {
  return optional(sepBy1(sep, rule));
}

/**
 * Comma-separated list helper (one or more).
 */
function sepBy1(sep, rule) {
  return seq(rule, repeat(seq(sep, rule)));
}
