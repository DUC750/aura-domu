# Change Aura without YAML

[← Back to the README](../README.md)

Rename, move and hide devices, build your own tabs and set up a wall tablet.

If Aura gets a device wrong, open **Customise** in its room, or find it in **Settings → Devices in Aura**. You can change its name, category and room, or hide it. This does not change anything in Home Assistant. The changes are saved to your HA user account and apply on all your devices.

**Edit a page.** Tap the gear on any page. Drag a tile by its handle, or tap it to move, hide or change it in the bar at the bottom. Undo, redo and **Cancel** work until you tap **Done**, and your layout is not saved before that. The size of the picture at the top is a setting of this device and applies right away.

**Hide several tiles at once.** In **Customise**, tap **Select several**, tap the tiles (or **Whole section** after the first one) and then **Hide**. One **Undo** brings them all back. Hidden tiles are listed above their section, so you can show them again.

The infrared and illuminator lamps of a camera are not shown as room lights. To show one, set its category to **Light** in **Settings → Devices in Aura**.

**Chips at the top of Home.** In **Settings → Home and household → Chips at the top of Home**, show or hide each chip (lights, temperature, power, people, bins, batteries and more) and change their order with the arrows. Some chips appear only when they have something to show. An alarm always comes first and cannot be hidden. The choice is saved to your HA account.

**Section ordering.** Customise lets you move and reset sections independently on Rooms, Covers, Media, Climate and Security. Section order is saved to your HA account without changing Home, individual tile order or YAML. Security section visibility remains specific to each device.

**Buttons on the camera.** **Settings → Devices → Cameras → Buttons on the camera** puts up to 3 buttons for a gate, door or garage (`button`, `input_button`, `script`, `switch`, `lock`, `cover`) under the camera picture and in its live window. A tap only asks, the second tap sends the command.

**Sensor on a room tile.** **Open the room → Customise → Room tile indicator**: choose one sensor. A normal `sensor` (salt level, CO₂, power) always shows its name and value on the room tile. A `binary_sensor` (leak, window) shows its name only while it is on. Sensors of this room are at the top of the list.

**Blind groups.** An administrator can join blinds in **Settings → Devices → Devices in Aura → Create a blind group**, or with the same button on the Blinds tab in **Customise**. Choose the name, at least 2 blinds and where the tile shows. It is a normal Home Assistant group, so it also works in automations and by voice; delete it in Home Assistant. Tap the tile of any cover group to see its blinds, each with its own buttons.

**Buttons for all blinds.** On the Blinds tab, **Customise → Buttons for all blinds** hides or shows "Open all / 50% / Close all". To hide them for everyone use `covers_bar: false`.

**Check before the gate moves.** **Customise → the gate or garage door → Check before the gate moves**: choose up to 6 sensors, for example a person or a car seen by the camera (`binary_sensor`, `input_boolean`, or a `sensor` that counts). When one of them detects something or has no reading, Aura shows what it is, with the camera picture if the camera has a button for this gate, and moves the gate only after two more taps. Stop always works at once. This is only a warning in Aura: a remote, an automation or another app moves the gate without it, and it does not replace the photocells.

**Hide a tab.** Open the tab, tap the gear and then **Hide this tab**. To bring it back, go to **Settings → Menu and appearance → Menu tabs**. The choice is kept on this device. Home and Settings always stay.

**Own tabs.** **Settings → Menu and appearance → Menu tabs → Add tab** creates an empty tab with your own name and icon (up to 5, none by default). Open it, tap the gear and add tiles for any entity with **Add tile**. Aura sorts them by type and uses its usual tiles: lights with dimmer, switches, blinds and gates with their buttons, thermostats, media, scenes and scripts with one-tap start, sensors and cameras. Arrows change the order, **Remove** takes a tile away. Icons: the Aura icons, about 110 Home Assistant icons with a search, any MDI icon by name (`mdi:flower-tulip`) or an own picture from the HA `www` folder (`/local/…`). The picture on top can be one of the Aura pictures, none, or an own picture. **Picture fit** shows an own picture whole or lets it fill the header. Name, icon, picture and tiles are saved in your HA account in a section of their own, so they survive updates, a new device or a cleared browser cache. The button next to the tab in Settings renames it, changes icon and picture or deletes it.

**Quick brightness levels:** open **Customise**, tap a dimmable light and add any levels from 1 to 100% under **Quick brightness levels** (up to 12, for example 1%, 3% and 10% for a night light). They appear as buttons on the light's tile and in its window. A tap sets that brightness and also turns a light on when it is off. Tap a level in Customise to remove it. The levels are saved to your HA account. Lights that can only switch on and off do not get them. `brightness_presets` in YAML sets the default levels.

**A wall switch that controls a light:** choose the **Light** category. If Aura does not know where to show it, it asks you to choose a room. Unfinished devices are listed under **To check**. Choosing only a room does not turn an ordinary switch into a light.

**What the light buttons control:** "Turn all off" and the room light button control only lights. The room button uses only that room's lights. Lights whose tile is hidden on the page of a room are not counted, but "Turn all off" turns them off too.
1. `exclude_lights`, hidden devices and the **Other** category are never included. The **Fan** category is not treated as a light.
2. Devices you set to **Light** are included once they are in a room.
3. With your own `rooms`, the room's `lights` are included, except items with `type: fan`. `light_switches` does not add devices to a room.
4. In automatic mode, `light.*` entities and switches from `light_switches` are included if they have an area, along with switches recognised by name. Outlets (`device_class: outlet`) and names that point to another device, such as a kettle, heater or fan, are not recognised automatically. No name filter is perfect, so check the lights in each room. If something is not a light, set its category to **Other**.

**Wall tablet:** on a low, wide screen, the top of Home shrinks so the *Now* cards fit if there is enough room. In **Settings → Menu and appearance → Menu and Home screen**, choose **Fit to screen**, **Large**, **Compact** or **Hidden** for the top section. When hidden, it still appears for an event or an alarm. You can also set the size of everything from 80% to 120%. Under **Home screen cards**, choose which *Now* cards to show and in what order. Each device has its own settings.

To show the next collection on Home, turn on **Bins** under **Settings → Home screen cards** or add `bins` to the YAML `overview` list.

**Reset this screen:** go to **Settings → This screen → Restore defaults** and tap twice. This resets only the settings of this screen: theme, language, menu, animations, tabs, the top of Home, size and Home screen cards. If you cannot open Settings, add `#reset` to the end of the dashboard address.

## Virtual devices

On Home Assistant 2025.12 or later, an admin can open **Settings → Devices in Aura → Add virtual device** in auto mode. Choose a room and icon, add entity rows, and optionally choose a primary status. For example, group temperature and humidity sensors in a greenhouse tile and use **Customise** to adjust your personal view. Switches, buttons, lists (`select`) and numbers (`number`) can be used directly in their row. Auto-discovered tiles stay visible by default. Aura keeps references to missing entities and rooms so you can edit the device when needed.

All users of the same dashboard share the definitions. Admins can edit, remove, and back them up in **Devices in Aura**. Personal Aura backups cover personal Customise settings. Shared saves require a connection to Home Assistant. If Aura detects another admin's edit, it keeps your draft and lets you review it before saving again. Home Assistant's shared storage has no atomic conflict protection.

## Tab pictures

Open the gear beside a tab title to choose **Large**, **Small** or **Hidden**. The choice is saved per screen and tab. **Security → Customise** has a separate illustration control. A missing Security reading is shown as incomplete data. Room pictograms depend on the room name.
