---
sidebar_position: 7
sidebar_label: "Custom models"
description: "Attaching custom 3D cuboid models, embedded PNG/JPEG XL textures, and vanilla item or block models to animation bones."
---

# Custom bone models

An entry in an animation's `model` section does not have to be a pivot-only bone — it can carry its own 3D geometry, an embedded texture, or a reference to an existing Minecraft model, item, or block.
PAL bakes and renders these models on the avatar automatically whenever the animation plays, with no extra Java code required.

:::tip
To attach an existing `.json` or `.bbmodel` model to an animation without writing `elements` and `texture` by hand, use the [Custom Bone Models Editor](/cbm-editor).
:::

## Defining a custom model in JSON

Each entry inside `model` accepts up to four fields:

| Field      | Type              | Required | Description                                                                                             |
|------------|-------------------|----------|---------------------------------------------------------------------------------------------------------|
| `pivot`    | `[x, y, z]`       | No       | Pivot point in pixels (Blockbench axes). Defaults to `[0, 0, 0]`.                                       |
| `elements` | array of cuboids  | No       | Minecraft cuboid model elements (`from`, `to`, `faces`, `rotation`, `shade_direction_override`, `light_emission`). |
| `texture`  | base64 string     | No       | Embedded **PNG** or **JPEG XL** image used to texture the bone's model.                                 |
| `parent`   | resource location | No       | A Minecraft item, block, or model ID (e.g. `"minecraft:trident"`, `"minecraft:block/cross"`, `"item/diamond_sword"`). |

A bone is rendered as a model whenever `elements` (non-empty) or `parent` is present (`CustomModelBone.hasModelData()`).
A bone with only `pivot` behaves as an invisible pivot bone — see [Bones](./bones.md) and [Custom bones](./custom_bones.md).

### Custom geometry with an embedded texture

```json5
{
    "format_version": "1.8.0",
    "model": {
        "flower": {
            "pivot": [0, 32, 0],
            "texture": "<base64-encoded PNG or JPEG XL>",
            "elements": [
                {
                    "from": [4, 32, 8],
                    "to": [12, 44, 8],
                    "faces": {
                        "north": { "uv": [0, 4, 8, 16], "texture": "#texture" },
                        "south": { "uv": [0, 4, 8, 16], "texture": "#texture" }
                    }
                },
                {
                    "from": [8, 32, 4],
                    "to": [8, 44, 12],
                    "faces": {
                        "east": { "uv": [0, 4, 8, 16], "texture": "#texture" },
                        "west": { "uv": [0, 4, 8, 16], "texture": "#texture" }
                    }
                }
            ]
        }
    },
    "parents": {
        "flower": "head"
    },
    "animations": {
        "head_flower": {
            "loop": "hold_on_last_frame",
            "animation_length": 1.1,
            "bones": {
                "flower": {
                    "scale": {
                        "0.0": { "vector": [0, 0, 0] },
                        "0.6": { "vector": [0.35, 1.15, 0.35], "easing": "easeOutCubic" },
                        "1.1": { "vector": [1, 1, 1], "easing": "easeOutBack" }
                    }
                }
            }
        }
    }
}
```

Unlike vanilla block models, custom bone `elements` are **not restricted to `[-16, 32]` coordinates** — elements can span the entire player.

Supported element properties (preserved through binary serialization):

- **Element**: `from`, `to`, `faces`, `rotation`, `shade_direction_override` (`down`/`up`/`north`/`south`/`west`/`east`), `light_emission` (`0`–`15`).
- **Face**: `texture`, `uv` (`[minU, minV, maxU, maxV]`), `cullface`, `tintindex`, `rotation`.
- **Rotation**: `origin`, `rescale`, and either single-axis (`axis` + `angle`) or Euler (`x`, `y`, `z`).

### Referencing vanilla or modded models with `parent`

Instead of embedding geometry and textures, you can point `parent` at an existing item, block, or model ID:

```json5
{
    "format_version": "1.8.0",
    "model": {
        "trident": {
            "pivot": [-8, -12, -8],
            "parent": "minecraft:trident"
        }
    },
    "parents": {
        "trident": "right_item"
    },
    "animations": {
        "trident_spin": {
            "loop": true,
            "animation_length": 2.0,
            "bones": {
                "trident": {
                    "position": { "vector": [-14, 24, 6] },
                    "rotation": { "vector": [90, 0, 0] },
                    "scale": {
                        "vector": [
                            "q.is_item_equipped('right_hand') ? 0 : 1",
                            "q.is_item_equipped('right_hand') ? 0 : 1",
                            "q.is_item_equipped('right_hand') ? 0 : 1"
                        ]
                    }
                }
            }
        }
    }
}
```

How `parent` is resolved depends on what else the bone defines:

