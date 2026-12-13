# Arena Strike — Human Soldiers & Detailed City Update

An original Three.js first-person shooter prototype with mobile controls and a Capacitor Android build workflow.

## Substantial changes in this package

### Player view
- Visible first-person forearms and tactical gloves.
- More complete rifle silhouette: stock, receiver, handguard, barrel, muzzle, magazine and optic.
- Camera and weapon sway while moving; sprint input on mobile and keyboard.

### Enemy characters and combat
- Rebuilt enemy models from articulated human-shaped parts: head, neck, helmet, torso, armor plate, belt pouches, backpack, upper/lower arms, hands, thighs, shins and boots.
- Enemy gait animates at the hips, knees, shoulders and elbows.
- Enemies approach at range and fire visible projectile bolts when closer; hits reduce player health and trigger a red damage vignette.
- Enemy rifles are visible across their chests.

### City map
- Multi-storey buildings now have framed windows, mullions, doors, roof parapets and rooftop ventilation units.
- Added street lamps, point lights, concrete barriers, sandbag positions, fence sections and existing crates, barrels and trees.

## Android build
1. Extract the ZIP and upload its contents to the root of a GitHub repository.
2. Open **Actions → Build Android APK → Run workflow** (or push to `main`).
3. Download the `Arena-Strike-Advanced-APK` artifact and extract `app-debug.apk`.

## Controls
- Desktop: WASD to move, Shift to sprint, mouse to look, click to fire, R to reload, 1/2/3 to select weapons.
- Android: left joystick to move, drag the right side to look, **دویدن** to sprint, **شلیک** to fire.

## Honest limitations
The human soldiers are procedural articulated 3D models built from Three.js geometry; they are more human-shaped and animated than the previous capsule-only figures, but they are not scanned/photorealistic AAA character assets or Mixamo motion-capture rigs. The city is a more detailed procedural environment, not a professionally authored open-world map. A true Call of Duty-level result would require licensed high-resolution GLB/FBX character, weapon and environment assets, authored animation clips, texture sets, and extensive device profiling.
