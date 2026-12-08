---
sidebar_position: 3
description: "What changes when you update mochafloats from 6.1 to 6.2: Java 21 for the interpreter, a step limit for untrusted MoLang, and safer reading of network packets."
---

# Upgrading to 6.2

6.2 doesn't remove or change any public API, so code written for 6.1 compiles against it unchanged.

## Java 21 for the interpreter

`lexer`, `parser` and `runtime` are compiled for Java 21, so mods for older Minecraft versions can use them.
`runtime-compiler` still needs Java 24, because the compiler uses the ClassFile API. 6.1 compiled every module for Java 24.

## A step limit for untrusted MoLang

An expression written by someone else, such as an animation received over the network, could keep the interpreter busy forever: a `loop` with a huge count, nested loops, or `math.die_roll` with a huge roll count.
6.2 can stop it:

```java
molang.evaluationLimit(100_000)
        .handleEvaluationLimit(e -> LOGGER.warn("Aborted a MoLang evaluation", e));
```

- Every pass of `loop` and `for_each` and every block that runs is a step, and `math.die_roll` and `math.die_roll_integer` count each roll.
- An evaluation that runs more steps than the limit stops, passes a `MolangEvaluationLimitException` to the handler, and returns `0`.
- The limit applies to each evaluation on its own. The default, `0`, means no limit, so existing code behaves as before.
- It limits the repetition the interpreter drives, not the work done inside a single Java method a binding calls.
- A function of yours that repeats work as many times as its first argument says can count against the limit too: register it with `ObjectValue.setIterationFunction`, or call `ExecutionContext.charge(steps)` from your own `Function`.

PlayerAnimationLibrary sets a limit of 100,000 steps on the engine of every animation controller.

## MoLang that evaluates differently

- `math.min_angle` returns for any angle. 6.1 never returned for an angle so large that adding or subtracting 360 no longer changes the float.
- `math.die_roll` and `math.die_roll_integer` count their rolls in a `long`. In 6.1 a roll count beyond the range of an `int` overflowed into a loop that never ended.

## Network format

- Reading a list whose count is larger than the bytes left in the packet throws an `IndexOutOfBoundsException` at once. 6.1 first allocated room for that many entries, so a forged packet could exhaust the memory.
- The binary format itself is unchanged, so 6.1 and 6.2 can exchange expressions.
