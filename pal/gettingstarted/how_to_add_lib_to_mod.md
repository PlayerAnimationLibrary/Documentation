---
sidebar_position: 1
sidebar_label: "Adding the library"
description: "How to add PlayerAnimationLibrary to your Gradle project."
---

import MavenVersion from '@site/src/components/MavenVersion';

# How to add the library to your mod's project

## Versions

Pick the PAL version that matches the Minecraft version you are targeting (the latest versions are fetched automatically):

| Minecraft Version | PAL Version                                         | Artifact                                   | Status      |
|-------------------|-----------------------------------------------------|--------------------------------------------|-------------|
| 26.1 – 26.3       | <MavenVersion mcVersion="26.x" artifact="cloche" /> | `PlayerAnimationLib` (Cloche multi-target) | Supported   |
| 1.21.11           | <MavenVersion mcVersion="1.21.11" />                | `PlayerAnimationLib*` (Legacy)             | Supported   |
| 1.21.9 – 1.21.10  | <MavenVersion mcVersion="1.21.9" />                 | `PlayerAnimationLib*` (Legacy)             | Unsupported |
| 1.21.8            | <MavenVersion mcVersion="1.21.8" />                 | `PlayerAnimationLib*` (Legacy)             | Unsupported |
| 1.21.7            | <MavenVersion mcVersion="1.21.7" />                 | `PlayerAnimationLib*` (Legacy)             | Unsupported |
| 1.21.1            | <MavenVersion mcVersion="1.21.1" />                 | `PlayerAnimationLib*` (Legacy)             | Supported   |

:::info Unified 26.x publication
Starting with the `+mc.26.x` releases, PAL publishes a single multi-target [Cloche](/graft/intro) artifact (`com.zigythebird.playeranim:PlayerAnimationLib`) with Gradle Module Metadata variants for `common` as well as `fabric` and `neoforge` across Minecraft `26.1`, `26.2`, and `26.3`.
:::

## Gradle properties

`gradle.properties`:

```properties
pal_version = <latest version from the table above>
```

## Maven repository

`build.gradle` / `build.gradle.kts`:

```gradle
repositories {
    mavenCentral()
    maven {
        name = "RedlanceMinecraft"
        url = uri("https://repo.redlance.org/public")
    }
}
```

## Dependencies

Add the dependency for the build setup and loader you are using.

:::warning Do not bundle (Jar-in-Jar) PAL
Do not include or Jar-in-Jar (JiJ) PAL inside your mod.

Starting with releases after 1.2.10 (Minecraft 26.1+), PAL intentionally crashes on startup (on Fabric: on the client only) if loaded from within another mod's JAR, and the crash message will explicitly name the mod that bundled it.

Bundling has no real benefits: it prevents users from receiving important library updates and bypasses our download counts. Don't worry about adding another dependency—modern launchers download them automatically, and installing them manually is straightforward.

Please declare PAL as an external dependency instead of bundling it (or any other library).
:::

:::note
The snippets below are written so they work in both the Groovy and the Kotlin DSL.
In the Kotlin DSL you can also pull the property out once and interpolate it directly:

```kotlin
val pal_version: String by project

dependencies {
    modImplementation("com.zigythebird.playeranim:PlayerAnimationLib:$pal_version")
}
```
:::

### Cloche / Cloche Graft (26.1+ — recommended)

Declare the dependency once in your `common` (or target) `dependencies { ... }` block. Cloche automatically selects the matching `common`, `fabric`, or `neoforge` variant for each Minecraft version via Gradle Module Metadata:

```gradle
modImplementation("com.zigythebird.playeranim:PlayerAnimationLib:${pal_version}")
```

### Fabric Loom (26.1+)

Minecraft is no longer obfuscated starting from 26.1, so use plain `implementation` (or `api`) and select the matching variant capability (`PlayerAnimationLib-26.1-fabric`, `PlayerAnimationLib-26.2-fabric`, or `PlayerAnimationLib-26.3-fabric`):

```gradle
implementation("com.zigythebird.playeranim:PlayerAnimationLib:${pal_version}") {
    capabilities {
        requireCapability("com.zigythebird.playeranim:PlayerAnimationLib-26.3-fabric")
    }
}
```

### NeoForge ModDevGradle (26.1+)

Select the matching NeoForge variant capability (`PlayerAnimationLib-26.1-neoforge`, `PlayerAnimationLib-26.2-neoforge`, or `PlayerAnimationLib-26.3-neoforge`):

```gradle
implementation("com.zigythebird.playeranim:PlayerAnimationLib:${pal_version}") {
    capabilities {
        requireCapability("com.zigythebird.playeranim:PlayerAnimationLib-26.3-neoforge")
    }
}
```

### Architectury / Multi-loader (26.1+)

In your `common` subproject, request the `PlayerAnimationLib-common` capability, and in `fabric` / `neoforge` subprojects request the corresponding loader capability shown above:

```gradle
// common
api("com.zigythebird.playeranim:PlayerAnimationLib:${pal_version}") {
    capabilities {
        requireCapability("com.zigythebird.playeranim:PlayerAnimationLib-common")
    }
}
```

### 1.21.11 and older (Legacy artifacts)

Older PAL releases publish separate loader artifacts (`PlayerAnimationLibFabric`, `PlayerAnimationLibNeo`, `PlayerAnimationLibCommon`) and require Loom/Architectury's remapping configurations (`modImplementation` / `modApi`):

```gradle
// Fabric
modImplementation("com.zigythebird.playeranim:PlayerAnimationLibFabric:${pal_version}")

// NeoForge (ModDevGradle)
implementation("com.zigythebird.playeranim:PlayerAnimationLibNeo:${pal_version}")

// Architectury — common
modApi("com.zigythebird.playeranim:PlayerAnimationLibCommon:${pal_version}")

// Architectury — NeoForge
modImplementation("com.zigythebird.playeranim:PlayerAnimationLibNeo:${pal_version}")
```
