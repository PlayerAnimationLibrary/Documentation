---
sidebar_position: 2
description: "Build single multi-loader and/or multi-version universal JARs with graft.combine(...), smart metadata merging, ShadowJar relocation, and optional Machete optimization."
---

# Universal JARs (`combine`)

Cloche produces one `finalJar` per leaf target (`26.2:fabric`, `26.2:neoforge`, `26.3:fabric`, `26.3:neoforge`, ...).

With `graft.combine(name) { ... }`, you can assemble **any subset of those targets** into a single universal JAR — built around `ShadowJar` — whether you want:

- One **multi-loader JAR per Minecraft version** (`fromVersion("26.3")`),
- One **multi-version JAR per loader** (`fromLoader("fabric")`),
- Or one **universal JAR covering all versions and all loaders** (`fromAllTargets()` / `fromVersions("26.2", "26.3")`).

## Basic example

```kotlin title="minecraft/build.gradle.kts"
val shadowBundle by configurations.creating {
    isTransitive = false
}

dependencies {
    shadowBundle(project(":core"))
}

graft {
    // ... targets ...

    combine("merged") {
        fromAllTargets()
        bundle(shadowBundle)
        archiveBaseName = "MyMod-universal"

        fabricDepends(
            "minecraft" to ">=26.1 <=26.3",
            "fabricloader" to ">=0.19.5",
        )
        neoforgeDepends(
            "minecraft" to "[26.1,26.4)",
            "neoforge" to "[26.1.2.15,)",
        )

        shadow {
            relocate("com.example.shaded", "org.mymod.shaded")
        }
    }
}
```

In Groovy DSL, `fabricDepends` and `neoforgeDepends` accept named map arguments:

```groovy
fabricDepends(minecraft: ">=26.1 <=26.3", fabricloader: ">=0.19.5")
neoforgeDepends(minecraft: "[26.1,26.4)", neoforge: "[26.1.2.15,)")
```

## Selecting targets

You can register as many `combine("...")` blocks as you want in one project. Each block selects its input targets via one or more selectors:

| Method | Targets selected |
|--------|------------------|
| `fromVersion("26.3")` | All leaf targets registered under Minecraft `26.3` (e.g. `26.3:fabric` + `26.3:neoforge`). |
| `fromVersions("26.2", "26.3")` | All leaf targets across the listed Minecraft versions. |
| `fromLoader("fabric")` | All leaf targets for that loader across all registered versions. |
| `fromAllTargets()` | Every registered leaf target across all versions and loaders. |
| `from(targetA, targetB)` | Explicit Cloche `MinecraftTarget` instances. |

Use `bundle(configuration)` to embed additional non-Minecraft Gradle configurations (such as a shared `:core` subproject) into the `ShadowJar`.

## The 3-stage combine pipeline

For `combine("merged")`, Graft registers and wires three tasks (plus an optional fourth when Machete is applied):

1. **`validateMergedClasses` (`GraftValidateClassesTask`)** — Runs *before* packaging. Inspects every `.class` file across all selected targets using ASM and validates all `*.mixins.json` configs. Fails the build if incompatible bytecode or conflicting same-name mixin configs are detected (see [Validation & SPI](./validation-and-spi.md)).
2. **`mergeMergedMetadata` (`GraftMergeMetadataTask`)** — Produces clean, deduplicated metadata files in `build/graft/merged/merged-metadata/`:
   - **Merged Mixin Config & Auto `GraftMixinPlugin`** (`mergeMixinConfigs = true`, `autoMixinPlugin = true`):
     - Merges all compatible `*.mixins.json` files (without a custom `"plugin"` or `"refmap"`, sharing a common `package` prefix) into a single `<modId>.mixins.json`, while preserving any custom-`"plugin"` config untouched.
     - Automatically generates a minimal `org.redlance.graft.generated.<modId>.GraftMixinPlugin` bytecode class with direct `if` branches in `shouldApplyMixin(...)` checking compile-time class resource paths via `GraftMixinPlugin.class.getClassLoader().getResource(path) != null` — zero ASM at runtime, zero streams opened, zero loader API calls, and server-safe marker selection for non-client mixins.
     - Writes a human-readable rule report to `build/graft/merged/mixin-rules-report.txt`.
   - **`fabric.mod.json`**: Updates `mixins` to the merged config list; unions `jars` (Jar-in-Jar) and `entrypoints` across all selected Fabric JARs; applies `fabricDepends(...)` overrides; sets `accessWidener`.
   - **`META-INF/neoforge.mods.toml`**: Updates `[[mixins]]` to the merged config list; unions `[[accessTransformers]]` across all selected NeoForge JARs; rewrites matching `versionRange` entries under `[[dependencies.<modId>]]` using `neoforgeDepends(...)`.
   - **`META-INF/jarjar/metadata.json`**: Unions NeoForge Jar-in-Jar entries and rewrites their paths from `META-INF/jarjar/` to `META-INF/jars/` so Fabric and NeoForge share a single copy of each embedded library JAR inside `META-INF/jars/` instead of shipping every JiJ dependency twice!
   - **`META-INF/services/**`**: Merges and deduplicates Java `ServiceLoader` provider files across all target JARs and `bundle(...)` JARs.
   - **Access Wideners / ClassTweakers & `META-INF/accesstransformer.cfg`**: Deduplicates rules line-by-line across versions while preserving the header.
