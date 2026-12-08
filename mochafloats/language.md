---
sidebar_position: 5
description: "The MoLang syntax, operators, keywords and math functions mochafloats supports, and where it differs from Bedrock."
---

# MoLang support

mochafloats follows [Bedrock's MoLang](https://bedrock.dev/docs/stable/Molang), and 6.1 and 6.3 were checked against Bedrock itself.
This page lists exactly what it understands, so you know what you can write in an expression.

## Literals

| Literal  | Examples                                 | Notes                                                       |
|----------|------------------------------------------|-------------------------------------------------------------|
| Number   | `5`, `0.25`, `.5`, `-1.5`, `1.5e3`, `2.5E-4`, `1.5f` | Stored as a 32-bit `float`. Scientific notation and a trailing `f` or `F` are supported. |
| Boolean  | `true`, `false`                          | The same as `1` and `0`.                                    |
| String   | `'minecraft:pig'`                        | Single quotes only, no escape sequences. `"text"` is a syntax error. |

## Names and scopes

Names are case-insensitive and made of letters, digits and `_`.
Every expression starts from these top-level names:

| Name             | Provided by                 | Lifetime                                                  |
|------------------|-----------------------------|-----------------------------------------------------------|
| `math`           | `MolangInterpreter.standard()` | Read-only.                                             |
| `variable` / `v` | `MolangInterpreter.standard()` | Kept between evaluations of the same interpreter.      |
| `temp` / `t`     | every evaluation            | Thrown away when the evaluation ends.                     |
| `query` / `q` and anything else | you, see [Bindings](./gettingstarted/bindings.md) | Whatever you decide.                       |

A name that doesn't exist evaluates to `0`.

An assignment creates the structs on its path, so `t.pos.x = 5` works without assigning `t.pos` first, and `t.pos.x` then reads `5`. The same goes for `v.*`.

After `texture.`, `geometry.` and `material.`, the rest of the dotted path is a single name, as Bedrock's render controllers write resource names: `texture.num.0` is the property `num.0` of `texture`.
Choose these namespaces with `flatNamespaces(Set)` on the interpreter; an empty set turns this off.

## Operators

From the tightest binding to the loosest:

| Operators                     | Meaning                                                       |
|-------------------------------|---------------------------------------------------------------|
| `.` `()` `[]`                 | Property access, call, array index                            |
| `-x` `!x`                     | Negation, logical not                                         |
| `->`                          | Evaluate the right side with the Java object on the left as the entity |
| `*` `/`                       | Multiplication, division (dividing by zero gives `0`)         |
| `+` `-`                       | Addition, subtraction                                         |
| `<` `<=` `>` `>=`             | Comparison, gives `1` or `0`                                  |
| `==` `!=`                     | Equality. Two strings compare by their text                   |
| `&&`                          | Logical and                                                   |
| `\|\|`                        | Logical or                                                    |
| `??`                          | The left side, or the right side if the left side doesn't exist. `0` counts as existing. It takes everything on its right: `v.p ?? 0 ? 2 : 3` is `v.p ?? (0 ? 2 : 3)` |
| `c ? a : b`, `c ? a`          | Conditional. Without `:` it gives `0` when `c` is false. Chained conditionals group from the right: `a ? 1 : b ? 2 : 3` is `a ? 1 : (b ? 2 : 3)` |
| `=`                           | Assignment, to `v.*` and `t.*`. It takes everything on its right: `v.x = c ? 5 : 6` assigns the conditional, and `v.a = v.b = 1` assigns both |

`??`, `? :` and `=` bind equally loosely and group from the right.

There is no `%` operator; use `math.mod(a, b)`.

## Statements and control flow

- `;` separates statements. A script with several statements returns the value of its `return`, and stops there. Empty statements (`;;`) are skipped.
- `{ ... }` and `( ...; ...; )` group statements into a block. A block on its own runs where it stands.
- `c ? { ... } : { ... }` runs the block of the chosen branch, and `c ? { ... }` runs its block when `c` is true.
- `loop(count, { ... })` runs a block `count` times.
- `for_each(t.item, array, { ... })` runs a block once for every element of an array, with `t.item` set to the element.
- `break` and `continue` work inside both loops.
- `return` inside a block or a loop ends the whole expression with its value.

```
t.total = 0;
loop(10, {
    t.total = t.total + 1;
    (t.total >= 5) ? break;
});
return t.total; // 5
```

A missing operand (`1 +`) or a trailing comma in a call (`math.abs(1,)`) is a syntax error, as in Bedrock.
So is an expression nested more than 255 levels deep, so that an untrusted script can't overflow the stack. Bedrock's own limit is a few levels lower.

## Math functions

Angles are in **degrees**: `math.sin` and `math.cos` take degrees, and `math.asin`, `math.acos`, `math.atan` and `math.atan2` return degrees.

| Function                                   | Result                                                                  |
|--------------------------------------------|-------------------------------------------------------------------------|
| `math.abs(x)`                              | Absolute value.                                                         |
| `math.sign(x)`                             | `-1` for a negative `x`, `1` for zero or a positive one.                |
| `math.copy_sign(x, sign)`                  | `x` with the sign of `sign`.                                            |
| `math.min(a, b)`, `math.max(a, b)`         | The smaller / bigger value.                                             |
| `math.clamp(x, min, max)`                  | `x` limited to the range. The lower bound is applied first, so if `min` is above `max`, the result is `max`. |
| `math.floor(x)`, `math.ceil(x)`            | Round down / up.                                                        |
| `math.round(x)`                            | Round to the nearest whole number; halves round away from zero (`-2.5` → `-3`). |
| `math.trunc(x)`                            | Drop the fractional part (`-2.7` → `-2`).                               |
| `math.mod(a, b)`                           | Remainder of `a / b`, with the sign of `a` (`math.mod(-7, 3)` → `-1`).  |
| `math.sqrt(x)`, `math.pow(a, b)`           | Square root, power.                                                     |
| `math.exp(x)`, `math.ln(x)`                | `e` to the power of `x`, natural logarithm.                             |
| `math.sin(deg)`, `math.cos(deg)`           | Sine and cosine of an angle in degrees.                                 |
| `math.asin(x)`, `math.acos(x)`, `math.atan(x)` | Inverse functions, in degrees.                                      |
| `math.atan2(y, x)`                         | Angle of the point `(x, y)`, in degrees.                                |
| `math.d2r(deg)`, `math.r2d(rad)`           | Degrees to radians and back.                                            |
| `math.lerp(a, b, t)`                       | Linear interpolation from `a` to `b`.                                   |
| `math.inverse_lerp(a, b, x)`               | Where `x` lies between `a` and `b`, as `0`–`1` (`NaN` if `a == b`).     |
| `math.lerprotate(a, b, t)`                 | Interpolation from angle `a` towards angle `b` the short way round.     |
| `math.min_angle(deg)`                      | The angle wrapped into `-180` up to, but not including, `180`.          |
| `math.hermite_blend(t)`                    | `3t² - 2t³`, a smooth `0`–`1` curve.                                    |
| `math.random(min, max)`                    | A random number between the two bounds, in either order.               |
| `math.random_integer(min, max)`            | A random whole number from the smaller bound to the bigger one, both included, clamped between the bounds: `math.random_integer(1.4, 3.4)` gives `1.4`, `2`, `3` or `3.4`. |
| `math.die_roll(count, low, high)`          | The sum of `count` random numbers between `low` and `high`. `count` drops its fractional part. |
| `math.die_roll_integer(count, low, high)`  | The sum of `count` random whole numbers from `low` to `high`, both included. `count` and the bounds drop their fractional parts. |
| `math.pi`, `math.e`                        | The constants π and e.                                                  |

`math.sign`, `math.copy_sign`, `math.inverse_lerp`, `math.d2r`, `math.r2d` and `math.e` don't exist in Mocha.

:::info
PlayerAnimationLibrary adds the `math.ease_*` easing functions on top of this list; they belong to PAL, not to mochafloats. See [PAL's MoLang page](/pal/molang#easing-functions).
:::

## Results

- Results are 32-bit floats: about 7 significant digits, and whole numbers are exact up to 16,777,216.
- Dividing by zero gives `0`, as in Bedrock.
- Other `NaN`s and infinities stay in the result, as in Bedrock: `math.sqrt(-1)` is `NaN`, `math.ln(0)` is `-Infinity`, and a comparison with `NaN` is false. This holds both interpreted and in [compiled functions](./features/compiling.md). If the value goes somewhere that can't take them, such as a model's transform, turn it into a finite number there.
- Strings, objects and functions evaluate to `0` when a number is needed.

## Differences from Bedrock and Blockbench

Of everything checked against Bedrock, these differences are left on purpose:

- A script ending without `return` gives the value of its last statement: `1; 2;` is `2`, where Bedrock gives `0`. The closing `;` is optional: Bedrock refuses `1; return 2`.
- `math.copy_sign(3, -0)` is `3`, where Bedrock gives `-3`: mochafloats treats `-0` as `0`.
- `math.max`, `math.min` and `math.clamp` pass a `NaN` on, as Java's `Math.max` and `Math.min` do: `math.max(math.sqrt(-1), 5)` is `NaN`, where Bedrock gives `5`.
- mochafloats accepts some expressions that Bedrock refuses: `v.a = v.b = 3`, a literal on the left of `??`, names that don't exist, and `math.e`.

:::note
Blockbench previews animations with [MolangJS](https://github.com/JannisX11/MolangJS), which differs from Bedrock and mochafloats in a few places. In Blockbench:

- `'a' == 'b'` is `1`: strings count as `0`.
- `math.round(-2.5)` is `-2`.
- `math.random_integer(3, 1)` is always `2`.
- `1 +` and `math.abs(1,)` are accepted.

Avoid these in animations if what you see in Blockbench has to match the game exactly.
:::

Earlier versions differ from Bedrock in more places; see [Upgrading to 6.1](./migration/upgrading_to_6_1.md) and [Upgrading to 6.3](./migration/upgrading_to_6_3.md).