1. **Parent only (`elements` and `texture` omitted)**:
   - PAL checks the item model registry first (e.g. `"minecraft:trident"`, `"minecraft:diamond_sword"`).
   - If no item model exists under that ID, it checks the block registry and renders the block's default state (e.g. `"minecraft:carved_pumpkin"`).
   - Otherwise it loads `models/<path>.json` from the active resource packs (e.g. `"minecraft:block/cross"`, `"minecraft:block/carved_pumpkin"`).
2. **Parent combined with `texture` and/or `elements`**:
   - PAL loads the parent chain from resource packs (including `minecraft:builtin/generated`).
   - Your `elements` replace the parent's geometry if provided; otherwise the parent's geometry is used.
   - Your `texture` overrides the model's texture slots (and is bound to `layer0` for `builtin/generated` extruded item sprites).

:::note
`parent` must be a valid lowercase resource location matching `([a-z0-9_.-]+:)?[a-z0-9/._-]+`.
Parent models and atlas-backed textures automatically re-bake after a resource pack reload (`F3+T`).
:::

## Parenting, visibility and first person

- **Parent chains**: Put the bone in `parents` to attach it to a vanilla bone (`head`, `torso`, `right_arm`, `right_item`, etc.) or another custom bone. Drawn bones attach directly to their nearest vanilla ancestor's `ModelPart` (`baseParent`) and compose any intermediate custom bones on top, so vanilla animations (head look, arm swing, held items) apply naturally.
- **Hiding a prop**: Scaling any two axes down to `0` (for example with a [MoLang](../molang.md) expression like `q.is_item_equipped('right_hand') ? 0 : 1`) skips submitting the model cleanly without degenerate normal artifacts.
- **Modifiers**: Custom bone models are collected through `IAnimation.collectModels`, so modifiers on the layer (such as `MirrorModifier` or `AdjustmentModifier`) apply to them automatically.
- **First person**: In `FirstPersonMode.THIRD_PERSON_MODEL`, custom bone models follow [`FirstPersonConfiguration`](./first_person.md#configuration) based on their `baseParent` — only models attached to `right_arm`, `left_arm`, `right_item`, or `left_item` render when the corresponding flag is enabled. Models on `head`, `torso`, legs, or unparented bones stay hidden in first person.

## Textures, limits and networking

- **Formats**: Animation JSON accepts base64-encoded **PNG** or **JPEG XL** images in `texture`.
- **Pixel budget**: The combined pixel count of all bone textures in one animation cannot exceed **4,194,304 pixels** (`2048×2048`, defined by `NetworkUtils.MAX_TEXTURE_PIXELS`).
- **Binary format**: Custom bone models (`texture`, `elements`, `parent`) are serialized starting in **AnimationBinary v7**.
  - Locally loaded textures are decoded once into direct memory (`AnimationImage`) and lazily re-encoded as lossless JPEG XL on first network send.
  - Textures received over the network are validated and forwarded byte-for-byte in their original format (PNG or lossless JPEG XL).
  - Writing to binary versions older than v7 strips model data and writes only the bone's `pivot`.

## Java API

If you build animations or inspect models programmatically:

| Class | Module | Role |
|-------|--------|------|
| `CustomModelBone` | `core` | Immutable record `(Vec3f pivot, @Nullable AnimationImage texture, @Nullable JsonArray elements, @Nullable String parent)` with `hasModelData()`, `texturePixels()`, and `isValidResourceLocation(String)`. |
| `AnimationImage` | `core` | Decoded RGBA image in direct memory. Created via `AnimationImage.decode(byte[] / ByteBuffer / InputStream, maxPixels)`. Exposes `width()`, `height()`, `pixels()` (read-only view), and `network()`. |
| `CustomBone` | `core` | Runtime bone (`extends PlayerAnimBone implements Closeable`) created by `AnimationController` for every entry in `model`. Exposes `getPivot()`, `getData()`, `getBaseParent()`, and `close()`. |
| `BoneModel` | `minecraft` | Client renderable model (`submit(...)`, `close()`), loaded with `BoneModel.load(boneName, data)`. Backed by item models, block models, or baked cuboid models. |
| `MinecraftCustomBone` | `minecraft` | Client `CustomBone` subclass holding a `BoneModel`, automatically closed when the animation finishes or is replaced. |
| `AnimationImageTexture` | `minecraft` | Uploads an `AnimationImage` to a GPU `AbstractTexture` via `AnimationImageTexture.create(label, image)` without copying or taking ownership of the image's native memory. |

:::warning
`AnimationImageTexture` does not own the native pixel buffer of `AnimationImage` — closing the texture frees only the GPU texture, and the `AnimationImage` pixels remain valid for as long as the `AnimationImage` is reachable.
:::
