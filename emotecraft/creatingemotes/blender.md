---
sidebar_position: 1
description: "How to create emotes using Blender rigs."
---

# Creating Emotes With Blender

To make emotes in Blender, you need to use the `emote_creator` rig from Emotecraft's [GitHub](https://github.com/KosmX/emotes/tree/dev/blender). Please read the README.md. It is expected for you to already be familiar with Blender in some way. If you are not, please read the [Blender Documentation](https://docs.blender.org/manual/en/latest/) first, especially the `User Interface`, `Editors`, `Scenes & Objects` and `Animation` sections.  


# How do I make emotes?
Firstly, when you open the project you have to run the script in the bottom of the screen. It adds new fields and buttons to the `Action` panel of Action Editor and the `Emote` panel in the viewport so you can setup and export your emote. You can [register](https://docs.blender.org/manual/en/5.2/editors/text_editor.html#text-menu) the script so it runs automatically when you open the project.  



Now you animate, and When you are done, open the Action tab of the Action Editor. Here you can set the emote name, description, author, badges, save directory etc.  
If your Blender UI language is Russian, the panel is translated automatically.  

The export settings in the panel:  
* `Baking Error Threshold` -- how far the baked animation is allowed to drift when it is converted back to bezier keyframes. `0` keeps the animation fully baked.  
* `Value Precision` -- how many digits after the dot are kept in the exported values.  
* `Modifiers as MoLang` -- try to export fcurve modifiers as molang expressions so it doesn't have to be baked.  
* `Make Icon` -- render the icon and embed it in the emote (enabled by default).  
* `Include sound` -- compose the audio from your audio strips and save it as an `.opus` file next to the emote.  

To make an animation loop, check the `Cyclic Animation` box. When you do, the `Hold on last frame` checkbox for setting [looping](./looping.md) mode to `hold_on_last_frame` will appear.  By default the range of frames that gets exported is `0 - scene.end_frame`. If you want a different range, check the `Manual Frame Range` checkbox and set the `start` and `end` fields to the values you want. They must be integers(otherwise they will be rounded down on export). `loopTick` is set to the scene's start frame. Find out more about it in the [looping](./looping.md) section of the wiki. The scene's start and end frames are remembered for each action: when you switch to another action, the scene frame range of the previous one is saved and the range of the new one is restored.  


The name of the file will be the same as the name of the active action. If you leave the `Name` field blank, the emote will be saved with the name the same as the filename.  


:::warning
For the animation to be exported for an axis, there has to be at least one keyframe placed on it!  
:::

New bones you add to the armature are discovered automatically and are exported as [custom pivot bones](./custom_pivot_points.md) -- you don't need to list them anywhere. Bones with `_vanilla` in their name and the IK goal/pole bones are not exported. Default rotation of the custom pivot bones should be aligned with the world axes.  

The icon is rendered from the current frame on export and added to the emote json (uncheck `Make Icon` if you don't need it). In the `Icon` tab you can place the camera and set the frame for an icon.  

Every exported emote also gets a random `uuid`, the rig version (`blender_rig_version`)  

There is a switch in `settings` bone properties to enable vanilla mode, so the limbs imitate bending without actually being bent. IK sliders are also in `settings` bone properties.  
There is a custom property on the head that makes it look at the `head_goal` bone.  
There are bone groups so you can show or hide some parts of the rig. (this wont affect the emote in the game)  
:::tip
If you want to have multiple emotes in the same blend file, create new actions(don't forget to add a fake user to them!). If you want emotes with different bone structures in the same file, you can make a full copy of the scene and change the rig there, so you have both bone structures in the same file.  
You can append actions from your other blend files of the rig if you have them (for example when the rig gets updated)  
:::

Make sure you have selected the armature and you are in the pose mode. Click the export button in the Action panel and your emote should be in the folder you selected! The folder is created if it doesn't exist.  
After the export the current frame and the pose of the rig are restored, so you won't lose unkeyed changes. Hidden bone collections are revealed only for the time of the export, so they don't affect the result.  

# You can
* Add new bones -- they will be exported as [custom pivot bones](./custom_pivot_points.md)  
* Add custom model bones -- Use `Emote` panel in a viewport. See the Custom Models section below for details.  
* Add audio strips in the sequencer. If you have the `Include sound` checkbox enabled, the audio will be exported as an `.opus` file next to your emote.
* Change the hierarchy of the bones (If you change the parent of a limb, also change the parent of the respective bone with the `_vanilla` suffix)  
* Use constraints and fcurve modifiers  
* Change the framerate  


# You may not
* Apply any transformation to the bend bones other than pitch rotation. This is just how the bends work.  
* Use any rotation mode other that `XYZ`  

# Limitations
- Drivers don't get exported.  
- Scale doesn't get baked automaticallly. This means that if you have fcurves or constarints affecting it, the effect will not take place in the final emote. It is this way because scaling may introduce shear and it produces trash scale values when baked.  
- `Elastic` easing is implemented using incompatible formulas in PAL and in Blender, so it just gets baked with bezier.

# Custom model bones
Use the `Emote` panel in the viewport to manage custom model bones. You can add:  
- Vanilla items and blocks using MCPrep addon.   
  - Just enable the addon and the panel will be able to add models from it. Vanilla models will be added simply with a `parent` field in the pivot bone, so it's super lightweight and is recomended for use.  
- Custom `.bbmodel` or `.json` java models.   

When you add a model bone, it will appear in the panel. You can use the buttons in the panel to quickly switch to object mode and postion the model in relation to the parent bone you have chosen on import.  
You can also configure some molang rules for custom model bones to change visibility in certain situations. Use the predefined rules or your own rules, cofigured per axis.
