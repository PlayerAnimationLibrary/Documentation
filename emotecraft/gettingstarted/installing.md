---
sidebar_position: 1
description: "How to download and install Emotecraft on Fabric, NeoForge, and Paper."
---

# Installing Emotecraft
This section includes information on installing emotecraft to use the mod in the game.

## Do I need Emotecraft on the server?

On Minecraft 26.1 and later, current Emotecraft builds include Online Emotes.
Install Emotecraft on each client that wants to play or see emotes. If the server
doesn't have Emotecraft, the clients can sync through Online Emotes. You don't
need to install either mod on the server or add a separate Online Emotes mod to
the client. Server commands still require the server mod or plugin.

On older Minecraft versions, use Emotecraft on the server or a compatible
standalone Online Emotes client mod where available.

## Downloads

To avoid security risks, **only download the mod from official sources**:
- **[GitHub/KosmX/emotes](https://github.com/KosmX/emotes)**
- **[Modrinth/Emotecraft](https://modrinth.com/mod/emotecraft)**
- **[CurseForge/Emotecraft](https://www.curseforge.com/minecraft/mc-mods/emotecraft)**
- **[CurseForge/Emotecraft (Forge)](https://www.curseforge.com/minecraft/mc-mods/emotecraft-forge)**
- **[Hangar/dima_dencep/Emotecraft](https://hangar.papermc.io/dima_dencep/emotecraft)** (Paper only)
- **[maven.kosmx.dev](https://maven.kosmx.dev/io/github/kosmx/emotes/)** (For developers)

:::warning
Do NOT download from unofficial sources!
:::

## Installing on Fabric/(Neo)Forge

:::info
Install **PlayerAnimationLibrary** for your Minecraft version and mod loader.
If the loader reports that `player_animation_library` is missing, choose a compatible
version that meets the minimum in the error message. Fabric also requires **Fabric API**.
:::

Once you have the mod(s) you just need to put them in your mods folder located at
- Windows: C:/Users/\{your user\}/AppData/Roaming/.minecraft/mods
- Mac: /Users/\{your user\}/Library/Application Support/minecraft/mods
- Linux: /home/\{your user\}/.minecraft/mods
Then start/restart your Minecraft client.

## Installing on Paper

:::info
On paper, emotecraft doesn't require any additional plugins, but older versions required [Protocol Lib](https://hangar.papermc.io/dmulloy2/ProtocolLib)
:::

Once you have the plugin(s) you just need to put them in your plugins folder located at \{serverPath\}/plugins.     
Then start/restart your Minecraft server.
