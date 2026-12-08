---
sidebar_position: 4
description: "MoLang in PAL: syntax, built-in queries and variables, math functions and how to register your own queries."
---

# MoLang

:::info
If you are unfamiliar with what MoLang is and want to use it to create an animation, refer to the [MoLang page in the Emotecraft wiki](/emotecraft/creatingemotes/molang).
:::

PAL evaluates MoLang with [mochafloats](/mochafloats/intro), our fork of [Mocha](https://github.com/unnamed/mocha) that computes with floats instead of doubles and fixes bugs Mocha still has — see [Why mochafloats?](/mochafloats/why_mochafloats).
It follows Bedrock MoLang and was checked against Bedrock itself: every math function is there, and so are most of the queries and variables that make sense for a player — [here is the full documentation for Bedrock MoLang](https://bedrock.dev/docs/stable/Molang).

MoLang lets you compute a keyframe value while the animation plays instead of baking it into keyframes, so you can react to the player's state or build motion that never repeats itself.

Every animation controller creates its own MoLang engine, so `variable`/`v` values live as long as the controller and are shared between all animations it plays, but never leak into another player's controller.

## Where you can use MoLang

MoLang expressions are written as **strings** inside the keyframe vectors of Blockbench/Bedrock format animations:

```json5
{
    "format_version": "1.8.0",
    "animations": {
        "molang_test": {
            "animation_length": 5,
            "bones": {
                "body": {
                    "rotation": {
                        "vector": [0, "math.sin(q.anim_time * 50) * 45", 0]
                    }
                },
                "right_arm": {
                    "position": {
                        "vector": [0, "q.is_on_fire ? 5 : 0", 0]
                    }
                }
            }
        }
    }
}
```

Each of the three components of a `vector` can be either a number or a MoLang string, and it is re-evaluated every frame.

:::warning
The PlayerAnimator/Emotecraft JSON format (the one with an `emote` object instead of `animations`) reads keyframe values as plain numbers — MoLang is **not** supported there.
:::

:::note
Rotation and bend values are written in **degrees**, exactly like plain numeric keyframes — PAL converts the result of the expression to radians for you.
Positions and scales are used as-is.
:::

## Syntax

Everything in MoLang evaluates to a number; booleans are just `1` and `0`.

| Scope           | Alias | Description                                                                              |
|-----------------|-------|------------------------------------------------------------------------------------------|
| `query`         | `q`   | Read-only values provided by PAL and by mods. See [Built-in queries](#built-in-queries).  |
| `variable`      | `v`   | Your own values, kept for the lifetime of the animation controller, and the values PAL sets for the player, such as `v.attack_time`. See [Variables](#variables). |
| `context`       | `c`   | Read-only values about the frame being animated. See [Context](#context).                 |
| `temp`          | `t`   | Your own values, discarded after the expression finishes.                                 |
| `math`          | —     | Math functions and constants. See [Math functions](#math-functions).                      |

Names are case-insensitive, and both the full name and the alias always point at the same thing.
An assignment creates the structs on its path, so `v.pos.x = 5` works without setting `v.pos` first.

Supported operators: `+` `-` `*` `/`, `!` `&&` `||`, `<` `<=` `>` `>=` `==` `!=`, `=` (assignment), `? :` (ternary), `??` (null coalescing), `->` (arrow), `.` (member access), `[]` (array access), `()`, `{}`, `,`, `;`.
The keywords `true`, `false`, `return`, `break` and `continue` are supported, as well as the `loop(count, expression)` and `for_each(variable, array, expression)` functions.
mochafloats' [MoLang support](/mochafloats/language) page lists exactly what the language accepts and how it evaluates.

:::note
There is no `%` operator — use `math.mod(a, b)` instead.
:::

End a multi-statement expression with a `return`. Without one PAL uses the value of the last statement, while Bedrock gives `0`:

```json5
"vector": [0, "v.angle = q.anim_time * 20; return math.sin(v.angle) * 45;", 0]
```

Dividing by zero gives `0`. Other invalid math gives `NaN` or an infinity, as in Bedrock — `math.sqrt(-1)` is `NaN` and `math.ln(0)` is `-Infinity` — and it carries through the rest of the expression.
When the result of a keyframe is `NaN` or infinite, PAL uses `0` for that bone.

An expression that runs more than 100,000 steps — passes of `loop` and `for_each`, blocks, rolls of `math.die_roll` — is stopped and gives `0`, with a warning in the log, so an animation received from another player can't freeze the game.

## Built-in queries

Every query returning a yes/no answer evaluates to `1` or `0`.
Queries that take arguments can also be read without parentheses, with every argument missing: `q.is_item_equipped` checks the main hand.

These are available on every controller, even outside Minecraft:

| Query                          | Description                                                                          |
|--------------------------------|---------------------------------------------------------------------------------------|
| `anim_time`                    | Time in **seconds** since the current animation started.                              |
| `controller_speed`             | The current animation speed of the controller.                                        |
| `frame_alpha`                  | The partial tick of the frame being rendered (`0.0`–`1.0`).                           |
| `is_moving`                    | Whether the animation data considers the avatar to be moving.                         |
| `all_animations_finished`      | Whether the current animation has played to its end at least once, whether it then loops, holds its last frame or stops. Starting an animation resets it. |
| `any_animation_finished`       | The same: a controller plays one animation at a time.                                 |
| `all(value, a, b, ...)`        | Whether every argument after the first equals the first. Needs at least three arguments, otherwise `0`. |
| `any(value, a, b, ...)`        | Whether any argument after the first equals the first. Needs at least three arguments, otherwise `0`. |
| `approx_eq(a, b, ...)`         | Whether every argument is within `0.0000001` of the first.                            |
| `in_range(value, min, max)`    | Whether `value` lies between `min` and `max`, both included. `0` when `min` is above `max`. |
| `count(...)`                   | How many arguments it was given.                                                      |

The rest are registered by PAL itself and read from the **avatar** — the player (or mannequin) the controller is animating.

Arguments that pick something use these values:

- **Axis**: `0` x, `1` y, `2` z.
- **Hand**: `'main_hand'` or `'slot.weapon.mainhand'` or `0`, `'off_hand'` or `'slot.weapon.offhand'` or `1`, `'right_hand'`, `'left_hand'`. Without one, the main hand.
- **Slot**: `'slot.weapon.mainhand'`, `'slot.weapon.offhand'`, `'slot.armor.head'`, `'slot.armor.chest'`, `'slot.armor.legs'`, `'slot.armor.feet'`, `'slot.armor.body'`, or `'slot.hotbar'` followed by the hotbar index. The client only knows the local player's hotbar.
- **Armor slot index**: `0` head, `1` chest, `2` legs, `3` feet, `4` body.
- Items, biomes, entity types and tags are namespaced ids: `'minecraft:bow'`, `'minecraft:plains'`, `'minecraft:boat'`, `'minecraft:swords'`.

### Time and world

| Query                                      | Description                                                                         |
|--------------------------------------------|--------------------------------------------------------------------------------------|
| `day`                                      | The world's day clock in days, counted from midnight as Bedrock counts it, so it goes up by one at midnight. |
| `time_of_day`                              | The time of day from `0.0` to `1.0`, counted from midnight as Bedrock counts it: `0.25` is sunrise, `0.5` noon and `0.75` sunset. |
| `time_stamp`                               | The world's game time in ticks.                                                      |
| `moon_phase`                               | The current moon phase, from `0` (full moon) to `7`.                                 |
| `moon_brightness`                          | How bright the current moon phase is: `1` at full moon, `0` at new moon.             |
| `entity_biome_has_any_identifier(id, ...)` | Whether the avatar stands in one of the given biomes.                                |
| `entity_biome_has_any_tags(tag, ...)`      | Whether the biome the avatar stands in has any of the given biome tags.              |
| `entity_biome_has_all_tags(tag, ...)`      | Whether the biome the avatar stands in has all of the given biome tags.              |

### Position and movement

| Query                                       | Description                                                                     |
|---------------------------------------------|----------------------------------------------------------------------------------|
| `position(axis)`                            | The avatar's position, interpolated with the partial tick. On the y axis, the height of its feet. |
| `position_delta(axis)`                      | The avatar's motion in blocks per tick. Gravity keeps y at about `-0.08` while it stands. |
| `movement_direction(axis)`                  | The direction the avatar moves in, as a vector of length `1`. While it stands, gravity makes it `0, -1, 0`. |
| `ground_speed`                              | How fast the avatar moves, in blocks per second, from how far it moved in the last tick. Moving up or down counts too, as in Bedrock. |
| `vertical_speed`                            | How fast the avatar moves up, in blocks per second; negative while it falls.     |
| `yaw_speed`                                 | How much the avatar's yaw changed in the last tick, in degrees.                  |
| `limb_swing`, `modified_distance_moved`     | The position of the vanilla walk animation at the current partial tick.          |
| `limb_swing_amount`, `modified_move_speed`  | The speed of the vanilla walk animation at the current partial tick.             |
| `swim_amount`                               | How far the avatar is into the swimming pose, from `0` to `1`, interpolated.     |
| `can_fly`                                   | Whether the avatar can fly. Of other players the client only knows the game mode, so for them only creative and spectator mode count. |
| `has_collision`                             | Whether the avatar collides with blocks.                                          |
| `has_gravity`                               | Whether gravity applies to the avatar.                                            |
| `is_on_ground`                              | Whether the avatar is standing on the ground.                                     |
| `is_sprinting`                              | Whether the avatar is sprinting.                                                  |
| `is_swimming`                               | Whether the avatar is swimming.                                                   |
| `is_crawling`                               | Whether the avatar is crawling, as in a gap one block high.                       |
| `is_gliding`                                | Whether the avatar is gliding with an elytra.                                     |
| `is_levitating`                             | Whether the avatar has the Levitation effect.                                     |
| `is_wall_climbing`                          | Whether the avatar is on a climbable block.                                       |

### Rotation

| Query                    | Description                                                                |
|--------------------------|-----------------------------------------------------------------------------|
| `body_x_rotation`        | The avatar's view pitch, interpolated with the partial tick.                |
| `body_y_rotation`        | The avatar's body yaw, interpolated with the partial tick.                  |
| `head_x_rotation`        | The avatar's head pitch, interpolated with the partial tick.                |
| `head_y_rotation`        | The avatar's head yaw, interpolated with the partial tick.                  |
| `cardinal_facing`        | The direction the avatar is facing as a direction id.                       |
| `cardinal_facing_2d`     | Same as `cardinal_facing`, but returns `6` for up and down.                 |
| `cardinal_player_facing` | The direction the avatar is facing as the ordinal of the direction.         |
| `sleep_rotation`         | The Y rotation of the bed the avatar is sleeping in, or `0`.                |

Direction ids are the vanilla ones: `0` down, `1` up, `2` north, `3` south, `4` west, `5` east.

### State

| Query                      | Description                                                                         |
|----------------------------|--------------------------------------------------------------------------------------|
| `health`                   | The avatar's current health.                                                         |
| `max_health`               | The avatar's maximum health.                                                         |
| `hurt_time`                | Ticks left of the hurt animation, counting down between ticks, or `0`.               |
| `invulnerable_ticks`       | Ticks left of invulnerability, counting down between ticks, or `0`.                  |
| `death_ticks`              | Ticks since the death animation started, counting up between ticks, or `0`.          |
| `life_time`                | The avatar's age in seconds, from when it appeared on this client.                   |
| `is_alive`                 | Whether the avatar is alive.                                                         |
| `is_baby`                  | Whether the avatar is a baby.                                                        |
| `is_angry`                 | Whether the avatar is an angry neutral mob.                                          |
| `is_breathing`             | Whether the avatar's air supply is full.                                             |
| `head_is_in_water`         | Whether the avatar's eyes are in water.                                              |
| `is_on_fire`, `is_onfire`  | Whether the avatar is on fire.                                                       |
| `is_fire_immune`           | Whether the avatar's entity type is immune to fire.                                  |
| `is_invisible`             | Whether the avatar is invisible.                                                     |
| `is_silent`                | Whether the avatar is silent.                                                        |
| `is_sleeping`              | Whether the avatar is sleeping.                                                      |
| `is_sneaking`              | Whether the avatar is crouching.                                                     |
| `is_spectator`             | Whether the avatar is in spectator mode.                                             |
| `is_in_water`              | Whether the avatar is in water.                                                      |
| `is_in_lava`               | Whether the avatar is in lava.                                                       |
| `is_in_water_or_rain`      | Whether the avatar is in water or being rained on.                                   |
| `is_in_contact_with_water` | Same as `is_in_water_or_rain`.                                                       |
| `is_name_any(name, ...)`   | Whether the avatar's name is one of the given names.                                 |
| `has_owner`                | Whether the avatar is an ownable entity that has an owner.                           |
| `player_level`             | The player's experience level, or `0` for non-players.                               |
| `get_actor_info_id`        | The avatar's entity network id.                                                      |

### Equipment and items

| Query                                   | Description                                                               |
|-----------------------------------------|----------------------------------------------------------------------------|
| `is_item_equipped(hand)`                | Whether the avatar holds an item in the hand.                              |
| `item_is_charged(hand)`                 | Whether the crossbow in the hand is loaded.                                |
| `is_item_name_any(slot, item, ...)`     | Whether the item in the slot is one of the given items. `''` matches an empty slot. |
| `equipped_item_any_tag(slot, tag, ...)` | Whether the item in the slot has any of the given item tags.               |
| `equipped_item_all_tags(slot, tag, ...)`| Whether the item in the slot has all of the given item tags.               |
| `has_armor_slot(index)`                 | Whether something is worn in the armor slot.                               |
| `armor_damage_slot(index)`              | The damage of the item worn in the armor slot.                             |
| `equipment_count`                       | How many armor slots are filled.                                           |
| `has_head_gear`                         | Whether something is worn in the head slot.                                |
| `is_saddled`                            | Whether the avatar has something in the saddle slot.                       |
| `blocking`                              | Whether the avatar is blocking.                                            |
| `is_using_item`                         | Whether the avatar is using an item.                                       |
| `item_in_use_duration`                  | How long the avatar has been using its item, in seconds, at most the item's full use time. |
| `main_hand_item_use_duration`           | How long the main hand item has been used, in seconds, or `0`.             |
| `main_hand_item_max_duration`           | The full use duration of the main hand item, in ticks.                     |

### Riding

| Query                                     | Description                                                            |
|-------------------------------------------|-------------------------------------------------------------------------|
| `is_riding`                               | Whether the avatar is riding something.                                 |
| `is_riding_any_entity_of_type(type, ...)` | Whether the avatar rides an entity of one of the given types.           |
| `has_rider`                               | Whether something is riding the avatar.                                 |
| `has_player_rider`                        | Whether a player is riding the avatar.                                  |
| `is_leashed`                              | Whether the avatar is leashed.                                          |
| `ride_body_x_rotation`                    | The view pitch of the entity the avatar rides, or `0`.                  |
| `ride_body_y_rotation`                    | The body yaw of the entity the avatar rides, or `0`.                    |
| `ride_head_x_rotation`                    | The head pitch of the entity the avatar rides, or `0` if it isn't a living entity. |
| `ride_head_y_rotation`                    | The head yaw of the entity the avatar rides, or `0` if it isn't a living entity.   |
| `rider_body_x_rotation(index)`            | The view pitch of the passenger with that index, the first one without it, or `0`. |
| `rider_body_y_rotation(index)`            | The body yaw of that passenger, or `0`.                                 |
| `rider_head_x_rotation(index)`            | The head pitch of that passenger, or `0`.                               |
| `rider_head_y_rotation(index)`            | The head yaw of that passenger, or `0`.                                 |

### Camera and rendering

| Query                                        | Description                                                                 |
|----------------------------------------------|------------------------------------------------------------------------------|
| `distance_from_camera`                       | Distance in blocks between the camera and the avatar, interpolated with the partial tick. |
| `camera_distance_range_lerp(from, to)`       | From `0` at the first distance to `1` at the second, clamped outside them. The order counts: `(10, 20)` goes from `0` near the camera to `1` far from it, `(20, 10)` the other way round. |
| `lod_index(distance, ...)`                   | How many of the given distances, nearest first, the avatar is at or beyond.  |
| `camera_rotation(axis)`                      | The camera's pitch (`0`) or yaw (`1`), in degrees.                           |
| `is_first_person`                            | Whether the avatar is the local player and the camera is in first person. See also [`v.is_first_person`](#variables). |
| `is_local_player`                            | Whether the avatar is the local player.                                      |
| `has_cape`                                   | Whether the avatar's skin has a cape.                                        |
| `scale`, `model_scale`                       | The avatar's scale.                                                          |
| `actor_count`                                | How many entities the client is currently rendering.                         |
| `client_max_render_distance`                 | The client's render distance setting, in chunks.                             |
| `delta_time`                                 | How long the last frame took, in seconds, at the normal tick rate.           |

## Variables

PAL sets these on `variable`/`v` for the avatar, as Bedrock's engine does for a player; Bedrock's own player animations read them.
Each is computed when an expression reads it.

| Variable                 | Description                                                                         |
|--------------------------|--------------------------------------------------------------------------------------|
| `v.attack_time`          | How far the arm swing has got, from `0` to `1`, interpolated with the partial tick.  |
| `v.is_first_person`      | Whether the frame being drawn is the first-person view of the arms. See [First person](./features/first_person.md). |
| `v.player_x_rotation`    | The avatar's view pitch, interpolated with the partial tick.                         |
| `v.swim_amount`          | How far the avatar is into the swimming pose, from `0` to `1`, interpolated.         |
| `v.gliding_speed_value`  | `1`, or while gliding, the cube of the avatar's squared speed divided by `0.2`, at least `1`. Bedrock's player divides its limb swing by it. |
| `v.is_holding_left`      | Whether the avatar's left hand holds an item.                                        |
| `v.is_holding_right`     | Whether the avatar's right hand holds an item.                                       |
| `v.is_brandishing_spear` | Whether the avatar is aiming a trident.                                              |
| `v.is_holding_spyglass`  | Whether the avatar is looking through a spyglass.                                    |
| `v.is_tooting_goat_horn` | Whether the avatar is blowing a goat horn.                                           |
| `v.is_using_brush`       | Whether the avatar is using a brush.                                                 |

:::warning
`variable` is also where your expressions keep their own values, so an expression can assign to one of these names.
The assigned value then replaces PAL's for the rest of the controller's life, in every animation it plays.
:::

`q.is_first_person` and `v.is_first_person` answer different questions: the query whether the camera is in first person, the variable whether this frame draws the first-person arms.

## Context

`context`/`c` holds values about the frame being animated. Expressions can read them but not change them.

| Context             | Description                                    |
|---------------------|------------------------------------------------|
| `c.is_first_person` | The same as `v.is_first_person`.               |

## Math functions

All the standard MoLang math functions are available.

:::note
`math.sin` and `math.cos` take **degrees**, and `math.asin`, `math.acos`, `math.atan` and `math.atan2` return **degrees**.
:::

| Function                          | Description                                                                     |
|-----------------------------------|----------------------------------------------------------------------------------|
| `math.abs(value)`                 | Absolute value.                                                                  |
| `math.acos(value)`                | Arc cosine, in degrees.                                                          |
| `math.asin(value)`                | Arc sine, in degrees.                                                            |
| `math.atan(value)`                | Arc tangent, in degrees.                                                         |
| `math.atan2(y, x)`                | Arc tangent of `y/x`, in degrees.                                                |
| `math.ceil(value)`                | Rounds up.                                                                       |
| `math.clamp(value, min, max)`     | Clamps the value between `min` and `max`. If `min` is above `max`, the result is `max`. |
| `math.copy_sign(value, sign)`     | The magnitude of `value` with the sign of `sign`.                                |
| `math.cos(degrees)`               | Cosine of an angle in degrees.                                                   |
| `math.sin(degrees)`               | Sine of an angle in degrees.                                                     |
| `math.d2r(degrees)`               | Converts degrees to radians.                                                     |
| `math.r2d(radians)`               | Converts radians to degrees.                                                     |
| `math.die_roll(num, low, high)`   | Sum of `num` random rolls between `low` and `high`. `num` drops its fractional part. |
| `math.die_roll_integer(num, low, high)` | Same, but with whole numbers.                                              |
| `math.exp(value)`                 | `e` raised to the given power.                                                   |
| `math.ln(value)`                  | Natural logarithm.                                                               |
| `math.floor(value)`               | Rounds down.                                                                     |
| `math.round(value)`               | Rounds to the nearest whole number.                                              |
| `math.trunc(value)`               | Drops the fractional part.                                                       |
| `math.hermite_blend(t)`           | `3t² - 2t³`, a smooth 0→1 curve.                                                 |
| `math.inverse_lerp(start, end, value)` | Where `value` sits between `start` and `end`, as `0.0`–`1.0`.               |
| `math.lerp(start, end, t)`        | Interpolates between `start` and `end`.                                          |
| `math.lerprotate(start, end, t)`  | Interpolates between two angles in degrees, taking the shortest way around.       |
| `math.min_angle(degrees)`         | Wraps an angle into `-180` up to, but not including, `180`.                      |
| `math.max(a, b)`                  | The bigger of the two values.                                                    |
| `math.min(a, b)`                  | The smaller of the two values.                                                   |
| `math.mod(a, b)`                  | Remainder of `a / b`.                                                            |
| `math.pow(a, b)`                  | `a` raised to the power of `b`.                                                  |
| `math.sqrt(value)`                | Square root.                                                                     |
| `math.random(min, max)`           | Random value between `min` and `max`.                                            |
| `math.random_integer(min, max)`   | Random whole number between `min` and `max`, both included, clamped between them: `math.random_integer(1.4, 3.4)` gives `1.4`, `2`, `3` or `3.4`. |
| `math.sign(value)`                | `-1` for a negative value, `1` for zero or a positive one.                       |
| `math.pi`                         | The constant π.                                                                  |
| `math.e`                          | The constant e.                                                                  |

### Easing functions

On top of the standard functions, PAL exposes every easing type as `math.ease_*(start, end, t)`, where `t` goes from `0.0` to `1.0`:

```json5
"vector": [0, "math.ease_out_bounce(0, 90, q.anim_time / 2)", 0]
```

All of them exist in `ease_in_`, `ease_out_` and `ease_in_out_` flavours:

| Family                                                    | Functions                                                                 |
|-----------------------------------------------------------|---------------------------------------------------------------------------|
| Sine                                                      | `math.ease_in_sine`, `math.ease_out_sine`, `math.ease_in_out_sine`         |
| Quadratic                                                 | `math.ease_in_quad`, `math.ease_out_quad`, `math.ease_in_out_quad`         |
| Cubic                                                     | `math.ease_in_cubic`, `math.ease_out_cubic`, `math.ease_in_out_cubic`      |
| Quartic                                                   | `math.ease_in_quart`, `math.ease_out_quart`, `math.ease_in_out_quart`      |
| Quintic                                                   | `math.ease_in_quint`, `math.ease_out_quint`, `math.ease_in_out_quint`      |
| Exponential                                               | `math.ease_in_expo`, `math.ease_out_expo`, `math.ease_in_out_expo`         |
| Circular                                                  | `math.ease_in_circ`, `math.ease_out_circ`, `math.ease_in_out_circ`         |
| Back                                                      | `math.ease_in_back`, `math.ease_out_back`, `math.ease_in_out_back`         |
| Elastic                                                   | `math.ease_in_elastic`, `math.ease_out_elastic`, `math.ease_in_out_elastic` |
| Bounce                                                    | `math.ease_in_bounce`, `math.ease_out_bounce`, `math.ease_in_out_bounce`   |

See [Easings.net](https://easings.net/) for what each of them looks like.

## Registering your own queries

Mods can add their own queries and variables through the MoLang event.
It fires once for every animation controller that is created, and gives you the controller, the engine, the query binding and the variable binding.

On Fabric and in Architectury common code:

```java
MolangEvent.MOLANG_EVENT.register((controller, engine, queryBinding, variableBinding) -> {
    if (!(controller instanceof PlayerAnimationController)) return;

    AvatarQueries queries = new AvatarQueries(queryBinding);
    queries.setNumber("mymod_hand_distance", avatar -> getHandDistance(avatar));
    queries.setBool("mymod_is_aiming", avatar -> ...);
});
```

On NeoForge, listen for `com.zigythebird.playeranim.neoforge.event.MolangEvent` on the NeoForge event bus instead:

```java
@SubscribeEvent
public static void onMolang(MolangEvent event) {
    if (!(event.getAnimationController() instanceof PlayerAnimationController)) return;

    AvatarQueries queries = new AvatarQueries(event.getQueryBinding());
    queries.setNumber("mymod_hand_distance", avatar -> getHandDistance(avatar));
    queries.setBool("mymod_is_aiming", avatar -> ...);
}
```

`AvatarQueries` passes your lambda the avatar the controller animates, every time the query is read, so it always sees the current state:

| Setter                                                  | Sets                                                                          |
|---------------------------------------------------------|--------------------------------------------------------------------------------|
| `setNumber(name, avatar -> ...)`                        | A number, as `q.health`.                                                       |
| `setBool(name, avatar -> ...)`                          | A yes/no answer, as `q.is_on_ground`.                                          |
| `setInterpolated(name, (avatar, partialTick) -> ...)`   | A number that moves between game ticks, read at the partial tick of the frame being rendered, as `q.head_x_rotation`. |

Each of them also takes a lambda that receives the query's arguments: `(avatar, args) -> ...`, or `(avatar, args, partialTick) -> ...` for `setInterpolated`.
`args.next().eval()` evaluates the next argument, and a missing one evaluates to `0`, so the query still works when it's read without parentheses.
`QueryArguments` reads the arguments that follow, such as a list of ids:

```java
// q.mymod_holds('minecraft:bow', 'minecraft:crossbow')
queries.setBool("mymod_holds", (avatar, args) ->
        QueryArguments.anyString(args, QueryArguments.asId(avatar.getMainHandItem().typeHolder()::is)));
```

A query that doesn't need the avatar can go straight on the binding, for every controller: `queryBinding.setNumber("mymod_layer_weight", controller -> ...)` receives the `AnimationController`.

To set a variable instead, use the variable binding the same way: `new AvatarQueries(variableBinding).setNumber("mymod_charge", ...)` is read as `v.mymod_charge`.
An expression can assign to it, which replaces your value for the rest of the controller's life.

:::danger
**Query names must not contain dots.**
A dot is the member access operator, so `q.mymod.hand_distance` is read as "the `hand_distance` property of the `mymod` property of `query`".
`query` has no `mymod` property, so the expression silently evaluates to `0`, your lambda is never called, and nothing is logged.
Use underscores instead — `mymod_hand_distance` — and read it as `q.mymod_hand_distance`.
:::

:::warning
The event fires for **every** controller of every player, including the ones registered by other mods.
`AvatarQueries` only works on the bindings of a `PlayerAnimationController`, so check the controller first, and, if the query only makes sense for your own layer, that it is yours.
The controller is still being constructed while the event runs, so don't read its avatar there: read it in the lambda.
Queries can only be added while the event is running — the query binding is made read-only right after, and the setters then return `false`. The variable binding stays writable.
:::

:::tip
Query names are case-insensitive, and registering a name that already exists **overwrites** it, so prefix your queries with your mod id to avoid breaking the built-in ones or another mod's.
:::
