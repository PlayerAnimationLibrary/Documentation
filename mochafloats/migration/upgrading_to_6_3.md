---
sidebar_position: 4
description: "What changes when you update mochafloats from 6.2 to 6.3: math that matches Bedrock, NaN and infinities, ??, structs, blocks and loops, new syntax, nesting limits and two API changes."
---

# Upgrading to 6.3

6.3 was checked against Bedrock again, in a 1.26.60 client, and now evaluates math functions, `NaN`, `??`, structs, blocks and loops the way Bedrock does.
It also reads more of Bedrock's syntax, and limits how deeply an expression can nest.
Coming from mochafloats 5 or earlier? Start with [Migrating to mochafloats 6](./migrating_from_mocha.md).

Two changes need your attention in Java code:

- **`Binding.skipChecking` is removed.** Results are no longer turned into `0` (see [NaN and infinities](#nan-and-infinities)), so there is nothing left to skip. Delete the attribute from your `@Binding` annotations.
- **`MochaMath.randomInteger` returns `float`** instead of `int`, because with fractional bounds its result can be fractional. Code compiled against 6.2 that calls it has to be recompiled.

## MoLang that evaluates differently

| Expression                                                    | 6.2           | 6.3          | Bedrock      |
|---------------------------------------------------------------|---------------|--------------|--------------|
| `math.sign(0)`                                                | `0`           | `1`          | `1`          |
| `math.min_angle(180)`                                         | `180`         | `-180`       | `-180`       |
| `math.clamp(5, 10, 0)`                                        | `10`          | `0`          | `0`          |
| `math.lerprotate(0, 180, 0.5)`                                | `90`          | `-90`        | `-90`        |
| `math.die_roll_integer(2.7, 1, 1)`                            | `3`           | `2`          | `2`          |
| `math.random_integer(2.7, 2.7)`                               | `2`           | `2.7`        | `2.7`        |
| `math.sqrt(-1)`                                               | `0`           | `NaN`        | `NaN`        |
| `math.ln(0)`                                                  | `0`           | `-Infinity`  | `-Infinity`  |
| `v.p = 5; return v.p ?? 0 ? 2 : 3;`                           | `2`           | `5`          | `5`          |
| `t.pos.x = 5; return t.pos.x;`                                | `0`           | `5`          | `5`          |
| `t.n = 1; loop(3, { t.n = t.n + 1; return t.n; }); return 9;` | `9`           | `2`          | `2`          |
| `(v.g = 1; v.h = 2;); return v.h;`                            | syntax error  | `2`          | `2`          |
| `.5 + 1.5f`                                                   | syntax error  | `2`          | `2`          |

What to look for in existing content:

- **`math.sign(0)`** is `1`.
- **`math.min_angle`** wraps into `-180` up to, but not including, `180`, so `180` gives `-180`.
- **`math.clamp`** applies the lower bound first, so when `min` is above `max`, the result is `max`.
- **`math.lerprotate(a, b, t)`** starts from `a` and goes the short way round. 6.2 could start from `b`: `math.lerprotate(10, 350, 0)` gave `350`.
- **`math.die_roll` and `math.die_roll_integer`** drop the fractional part of the roll count, so `2.7` rolls twice.
- **`math.random_integer`** picks a whole number from the smaller bound to the bigger one, as before, and then clamps it between the bounds, so fractional bounds can come out themselves: `math.random_integer(1.4, 3.4)` gives `1.4`, `2`, `3` or `3.4`. 6.2 cut the bounds to whole numbers first.
- **`??`** binds as loosely as `? :` and `=`, and takes everything on its right: `v.p ?? 0 ? 2 : 3` is `v.p ?? (0 ? 2 : 3)`. Write `(v.p ?? 0) ? 2 : 3` for the old meaning.
- **Assignments create the structs on their path:** `t.pos.x = 5` works without assigning `t.pos` first, and so does the variable of `for_each`. In 6.2 the value was lost.
- **A block on its own runs:** `{ v.a = 1; };` and `(v.a = 1;);` set `v.a`, and a `return` inside one ends the whole expression. In 6.2 such a block didn't run.
- **`return` inside a `loop` or `for_each` body** ends the whole expression with its value, as it already did inside a block of `? :`. In 6.2 `loop` ignored it and ran the rest of the expression.
- **`break` and `continue` inside `for_each`** work. In 6.2 `break` didn't stop it, every pass after a `continue` ran only its first statement, and the flag also stopped the block or loop around the `for_each`.

## Syntax

6.3 reads these, as Bedrock does:

- Numbers without a leading zero, `.5`, and with a C-style `f` suffix, `1.5f` or `1.5F`. A malformed suffix, such as `1.5ff`, is a syntax error.
- A list of statements in parentheses, `(v.a = 1; v.b = 2;)`, as a block.
- After `texture.`, `geometry.` and `material.`, the rest of the dotted path as a single name, as Bedrock's render controllers write resource names: `texture.num.0` is the property `num.0` of `texture`. A single name, as in `geometry.hypot(3, 4)`, reads the same as before.

:::warning
If one of your own bindings is called `texture`, `geometry` or `material` and holds nested objects, `geometry.shapes.box` now looks up a property called `shapes.box`.
Choose the namespaces with `flatNamespaces(Set)` on the interpreter, or with the `Set` argument of `MolangParser.parser` and `MolangParser.parseAll`; an empty set turns this off.
:::

An expression nested more than 255 levels deep is a syntax error: `parseAll` throws a `ParseException`, and `eval(String)` returns `0` and passes the exception to `handleParseExceptions`. Bedrock's own limit is a few levels lower. In 6.2 an untrusted script could nest deep enough to overflow the stack.

## NaN and infinities

6.3 keeps `NaN` and infinities in results, as Bedrock does. 6.2 turned them into `0`.

- `math.sqrt(-1)` and `math.acos(2)` are `NaN`, `math.ln(0)` is `-Infinity` and `math.exp(1000)` is `Infinity`.
- `math.inverse_lerp(a, a, x)` is `NaN`; 6.2 gave `0`.
- `math.trunc` keeps an infinity.
- A comparison with `NaN` is false, so `math.sqrt(-1) == math.sqrt(-1)` is `0`, both interpreted and compiled.
- Dividing by zero still gives `0`, as in Bedrock.

If a value goes somewhere that can't take `NaN` or an infinity, such as a model's transform, turn it into a finite number there. PlayerAnimationLibrary turns them into `0` before they reach a bone.

## Compiled functions

- `NaN` and infinities, from arithmetic or returned by a Java method, are returned as they are, as in the interpreter.
- `<` and `<=` with a `NaN` operand are false, as in the interpreter.

## Java bindings

- `ObjectValue.objectToAssign(name)` is new, with a default: the object an assignment passes through, such as `t.pos` in `t.pos.x = 5`. `MutableObjectBinding` creates the object when the name holds nothing, and never once it's blocked. Override it in your own `ObjectValue` to let scripts create structs in it.
- `warnOnReflectiveFunctionUsage(true)` also reports reflective calls made inside `loop` and `for_each` bodies and on the right of `->`. 6.2 missed them there.

## Network format

- The binary format is unchanged, so 6.2 and 6.3 can exchange expressions.
- Reading stops with an `IllegalArgumentException` at 512 levels of nesting, so a packet can't overflow the stack.
- A reader registered with `ExprBytesUtils.registerExpression` can take the current depth as an `ExpressionReader` and pass it to `readExpression(buf, depth)`, so the limit covers the expressions it reads in turn. Readers registered as a `Function` still work.