3. **`shadowJarMerged` (`ShadowJar`)** — Copies the merged metadata directory first, overlays all target JARs (excluding unmerged raw metadata files) and `bundle(...)` configurations, relocates `META-INF/jarjar/*.jar` into `META-INF/jars/`, and runs your `shadow { ... }` configuration.
4. **`optimizeJarMerged` (optional, via Machete)** — Automatically registered when `org.redlance.dima_dencep.gradle.machete` is applied (see below).

By default (`attachToAssemble = true`), the final task is wired into `assemble` (and therefore `build`).

## `CombinedJarHandle`

`graft.combine("merged") { ... }` returns a `CombinedJarHandle` (also retrievable later with `graft.combined("merged")`), useful for publishing or Modrinth/CurseForge upload plugins:

```kotlin
val merged = graft.combine("merged") {
    fromAllTargets()
}

modrinth {
    uploadFile.set(merged.output) // Points to optimized JAR if Machete is active, else ShadowJar
}
```

Available properties on `CombinedJarHandle`:

- `name: String`
- `validateTask: TaskProvider<GraftValidateClassesTask>`
- `mergeMetadataTask: TaskProvider<GraftMergeMetadataTask>`
- `shadowTask: TaskProvider<ShadowJar>`
- `output: Provider<RegularFile>`
- `publication: NamedDomainObjectProvider<MavenPublication>?` (set by `publish(...)`, otherwise `null`)

## Publishing the combined JAR to Maven

`publish(artifactId)` publishes the combined JAR as its own Maven publication, named after the `combine` block, so that consumers can depend on the universal JAR directly:

```groovy title="build.gradle"
graft {
    combine("merged") {
        fromAllTargets()
        archiveBaseName = "MyModMerged"

        publish("MyModMerged") {
            pom {
                description = "My mod for every supported loader and Minecraft version"
            }
        }
    }
}

publishing {
    repositories {
        maven { url = "https://repo.example.org/releases" }
    }
}
```

The publication carries:

- the combined JAR (the Machete-optimized one when Machete is applied), without a classifier;
- a `sources` JAR built by `sourcesJar<Name>` from every Cloche common target the selected targets inherit (`src/main`, the loader layers, `shared(...)` layers, version rows and raw `cloche.common(...)` targets) plus the targets themselves, taken in the same order as the combined JAR takes the targets; contents added with `bundle(...)` get no sources;
- no dependencies, since the combined JAR bundles the targets and `bundle(...)` configurations.

The optional `Action<MavenPublication>` configures the publication further (POM, extra artifacts). `publish(...)` applies `maven-publish` if the project hasn't.

:::info Cloche's artifactId rule
Cloche rejects any Maven publication whose `artifactId` differs from `project.name`, because it names the capabilities of `components["java"]` after the project (see [Dependencies, Runs & Publishing](../cloche/dependencies-and-runs.md#publishing-with-gradle-module-metadata)). A combined JAR has no such capabilities, so `publish(...)` sets Cloche's `earth.terrarium.cloche.allow-maven-artifact-id` flag, and Graft enforces the same rule for every other publication of the project and of its Cloche subprojects, which inherit the flag. Cloche still logs one `WARNING: artifactId set for publication '<name>'` line for the combined publication. If your build sets the flag itself, Graft leaves the rule to Cloche.
:::

## Optional Machete optimization

If you apply the [Machete](https://github.com/RedlanceMinecraft/Machete) Gradle plugin (`id("org.redlance.dima_dencep.gradle.machete")`) to the same project, Graft automatically:

- Sets `shadowJar<Name>`'s classifier to `"fat"`.
- Registers `optimizeJar<Name>` (`OptimizeJarsTask`) producing `build/libs/<archiveBaseName>-<version>.jar` with source-file & LVT stripping enabled by default.
- Points `handle.output` and `assemble` at the optimized JAR.

You can customize Machete's settings via `optimize { ... }`, or disable it for a specific combine block with `optimizeEnabled = false`. Machete is strictly optional — if the plugin is not applied, Graft never loads Machete classes (safe in both Kotlin and Groovy DSLs).
