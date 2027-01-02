# Changelog

## 0.47.0

- **Green for sockets and switches that are on (optional):** choose Aura or Green in Settings → Menu and appearance → This screen. Lights keep their warm colour, and Aura stays the default.
- **Player window:** the volume of every speaker in a group is now right below the main volume, with no need to open a section or scroll the window. The new **Choose speakers** list joins and splits speakers with ticks, for systems that support groups in Home Assistant.
- **Energy sensors:** a pencil in Settings → Energy renames a sensor right there, in the list and next to the chosen ones. The name changes only in Aura.
- **Waste types:** Add type now says what to type when the field is empty, and Enter adds the word too. Before, nothing happened.
- **Screensaver:** long names of waste collections use up to three lines and are no longer cut after one.
- Thank you all for your suggestions, reports and fixes!

## 0.46.0

- **Cars:** the small 12 V battery, for example the service battery of a Peugeot, is no longer shown as the charge of the car.
- **Garden watering:** a switch can be chosen as a program, for example Program A of a Holman controller. Before, only scripts and buttons were offered.
- **Layout from YAML (optional, for advanced users):** the new `managed` option sets own tabs, menu names, device names and more in the card YAML, so a script or a tool can edit them. Such a section cannot be changed in Aura, and Aura says where it comes from. Without this option nothing changes.
- **Settings:** topics inside a section open and close with the same round effect as all other tiles.

## 0.45.0

**Changed**
- **Garden watering, a simpler tile:** every zone is a row with a tick and its own minutes. Tick the zones, tap Start, and they run one after another. The tile says which zone is on, how long is left and which zones wait. Home Assistant does the switching with a small script saved by Aura, so it goes on when Aura is closed.
- **First start of several zones:** it must be done by an administrator. If your Home Assistant does not load scripts, Aura says which line to add. Single zones work without the script.
- **Garden watering settings:** names and order come first, the room and sensors are folded. The power icon is now a button that says Hide tile or Show tile.

## 0.44.0

**New**
- **Garden watering, a time for each zone:** sprinklers give different amounts of water, so every zone can have its own time. Open Zones, names and time on the tile and type the minutes, 1 to 180. A zone without its own time keeps the shared one.
- **Garden watering, time left:** a zone started in Aura counts down on the tile, on the device that started it. B-hyve, RainMachine, Irrigation Unlimited and Gardena Bluetooth tell the end themselves, so there it works for every start. Otherwise Aura shows how long the zone has been running.

**Changed**
- **Garden watering:** − and + change the time by one minute.
- **Energy settings:** Settings → Energy is now a short list of topics, like Home and Heating. Every setting is still there.

**Fixed**
- **Charts in a room:** Edit in Customise opens the settings of a chart tile again. Before, nothing happened.
- **Charts on other tabs:** a chart on Security shows even when it is the only added tile, and Edit and Remove work there. They also work for a Heating chart shown in Climate. A hidden chart can be shown again in rooms and on every tab.
- **Name of the watering tile:** a name given in the window of the controller can now be changed in Settings too.
- **Setup diagnostics:** the Settings button opens the right topic.
- **Phones:** the page no longer moves sideways by one pixel after scrolling.
- **Help pages:** corrected paths to settings.
- Thank you all for your suggestions, reports and fixes!

## 0.43.0

**New**
- **Garden watering for more systems:** besides Rain Bird, Aura now finds Hydrawise, Rachio, RainMachine, OpenSprinkler, B-hyve, Gardena and Irrigation Unlimited. Choose the time, tap a zone, stop everything.
- **Any other valves and switches:** add them in Settings → Devices → Garden watering. There you also choose the zones, programs, rain sensor, room, names and order. A plain valve has no timer, and the tile says so.

**Changed**
- **Settings are shorter:** Appearance is now called Menu and appearance. It opens as a short list of topics, and Menu tabs comes first. Heating and Devices are lists too, and the camera settings are in one place. Every setting is still there.
- **Hide a tab from the tab itself:** open Customise on a tab and tap Hide this tab. Aura tells you where to bring it back.
- **Settings search:** the name of a tab, for example Media, now shows its switch first.

**Fixed**
- **Watering in the right room:** the tile is now in the room of the zones. Before, it followed the controller, so a garden with only zones was not shown.
- **Heat pump without a boiler:** when the thermostat chosen for the boiler is the heat pump itself, Aura shows the pump, not a boiler with a flame. Settings explain the difference.
- **Heat pump next to a boiler:** without a sensor of its work, the tile says what to choose instead of “No reading”.
- **Bottom menu:** the voice assistant window and short messages, for example “Saved”, now stand above the menu. Before, the menu covered them. While you customise, a message no longer covers Cancel and Done.
- **Charts on a narrow phone:** a live chart of 24 hours shows two times below it again, not only one. The same goes for a chart of 1 hour with the 24-hour clock.
- Thank you all for your suggestions, reports and fixes!

## 0.42.0

**New**
- **Garden watering:** a Rain Bird controller is now one tile in its room. Choose the time and tap a zone, start a program, stop everything, or pause watering for up to 14 days. It also shows the rain sensor and the next start.
- **Hot water:** a tank (`water_heater`) has its own tile with the temperature, − and +, and its modes.
- **Homes with only a heat pump:** the Heating tab shows the pump, heating and hot water at once, without radiators. Panasonic Aquarea also shows whether it heats the home or the water, and the electricity used today.
- **Appliances:** choose what the tile shows in Details → Customise tile. While an appliance runs, the tile can show its programme.
- **Hide several tiles at once:** in Customise, tap Select several, tap the tiles or Whole section, then Hide. One Undo brings them all back.
- **Self-sufficiency today:** a new tile on the Energy tab, for homes with solar or a battery.
- **Coming days below the month:** the month view can list the events of the next 3, 7 or 14 days. Turn it on in the calendar settings.
- **Larger music chip on Home:** a bigger cover, the full title, the artist and a bigger play button. Tap the cover or the title to open the player.

**On a phone**
- The bottom menu is now the default on new phones. Devices that already use Aura stay as they are.
- The bottom menu fits the screen and no longer covers the room strip or the buttons in Customise.

**Fixes**
- **Bins:** Aura reads all Waste Collection Schedule calendars, not only the first one, and collections up to 200 days ahead. Two waste types with the same colour stay two bins.
- **Camera lamps:** the infrared and illuminator lamps of a camera are no longer room lights, so "Turn all on" does not switch them on. To show one, set its category to Light in Settings → Devices in Aura.
- **Ask before switching** now also works for "Turn all off" and the room menu, and no gate is forgotten when several need a question.
- A heat pump that can also cool is no longer shown as an air conditioner.
- Other chips on Home no longer grow next to a cover picture.
- The colour of the thermostat dial no longer disappears after you change the tab.
- A weak battery no longer hides that there are no alarms, the hours on the Weather tab are larger, and the state of a dishwasher is in your language.
- Thank you all for your suggestions, reports and fixes!

## 0.41.1

- **Gates in a cover group:** if a sensor chosen in "Check before the gate moves" reports something, Aura now asks every time. Before, the slider, a position button or a group inside another group could move the gate without a question. With two gates Aura asks about each of them.
- **Blinds in a group:** every blind gets one command, also when light gaps are set on the blind and on the group. A blind set to view only does not get its own command any more.
- **Open all and Close all** are off when no blind answers.
- **Clearer texts:** the chip at the top of Home says "5 lights on" and Blinds say "Open · 49%".
- Thank you all for your suggestions, reports and fixes!

## 0.41.0

- **Thermostat dial:** a thermostat that only heats now has a warm dial, from light orange to red. Devices that can also cool keep the blue part. Nothing to set.
- **Sensor is silent:** choose sensors without a battery, for example wired alarm zones, and Aura shows a notice on Home when one of them has not changed for 12, 24 or 48 hours. Settings → Home → Notices on Home → Sensors that should not stay silent. After a restart of Home Assistant the time starts again.
- **Cover groups:** a group with a gate now also checks the sensors chosen in "Check before the gate moves" and asks before it moves. A blind closed with light gaps stops at its own position when it is closed through a group.
- **Charts:** the times under a live chart no longer overlap on a phone.
- **Keyboard:** when you move a chip in Settings, the focus stays on the arrow you used.
- Thank you all for your suggestions, reports and fixes!

## 0.40.0

- **Chips at the top of Home:** choose which chips you see next to the clock (lights, temperature, power, people, bins, batteries and more) and change their order with the arrows. Settings → Home and household → Chips at the top of Home. An alarm always comes first and cannot be hidden.
- **Move whole floors:** Settings → Rooms and floors now has arrows for each floor. A floor moves with all its rooms on Home, Rooms, Blinds and Climate.
- **Hidden lights:** a light hidden on the page of its room is no longer counted on the room card and on Home. "Turn all off" still turns it off, so nothing stays on without you knowing.
- **Media:** players hidden in Home Assistant are no longer shown, so you can get rid of duplicates from Cast or Alexa. You can show them again in Customise on the Media tab.
- **Energy:** Settings now tell you when the same sensor is chosen for the grid and the solar panels.
- **Fixes:** settings changed on another device arrive also after a short break in the connection, and there is a small gap between the cover and the title of the music on Home.
- Thank you all for your suggestions, reports and fixes!

## 0.39.0

- **Live charts:** follow a roast, solar power, car charging or any other sensor with a number. The History and statistics tile now has 1, 3, 6, 12 and 24 hours, with a reading every 5, 15, 30 or 60 minutes. You can also show the current interval, refreshed every minute. Tap the gear → Add tile → History and statistics.
- A new measurement shows a line after a few minutes, not after an hour. Your existing chart tiles stay as they are.
- Thank you all for your suggestions, reports and tests!

## 0.38.0

- **Blind groups:** tap a group of blinds to see each blind in its window, with its own up, stop and down buttons. An administrator can also create and edit groups in Aura: Settings → Devices → Devices in Aura → Create a blind group. It is a normal Home Assistant group, so it also works in automations and by voice. A group made only of blinds no longer needs "Show as" in Home Assistant.
- **Blinds tab:** hide "Open all / 50% / Close all" with Customise → Buttons for all blinds, so one accidental tap does not move every blind in the house. Use `covers_bar: false` to hide them for everyone.
- **Sensor on a room tile:** choose a normal sensor, for example the salt level or CO₂, and the room tile always shows its name and value. Open the room → Customise → Room tile indicator.
- Thank you all for your suggestions, reports and fixes!

## 0.37.0

- **Check before the gate moves:** choose sensors for your gate or garage door, for example a person or a car seen by the camera. When one of them detects something or has no reading, Aura shows what it is and moves the gate only after you confirm twice. Choose the sensors in Customise → the gate → Check before the gate moves. It is only a warning in Aura and does not replace the photocells of the gate.
- **Buttons on a camera and on a blind:** the list now has "None" at the top, which removes all buttons with one tap.
- **Silent sensors:** a robot resting in its dock is no longer reported as a silent sensor, and you can mute any silent battery from the notice.
- **Settings:** "Hide event details" is now under Home → Calendars, next to the other calendar choices. "Return to Home" is now called "Return to the start tab", because it goes to the tab you chose as Start page. Your choices stay as they were.
- Thank you all for your suggestions, reports and fixes!

## 0.36.0

- **Finish setting up:** when Aura finds devices without a room, a new tile at the top of Settings shows how many there are. Open it and choose a room for each device, or hide it, without leaving Aura. Only administrators see it, and it disappears when every device has its place. It works when Aura takes the rooms from Home Assistant, not with rooms written in YAML.
- **Settings → Home** is now a short list of topics, such as Cards, Rooms, People, Calendars and Bins, with the current choice under each name. Tap a topic to open it. All settings are still there, and the search opens the right topic for you.
- **Where a setting is saved:** tiles in Settings now say whether the choice is kept on this device, in your account or in the shared dashboard configuration.
- Thank you all for your suggestions, reports and fixes!

## 0.35.0

- **Robot vacuum window:** tap the name of the robot to open its Aura window, with start, pause and dock, the suction level and Find robot. Only the things your robot supports are shown.
- **Clean chosen rooms:** choose one or more rooms in that window and tap Clean selected. It works with robots that can clean by area in Home Assistant. Assign the rooms to areas once in the settings of the vacuum in Home Assistant; until then, Aura shows a hint. You can hide the room buttons with the gear in the window.
- **Search in Settings** now also knows other common words, in every language. For example, dark mode, text size, trash, tariff or backup take you to the right place.
- Thank you all for your suggestions, reports and fixes!

## 0.34.0

- **Heat pump:** choose the compressor and the hot water valve in Settings → Heating → Heat pump, and Aura shows whether the pump is on standby, heats the hot water or heats the home. There is also a choice for valves that work the other way round. A pump known only by its power now shows standby when it does nothing.
- **Blinds in a room:** a room with two or more blinds has buttons to open all, move them to 50%, close all and stop. Gates and garage doors never move with them. When a blind in the room is closed with light gaps, there is also Close fully, here and in the quick room menu.
- **People and Blinds:** a tile hidden on the tab is no longer counted in the header of that tab.
- **Media library:** covers and logos next to the titles, and search results grouped into artists, albums, tracks and more. On a phone the keyboard closes after a search, so the results are visible. Choose the size of the covers, or hide them, in Settings → Appearance → This screen → Media covers.
- **Media in rooms:** a tap on the name of a player in a room now opens the Aura player, the same as on Media.
- Thank you all for your suggestions, reports and fixes!

## 0.33.0

- **Blinds closed with light gaps:** some outdoor blinds are closed at, for example, 19% and still let some light in. Turn on Closed with light gaps in the window of the blind (Settings → Devices in Aura), and Aura shows it as closed there. The close button stops at this position, and the new Close fully button closes it all the way.
- **History charts:** the 7 and 30 day charts now show calendar days, from midnight to midnight. Today is paler, because it is not over yet.
- **Ventilation units:** you can add extra readings to the card, for example a preheater temperature or the season. Match sensors by name no longer puts a sensor you already chose into a second field.
- **Numbers** follow the number format in your Home Assistant profile.
- **Keyboard:** the focus stays on the button you chose when a device reports a change, and on the time in the heating plan while you type.
- **Sport:** long team names in Fixtures are shown in full on a phone.
- **Screensaver and battery:** the screensaver now follows the Animations setting. With Stop after 2 minutes it moves for two minutes and then rests; only the clock and the readings change. Before, it kept moving all the time, which could drain the battery of a wall tablet without a charger.
- Thank you all for your suggestions, reports and fixes!

## 0.32.0

- **Own tabs:** an own picture at the top can now be shown whole, so it is not cut on a wide screen. Choose Picture fit in the window of the tab: Whole picture or Fill the header. Saved tabs look as before.
- **Bins reminder:** you can now type the whole time with a keyboard. Before, it was saved after the first digit.
- **Calendar:** the text of a new event stays in place when a calendar becomes unavailable while you type.
- **History charts:** a day with a few missing hours no longer disappears from the 7 and 30 day charts. Averages use the hours that exist, and an energy bar with missing hours is paler and says Incomplete day.
- **Batteries:** mains-powered cameras that report they have no battery no longer cause a low battery warning.
- Thank you all for your suggestions, reports and fixes!

## 0.31.0

- **Boiler and heat pump side by side:** a home with both now gets a card for each on the Heating tab, with its own state, target temperature and use today. Choose it in Settings → Heating → Heat pump → Boiler and heat pump side by side, together with the thermostat and the sensors.
- **Bins:** Home can remind you to put the bins out, the day before or on the day, at a time you choose. Turn it on in Settings → Home → Notices on Home. In Settings → Home → Bins you can also show the bins above the events in Calendar.
- **Light effects:** the window of a light that is on now has an Effect field, for example Candle or Fire on Hue lamps. It appears by itself when the light reports effects.
- **Robot lawn mower:** a mower now has a card with its state and Mow, Pause and Dock. It could not be tested on a real mower yet, so please tell us how it works for you.
- **Device cards:** scenes, scripts and input buttons listed for a device now work as buttons on its card.
- Thank you all for your suggestions, reports and fixes!

## 0.30.0

- **Calendar:** you can now add events from Aura. Tap Add event in the Calendar tab, or choose a day in the month view and tap Add. Enter the name, the calendar and the time, or All day; location and description are optional. It works with every calendar that Home Assistant can write to. Choose the usual calendar in Settings → Home → Calendars → Calendar for new events.
- **Start page:** choose which tab Aura opens with in Settings → Menu and Home screen → Start page, for example Weather. Every device has its own choice, and Return to Home goes back to it too.
- Thank you all for your suggestions, reports and fixes!

## 0.29.1

- **Blinds with their own automation:** you can now show an extra status, for example "Paused until 15:05", and up to four extra buttons, for example the switch of your sun protection. Open the blind, tap the gear and choose Extra status and Extra buttons. No YAML needed.
- **Blinds:** tapping the name of a blind opens its window again.
- **Scenes of lights:** more names of Hue scenes get a fitting icon, for example Nachtlicht, Ruhephase and Natural light.
- Thank you all for your suggestions, reports and fixes!

## 0.29.0

- **Ventilation units:** you can now add a ventilation unit in Settings → Heating → Ventilation units, also one without a device in Home Assistant, such as a Modbus unit. Choose its sensors, correct the ones Aura found, rename or hide a unit. No YAML needed.
- **Volume:** the volume bar now changes the sound in equal steps with a short pause between them, so it no longer rushes, slows down and rushes again.
- **Energy:** the picture now says "No reading" when a grid, solar or battery sensor gives no value. Settings → Energy sensors tells you when Aura only works out the grid from the other sensors, and when it needs the sensor of your meter.
- **Blinds:** the position buttons can be chosen again in the window of a blind. The percentage next to the Slats slider changes while you move it.
- Thank you all for your suggestions, reports and fixes!

## 0.28.1

- **Weather on Home:** you can now hide the weather and the forecast at the top of Home. Go to Settings → Home → Weather → Weather at the top of Home. The Weather tab does not change.
- **Bins:** every waste type now has its own switch in Settings, so it is easier to hide one you do not need.
- **View-only devices:** buttons for a whole group of lights or blinds, and heating for all rooms, now skip devices you set to view only.
- **Energy:** a battery sensor without a reading is no longer shown as 0.
- **Header pictures:** a moving picture that could not load is tried again. The top of Home also takes its right size at once after you come back from Settings.
- Thank you all for your suggestions, reports and fixes!

## 0.28.0

- **Slats of venetian blinds:** blinds that can tilt now have a Slats control on the Blinds tab and in the window of the blind, and the picture shows how the slats are turned. If the picture shows them wrong, choose 50% or 100% under Customise. Tap the picture or the name of any blind to open its window.
- **Icons:** you can now give a device an `mdi:` icon. Open the device, tap the gear and choose Icon, or type the name of the icon. The `icon` option of room sensors in YAML works too.
- **Screen size:** the size you chose in Settings stays after a restart, also when Aura starts in another language.
- **Energy:** the picture at the top of the tab now shows power flowing from the grid to your home. It moves faster when your home uses more.
- **Rooms:** a room that has only phones or other hidden entities now says how many it has, and tells you how to add them as tiles.
- Thank you all for your suggestions, reports and fixes!

## 0.27.0

- **Moving header pictures:** the picture at the top of a tab now moves when something really happens there. For example, Media moves when something plays, Rooms when a light is on, Climate when a fan runs or the air conditioner cools, Security when protection is on, Blinds while a blind opens or closes, and Bins when a collection is near. The clock in Calendar shows the real time of your home. The pictures stay still when animations are off.
- **Volume:** the smooth volume change no longer takes over when somebody changes the sound elsewhere or a speaker joins or leaves the group. Players with only a few volume levels reach the level you chose.
- **Climate and heating:** a main thermostat without a reading is no longer shown as heating. Floor heating and heating state are shown more reliably.
- Thank you all for your suggestions, reports and fixes!

## 0.26.0

- **Climate and Heating in one tab:** when your home has both, one Climate tab now shows rooms with their thermostats, air conditioning, fans, and then the boiler, heating mode and plan. On a phone each room is one row that opens on tap. Your saved layouts and old links to Heating still work. Prefer two tabs? Choose Settings → Heating → Where to show heating → Own tab.
- **Ventilation units:** whole-house ventilation units have their own section in Climate.
- **Moving heating picture:** the flame and the warmth above the radiator move while something is really heating. They stay still when animations are off.
- **Rooms on Home:** show or hide the whole Rooms section in Settings → Home → Rooms on Home. The Rooms tab does not change.
- **Shopping and tasks on phones:** the list window moves more smoothly when the on-screen keyboard opens and closes, and the add field stays in place.
- **Media player:** album covers now load through Home Assistant first, and an icon replaces a cover that cannot load. A tap on the volume bar changes the sound smoothly instead of in one jump.
- Thank you all for your suggestions, reports and fixes!

## 0.25.1

- **Charts are easier to read:** History and statistics tiles now have round numbers on the side, light grid lines, and hours, weekdays or dates below.
- **See any value:** tap a chart to see the value and the exact time, and tap elsewhere to hide it. On a computer, rest the mouse on the chart or use the arrow keys.
- **Full width everywhere:** a chart added to Rooms, Weather, Football or F1 no longer shrinks to a small tile after saving.
- Thank you all for your suggestions, reports and fixes!

## 0.25.0

- **Return to Home:** a wall tablet can go back to Home by itself after 1, 2, 5 or 10 minutes without a touch. It also comes back from another Home Assistant page, such as Music Assistant, when you opened it with a shortcut in the Aura menu. It does not interrupt an alarm, a camera, typing or unsaved changes. Off by default, chosen on each device in Settings → Screen saver and animations.
- **Place of a shortcut:** choose which menu tab your shortcut stands behind. Before, shortcuts were always at the end.
- **Server card:** voltages and sensors that are not connected no longer appear as temperatures, and the tile shows the processor temperature. Sensors you chose yourself stay as they are.
- **Aura version in Settings:** the Home Assistant tile now shows which version of Aura your browser really uses. This helps when an old copy stays after an update.
- Thank you all for your suggestions, reports and fixes!

## 0.24.0

- **Copy your own tab:** in Settings → Menu tabs, a new button next to your own tab makes a copy with its own layout. The copy opens ready for changes and controls the same devices.
- **Calendars and tasks on your own tabs:** two new tiles, Upcoming events and Tasks. Each tile has its own calendars or lists, so a school tab can show only school things. Add them with the gear → Add tile.
- **Appliance details:** a new Details button on washers, dryers, dishwashers, coffee machines and ovens opens a window with readings, controls and maintenance warnings. Start and stop still need a second tap.
- **Confirmation for quick actions:** the buttons under the orb now respect "Confirm before switching". Before, they switched on the first tap. A new lock button next to each action in Settings turns the question on, for example for a gate. It also works for scenes and scripts, and a quick double tap by accident does not count.
- **Voice assistant:** when your own voice does not answer, Aura shows the text answer instead of waiting. When a chosen assistant was deleted in Home Assistant, Aura uses the default one. On phones the voice window now stays above the bottom bar.
- **Illustrated guides:** new short guides with pictures, in English and German.
- Thank you all for your suggestions, reports and fixes!

## 0.23.1

- **Screensaver:** it no longer starts while you scroll for a long time without lifting your finger, or while you type on the on-screen keyboard.
- **Home use below zero:** when home use is worked out from several sensors that update at slightly different moments, a small minus now shows as 0 W. A large minus stays visible, because it usually means a sensor with a reversed direction.
- **Solar power you choose always counts:** a solar power sensor chosen in Aura Settings is no longer hidden by meters from the Home Assistant Energy dashboard that have no power sensor.
- **Clearer Settings:** Energy sensors now list the solar meters that Aura takes from the Home Assistant Energy dashboard, and tell you when a power sensor is missing.
- Thank you all for your suggestions, reports and fixes!

## 0.23.0

- **History and statistics tile:** a new chart tile for any sensor with a number. Measurements such as temperature or power are shown as a line, energy meters as bars. Choose 24 hours, 7 days or 30 days. Missing data leaves a gap instead of a false zero. Add it on any tab with the gear → Add tile → History and statistics. No YAML needed.
- **Solar power with old meters:** old solar meters kept in the Home Assistant Energy dashboard for their history no longer hide the live solar power and home use. A second meter of the same inverter no longer does either.
- **Shorter guide:** the README now starts with installation, and the new help pages show current screenshots and every tab, in English and Polish.
- Thank you all for your suggestions, reports and fixes!

## 0.22.0

- **Server card (first version):** a new, optional Home tile with processor, memory, storage, temperature, uptime and the number of running machines. Tap it for details and charts. Aura finds servers from the Proxmox VE, System Monitor and Glances integrations by itself, and you can choose other sensors yourself. It only shows readings and never starts or stops anything. Turn it on in Settings → Home → Servers. It has not been tested on a real Proxmox server yet, so please tell us what works and what does not.
- **Tile width:** make a Home tile 1 to 4 columns wide (1 or 2 on phones). Tap the gear on Home, pick a tile and choose Width.
- **One tile for several cameras:** change the camera with the arrows and tap the picture for the usual camera window. Add the Cameras tile with the gear on Home. It is off by default.
- **Window with all lights:** the Lights tile on Home can open one window with every light and a search field, instead of the Rooms tab. Choose it in Settings → Home and household → Lights tile on Home.
- **Clearer Settings:** Energy sensors now explain how home use is worked out, and the voice settings tell you when the orb microphone needs a secure address (HTTPS).
- Thank you all for your suggestions, reports and fixes!

## 0.21.0

- **Kids and stars (beta):** a new, optional third view in Calendar with today's tasks, stars and rewards for each child. A child taps Done, a parent approves, and when there are enough stars the child can claim a reward. It needs the free TaskMate integration from HACS, where you add kids, tasks and rewards. Turn it on in Settings → Calendars → Kids and stars. It is off by default. Tasks that need a photo, a note, an amount or a timer are still done in TaskMate. This is the first version, so please try it and tell us what works and what does not.
- **Sign a shared tablet in to a regular account:** only a Home Assistant administrator or a parent chosen in TaskMate can approve, so on an administrator's tablet a child could approve their own tasks.
- **Don't count:** when Aura adds a second battery, solar or grid sensor from the Home Assistant Energy dashboard next to your own, you can now leave it out of the live values with one tap in Settings → Energy sensors.
- Thank you all for your suggestions, reports and fixes!

## 0.20.7

- **Battery and solar power counted twice:** when the same power sensor was chosen in Aura Settings and also belonged to another battery or solar entry of the Home Assistant Energy dashboard, Aura added it twice. After changing the direction the two values could cancel out and the battery showed 0 W. The same sensor now counts once.
- **All counted sources are visible:** Settings → Energy sensors now also shows the grid, solar and battery sensors that Aura adds from the Home Assistant Energy dashboard next to your own, with their own direction button (⇅).
- **Direction button (⇅):** it works again for grid, solar and battery sensors when the home sensor is set in YAML with `power_entity` or `energy_page.power`.
- Thank you all for your suggestions, reports and fixes!

## 0.20.6

- **One live picture on the Energy tab:** the header already shows the same live values, so the second picture (the energy flow diagram) is now off by default. Turn it on in Settings → Energy sensors → Energy flow diagram. It also shows by itself when the header is small or hidden. If you turned it on or off before, your choice stays.
- **Hint for home use:** when the home use sensor is the same as the grid sensor and you have solar panels or a battery, Settings → Energy sensors now tells you, because the home use is then wrong. Remove it and Aura works it out itself.
- **Calmer colours:** the live pictures of Energy, Blinds, Weather and the heat pump now use the same line and accent colours as the rest of Aura.
- **Older browsers and tablets:** Aura no longer stops when the browser does not know a newer time limit function or when its storage is blocked. The settings backup works in that case too.
- **Your own car picture:** the address of the picture is now checked in the drawing as well.
- Thank you all for your suggestions, reports and fixes!

## 0.20.5

- **Favourites of your Music Assistant account (#440):** enter your Music Assistant username in Settings → Devices → Music Assistant account, and the media library shows the favourites of that account. Aura checks the name first and tells you when Music Assistant does not know it. Without a choice the list stays as before.
- **Team logos in the football table (#438, PR #441):** when you choose logos from the integration, the table now shows them too. A team without a logo keeps its shield.
- **Hourly forecast (#442, PR #443):** it no longer jumps back to the start when the weather updates, and it keeps the keyboard focus.
- Thank you all for your suggestions, reports and fixes!

## 0.20.4

- **Your own car picture (#435):** choose it for each car in Settings → Energy → Car picture. Use a file from the `www` folder of Home Assistant, for example `/local/car.png`. Default brings back Aura's drawing. Own pictures now also stay visible in the dark theme.
- **Language after an update (#434, PR #437):** when the language file cannot be downloaded, Aura keeps your language from the copy stored in the browser instead of switching to English. It helps from the next update on, because the open page must already have this version.
- Thank you all for your suggestions and reports!

## 0.20.3

- **12-hour clock:** the time on Home and on the screensaver now stays on one line. Only a.m./p.m. is smaller.
- **Cameras you can move (#392):** the camera window now uses the live player on its own when the camera has a stream in Home Assistant, so the picture is smoother while you move it. You can still choose Yes or No in the camera's settings.
- **Heating on Home (PR #432):** hidden thermostats no longer make Home say that rooms ask for heat.
- **Heat pump (PR #433):** an efficiency in % is no longer proposed as COP, unless its name says COP. You can still choose it in Settings.
- Thank you all for your suggestions and reports!

## 0.20.2

- **Thermostat on narrow phones (#426, PR #429):** the + button is no longer cut off. The dial gets smaller on narrow cards, and on very narrow ones − and + move under the dial.
- **Heating buttons (PR #428):** preset buttons always follow what the thermostat reports, and they are hidden when it says that it has no presets.
- **Average electricity price (PR #423):** the daily average is now exact on days when the clocks change, in every time zone.
- **Settings from older versions (PR #424):** settings that an old Aura version left in the browser are no longer moved to an account on their own. If your account has no Aura settings yet, you can transfer them with a button in Settings. If the account changes in the meantime, Aura stops and tells you.
- **Keyboard (PR #424):** the focus stays on the page after Cancel and Done in Customise, and the hourly forecast can be scrolled with the arrow keys.
- **Energy tab (#430):** the house has its own word in Spanish, French and Bulgarian instead of the name of the Home tab.
- Thank you all for your suggestions, translations and reports!

## 0.20.1

- **Hiding and removing tiles:** the hint in Customise now says that you can tap a tile to change, hide or remove it.
- **Easier to read:** stronger colours for the last results in Sport, the amount of rain in Weather and the small date lines. Finished F1 sessions and options that are switched off are no longer faded to half.
- **Easier to tap:** larger player names and type labels in Media, and a taller area for the brightness slider.
- **Polish wording:** the Rooms header now reads "5 świateł wł.".
- Thank you all for your suggestions, translations and reports!

## 0.20.0

- **Move tiles by dragging (PR #420):** tap the gear on a page and drag a tile by its handle. You can also tap a tile and move, hide or change it with the buttons in the bar at the bottom.
- **Undo, redo and Cancel (PR #420):** nothing in the layout is saved until you tap "Done". "Cancel" brings back the layout from before. If you close the page halfway, your changes are still there when you come back on the same device.
- **Camera on the full screen (PR #421):** tap the picture in the camera window to fill the screen; tap again, or use × or Esc, to go back. The live picture does not reconnect and the sound button stays. On a phone, turn it sideways for the largest picture. The arrows for moving a camera stay in the window.
- **Good to know:** where the browser has no full screen of its own, for example on an iPhone, the picture fills the Aura window instead.
- Thank you all for your suggestions, translations and reports!

## 0.19.110

- **Virtual devices on your own tabs (#419):** "Add tile" on a tab you made now offers your virtual devices too. They look the same as on the room page and can be moved between your own headers.
- **Edit a virtual device from its tile:** in Customise, administrators now get an "Edit" button on it, on your own tabs and on the built-in ones.
- **Camera sound (#413):** when a camera sends sound, the camera window shows a speaker button on the live picture. The camera always opens muted; tap to turn the sound on or off.
- **When the speaker button appears:** sound works only with the Home Assistant player. Arlo cameras use it automatically. For other cameras, turn on "Live picture from the Home Assistant player" in the camera's settings in Aura. Cameras that stream over WebRTC also need Home Assistant 2026.12 or newer. Two-way talk is not included.
- Thank you all for your suggestions, translations and reports!

## 0.19.109

- **New Blinds header:** the picture is redrawn as a room seen at an angle, with sharp, thin lines on every screen, in the light and dark theme.
- **Clearer pictures:** the Rooms and Football headers have slightly stronger lines, and the Settings gear is no longer solid white in the dark theme.
- **Room pages:** the drawing now has the same grey line as the rest of Aura instead of green.
- **Cricket scores (#418):** the Sport tab shows scores as Team Tracker sends them, for example "108/2 – 384", with the overs underneath. A team that has not batted yet gets a dash instead of 0.
- **Large homes (#419):** when you add a tile or a chip, the list now shows every entity. Before, homes with more than 1500 entities lost the last ones in the alphabet, even in the search.
- Thank you all for your suggestions, translations and reports!

## 0.19.108

- **Move a camera with your own scripts (#392):** for cameras that Home Assistant can only move through scripts, for example Hikvision. Hold an arrow in the camera window to move, let go to stop.
- **Saved positions (#392):** up to eight buttons in the camera window that send the camera to a saved position.
- Choose the scripts in Settings → Devices → Move a camera with scripts. No YAML needed.
- **Tidier Settings on narrow phones:** long names in the pickers no longer reach past the edge of the tile.
- Thank you all for your suggestions, translations and reports!

## 0.19.107

- **Move the camera (#413, #392):** cameras with movement buttons in Home Assistant, for example Arlo and Reolink, get arrows in the camera window, plus home position, stop and zoom when the camera has them.
- **Scenes on the room page (#416):** the scenes of a room are now above its lights, up to six and the rest under "Show all". You can turn this off in Settings → Rooms and floors.
- **Philips Hue scenes are found more reliably (#416):** Aura now also uses the lights of the Hue room, so the scenes show up even when a light has another area, or none, in Home Assistant.
- Thank you all for your suggestions, translations and reports!

## 0.19.106

- **Scenes in the light window (#416):** opening a light now shows the scenes of its room, for example from Philips Hue, and the scenes that include this light. It also works when the light is off.
- **"Live" label in the camera window (#413):** it appears when the Home Assistant player is really showing live video.
- **Tidier on narrow phones:** section headings in Home comfort and Security fit the screen, and the labels in the tab headers line up with the value below them (PR #415).
- **Icon of the Polish "Dobranoc" (Good night) scene:** a moon instead of a sunrise.
- Thank you all for your suggestions, translations and reports!

## 0.19.105

- PL: **Energia na żywo w nagłówku (PR #414):** nagłówek zakładki Energia pokazuje teraz Twój dom z panelami, baterią, samochodem i siecią, z aktualnymi wartościami i kierunkiem przepływu. Rysowane jest tylko to, co masz. Domy bez paneli, baterii, samochodu i mierzonych urządzeń widzą dotychczasowy obrazek.
- EN: **Live energy in the header (PR #414):** the header of the Energy tab now shows your home with its solar panels, battery, car and grid, with current values and the direction of the flow. Only what you have is drawn. Homes without solar, battery, car or measured devices keep the previous picture.
- PL: **Diagram przepływu energii można wyłączyć:** Ustawienia → Czujniki energii → Diagram przepływu energii. Domyślnie jest widoczny.
- EN: **The energy flow diagram can be turned off:** Settings → Energy sensors → Energy flow diagram. It is visible by default.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.104

- PL: **Pogoda na wąskich telefonach:** godzina zachodu słońca i inne wartości nie rozpadają się już na pojedyncze litery. Gdy brakuje miejsca, przechodzą w całości pod nazwę. Ikony w nagłówkach tych kafelków nie są już spłaszczone na większości telefonów.
- EN: **Weather on narrow phones:** the sunset time and other values no longer break into single letters. When there is no room, they move below their name in one piece. The icons in these tile headers are no longer squeezed on most phones.
- PL: **Własne ikony sprzętów (#372):** pralka, suszarka, zmywarka, ekspres do kawy i odkurzacz mają teraz różne ikony na kartach i w powiadomieniach o końcu programu.
- EN: **Own appliance icons (#372):** the washer, dryer, dishwasher, coffee machine and robot vacuum now have different icons on their cards and in the "finished" notices.
- PL: **Budowanie na GitHubie (#398):** naprawiony automat, który robi zrzuty ekranu i sprawdza pliki wydania.
- EN: **Builds on GitHub (#398):** fixed the workflow that takes the screenshots and checks the release files.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.103

- PL: **Kamery Arlo na żywo (#405):** okno kamery, także po dzwonku, pokazuje obraz na żywo z odtwarzacza Home Assistant zamiast ostatniego nagrania. Dla innych kamer możesz to włączyć w ustawieniach kamery; domyślnie działają jak dotąd.
- EN: **Arlo cameras live (#405):** the camera window, also after a doorbell press, shows the live picture from the Home Assistant player instead of the last recording. You can turn this on for other cameras in the camera's settings; by default they work as before.
- PL: **Statystyki ładowania auta (#371):** czujniki energii, kosztu i liczby ładowań wybierzesz teraz w Ustawienia → Energia, osobno dla każdego auta, bez YAML. Dotychczasowy YAML działa dalej.
- EN: **Car charging statistics (#371):** you can now choose the energy, cost and session sensors in Settings → Energy, separately for each car, without YAML. Existing YAML keeps working.
- PL: **Nowy rysunek Pogody (PR #404):** stacja pogodowa, duże słońce, księżyc albo chmura, termometr z prawdziwą temperaturą i kompas z kierunkiem wiatru.
- EN: **New Weather drawing (PR #404):** a weather station, a large sun, moon or cloud, a thermometer with the real temperature and a compass with the wind direction.
- PL: **Nowy rysunek pompy ciepła (PR #408):** jednostka zewnętrzna, dom z grzejnikiem, COP i temperatura termostatu na zakładce Ogrzewanie.
- EN: **New heat pump drawing (PR #408):** the outdoor unit, a house with a radiator, COP and the thermostat temperature on the Heating tab.
- PL: **Bezpieczniejsze budowanie (#398):** narzędzia na GitHubie mają stałe, sprawdzone wersje.
- EN: **Safer builds (#398):** the tools used on GitHub now have fixed, checked versions.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.102

- PL: **Dzwonek Arlo (#405, PR #411):** naciśnięcie dzwonka z integracji Aarlo („Ding”) otwiera kamerę, także po zmianie nazwy czujnika.
- EN: **Arlo doorbell (#405, PR #411):** pressing a doorbell from the Aarlo integration ("Ding") opens the camera, also when the sensor has another name.
- PL: **Okno światła (PR #410):** suwak jasności nie wystaje już z prawej strony.
- EN: **Light window (PR #410):** the brightness slider no longer sticks out on the right.
- PL: **Szczegóły w Home Assistant (PR #409):** w oknach urządzeń to teraz zębatka obok × w prawym górnym rogu.
- EN: **Details in Home Assistant (PR #409):** in the device windows this is now a gear next to the × in the top-right corner.
- PL: **Wybór ikony (PR #406):** ikona jest widoczna obok swojej nazwy, więc łatwiej ją znaleźć.
- EN: **Choosing an icon (PR #406):** each icon is shown next to its name, so it is easier to find.
- PL: **Zakupy i Zadania (PR #407):** × do zamknięcia jest zawsze widoczny u góry okna. W Ustawienia → Dom i domownicy możesz ukryć kupione i zrobione pozycje; domyślnie są widoczne jak dotąd.
- EN: **Shopping and Tasks (PR #407):** the × to close always stays at the top of the window. In Settings → Home and household you can hide bought and done items; by default they are shown as before.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.101

- PL: **Czcionka bez Google (#397):** Inter Tight jest teraz w wydaniu i wczytuje się z Twojego Home Assistanta. Aura nie łączy się z Google Fonts, a wygląd się nie zmienia.
- EN: **Font without Google (#397):** Inter Tight now comes with the release and loads from your own Home Assistant. Aura does not contact Google Fonts, and the look stays the same.
- PL: **Plan ogrzewania: dni tygodnia (#393):** każdy okres „Ciepło” ma swoje dni i przycisk „Cały dzień”, wspólnie albo dla pokoju. Da się ustawić np. od piątku 17:00 do niedzieli 12:00. Dotychczasowe plany działają bez zmian.
- EN: **Heating plan: days of the week (#393):** every Warm period has its own days and an "All day" button, for all rooms or for one room. You can set, for example, Friday 17:00 to Sunday 12:00. Existing plans work as before.
- PL: **Plan ogrzewania: ręczne zmiany w Harmonogramie są bezpieczne:** gdy ktoś zmienił godziny w pomocniku w Home Assistant, kafelek je pokazuje, a Aura pyta, zanim je zastąpi albo usunie.
- EN: **Heating plan: manual edits in the Schedule helper are safe:** if someone changed the times in Home Assistant, the tile shows them and Aura asks before replacing or deleting them.
- PL: **Plan ogrzewania:** przyciski pokoju w oknie planu nie przełączają już zakładki w tle na Pokoje, a kafelek nie podaje północy jako zmiany, gdy ciepło trwa dalej.
- EN: **Heating plan:** the room buttons in the plan window no longer switch the tab behind it to Rooms, and the tile no longer shows midnight as a change when Warm continues.
- PL: **Przyciski bramy przy kamerze (#392):** w Ustawienia → Urządzenia wybierzesz do 3 przycisków bramy, furtki albo garażu. Są pod obrazem kamery i w oknie na żywo. Pierwsze stuknięcie tylko pyta, drugie otwiera.
- EN: **Gate buttons on the camera (#392):** in Settings → Devices you can pick up to 3 buttons for a gate, door or garage. They are under the camera picture and in the live window. The first tap only asks, the second one opens.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.100

- PL: **Plan ogrzewania: ręczne zmiany są bezpieczne (#396):** gdy ktoś zmienił automatyzację planu w Home Assistant, Aura już jej po cichu nie nadpisuje. Kafelek o tym mówi, a zapis i usunięcie planu najpierw pytają. Błędy Home Assistant są widoczne i niczego nie kasują po drodze.
- EN: **Heating plan: manual edits are safe (#396):** if someone changed the plan automation in Home Assistant, Aura no longer replaces it silently. The tile says so, and saving or deleting the plan asks first. Home Assistant errors are shown and nothing is removed halfway.
- PL: **Plan ogrzewania: widać prawdziwe godziny (#400):** gdy okresy „Ciepło” się łączą, okno od razu to mówi, a kafelek pokazuje godziny, które dostaje Home Assistant. Okres do 00:00 daje się zapisać.
- EN: **Heating plan: shows the real hours (#400):** when Warm periods join together, the window says so at once and the tile shows the hours Home Assistant gets. A period ending at 00:00 can be saved.
- PL: **Kamera po dzwonku (PR #399):** wygaszacz nie zatrzymuje już obrazu na żywo, a kamera otwarta później ręcznie nie zamyka się sama po 3 minutach.
- EN: **Doorbell camera (PR #399):** the screensaver no longer stops the live picture, and a camera you open by hand later no longer closes by itself after 3 minutes.
- PL: **Dzwonki Eufy:** naciśnięcie dzwonka („Ringing”) otwiera kamerę, a wyciszenie (Snooze) nie jest już brane za dzwonek.
- EN: **Eufy doorbells:** pressing the bell ("Ringing") opens the camera, and Snooze is no longer taken for a ring.
- PL: **Płynniejsze zakładki i spokojne górne menu (PR #402):** kafelki pojawiają się płynniej, zwłaszcza na telefonie, a treść nie skacze, gdy górne menu się przykleja.
- EN: **Smoother tabs and a steady top menu (PR #402):** tiles appear more smoothly, especially on phones, and the content no longer jumps when the top menu sticks.
- PL: **Ikony Brama i Garaż (PR #395):** do wyboru dla urządzeń, wirtualnych urządzeń i własnych kafelków.
- EN: **Gate and Garage icons (PR #395):** available for devices, virtual devices and your own tiles.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.99

- PL: **Głos kuli: pytanie uzupełniające (PR #394):** gdy odpowiedź jest jeszcze na ekranie, ponowne przytrzymanie kuli od razu słucha następnego pytania. Gdy kula słucha, myśli albo mówi, przytrzymanie nadal ją zatrzymuje.
- EN: **Orb voice: follow-up questions (PR #394):** while the answer is still on screen, holding the orb again listens for the next question straight away. Holding while it listens, thinks or speaks still stops it.
- PL: **Głos kuli bez „Myślę…” w nieskończoność (PR #394):** gdy Home Assistant zamilknie po nagraniu, po 60 s pojawia się „Asystent nie odpowiada”.
- EN: **Orb voice without endless "Thinking…" (PR #394):** if Home Assistant goes quiet after the recording, "The assistant is not responding" appears after 60 s.
- PL: **Głos kuli nie ucina zdania po 12 s (PR #394):** o końcu nagrania decyduje Home Assistant (najwyżej 15 s), Aura przerywa dopiero po 20 s.
- EN: **Orb voice no longer cuts you off after 12 s (PR #394):** Home Assistant decides when you are done (at most 15 s); Aura only steps in after 20 s.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.98

- PL: **Wirtualne urządzenia na Domu i Energii (#391):** w trybie *Dostosuj* przycisk *+ Dodaj kafelek* na Domu, Energii i innych wbudowanych zakładkach pokazuje teraz wirtualne urządzenia. Kafelek to ta sama karta co w pokoju, a urządzenie zostaje też w swoim pokoju.
- EN: **Virtual devices on Home and Energy (#391):** in *Customise* mode, *+ Add tile* on Home, Energy and the other built-in tabs now lists your virtual devices. The tile is the same card as in the room, and the device stays in its room too.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.97

- PL: **Kamera po dzwonku:** po naciśnięciu dzwonka (UniFi, Ring, Nest, Reolink, DoorBird i inne) otwiera się podgląd kamery na żywo, na każdej zakładce. Aura bierze kamerę z tego samego urządzenia albo jedyną kamerę w pokoju dzwonka. *Ustawienia → Urządzenia → Kamera po dzwonku* pozwala wybrać inną kamerę albo to wyłączyć. Okno nie przerywa innego otwartego okna i zamyka się samo po 3 minutach.
- EN: **Doorbell camera:** when the doorbell is pressed (UniFi, Ring, Nest, Reolink, DoorBird and others), the live camera view opens on every tab. Aura takes the camera of the same device, or the only camera in the doorbell's room. *Settings → Devices → Doorbell camera* lets you pick another camera or turn it off. The window never interrupts another open window and closes by itself after 3 minutes.
- PL: **Kilka przedziałów w planie ogrzewania (#393):** przycisk *+ Dodaj godziny* pozwala ustawić do trzech okresów „Ciepło” na dobę, np. 6–8 i 17–20, dla wszystkich pokoi albo dla jednego pokoju z własnymi godzinami.
- EN: **Several periods in the heating plan (#393):** the *+ Add hours* button sets up to three Warm periods a day, e.g. 6–8 and 17–20, for all rooms or for one room with its own hours.
- PL: **Pisanie w Ustawieniach:** zmiana jakiejkolwiek wartości w domu nie przerysowuje już Ustawień w trakcie pisania, więc kursor nie ucieka z pola wyszukiwania ani innych pól tekstowych.
- EN: **Typing in Settings:** a live value changing elsewhere in the house no longer redraws Settings while you type, so the cursor stays in the search field and other text fields.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.96

- PL: **Główny termostat zamiast głowicy (#388):** przy Hive i podobnych systemach Aura brała jako kocioł głowicę grzejnikową z pierwszego pokoju. Teraz wybiera termostat, który ma też ciepłą wodę albo „thermostat” / „boiler” w nazwie, a głowice (TRV) odpadają. Nowy wybór *Ustawienia → Ogrzewanie → Główny termostat* pozwala wskazać go ręcznie, bez YAML.
- EN: **Main thermostat instead of a radiator TRV (#388):** with Hive and similar systems Aura took a radiator TRV from the first room as the boiler. It now picks the thermostat that also has hot water, or "thermostat" / "boiler" in its name, and skips TRVs. The new *Settings → Heating → Main thermostat* choice lets you pick it yourself, no YAML needed.
- PL: **Temperatura pokoju bez prognozy pogody (#388):** czujniki serwisów pogodowych (OpenWeatherMap, AccuWeather, Met.no i inne) oraz temperatura odczuwalna, punkt rosy i wind chill nie są już brane jako temperatura pokoju, także gdy urządzenie pogody stoi w obszarze pokoju.
- EN: **Room temperature without the weather service (#388):** sensors from weather services (OpenWeatherMap, AccuWeather, Met.no and others) and apparent / feels-like temperature, dew point and wind chill are no longer used as a room temperature, also when the weather device sits in a room's area.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.95

- PL: **Karta rekuperatora (#385):** rekuperator (HRV / ERV, np. ThesslaGreen AirPack, Zehnder ComfoAir) jest teraz jedną kartą urządzenia w swoim pokoju. Pokazuje tylko to, co urządzenie ma: tryb (do zmiany na karcie), zasilanie, bieg − / +, Boost i Nieobecność, powietrze zewnętrzne, nawiewane, wywiewane i wyrzucane, przepływ nawiewu i wywiewu, bypass, GWC, filtr i aktywne alarmy. Aura rozpoznaje go sama, a w Ustawieniach encja wentylatora ma nową kategorię *Rekuperator*. Termostat rekuperatora nie liczy się już jako ogrzewanie w Klimacie.
- EN: **Ventilation unit card (#385):** a heat-recovery ventilation unit (HRV / ERV, for example ThesslaGreen AirPack or Zehnder ComfoAir) now shows as one device card in its room. It shows only what the unit has: mode (change it on the card), power, fan speed − / +, Boost and Away, outdoor, supply, extract and exhaust air, supply and extract airflow, bypass, ground heat exchanger, filter and active alarms. Aura finds the unit on its own, and in Settings a fan entity has a new *Ventilation unit* category. The unit's thermostat no longer counts as heating on Climate.
- PL: **Ładowanie auta na diagramie energii (PR #386):** moc ładowania liczy się tylko z jednego właściwego czujnika na auto lub ładowarkę, tylko gdy auto naprawdę się ładuje i tylko w domu. Auto stojące albo ładujące się poza domem nie zawyża już zużycia domu.
- EN: **Car charging in the energy diagram (PR #386):** charging power now comes from one matching sensor per car or charger, only while the car is really charging, and only at home. An idle car or one charging away no longer inflates the home total.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.94

- PL: **Okres rozliczeniowy co miesiąc (#359):** w *Energia → Ustawienia kosztów energii* jest pole *Powtarzaj co miesiąc*. Po końcu okresu Aura sama przesuwa obie daty o miesiąc (np. 15.11–14.12 → 15.12–14.01), więc nie trzeba ich zmieniać co miesiąc. Nowy przycisk *Wyczyść daty* usuwa daty na każdym urządzeniu, także w aplikacji HA na iOS, gdzie przycisk kalendarza nie czyścił pola.
- EN: **Billing period every month (#359):** *Energy → Energy cost settings* has a *Repeat every month* option. After the period ends, Aura moves both dates on by a month (for example 15.11–14.12 → 15.12–14.01), so you no longer change them by hand. A new *Clear dates* button removes the dates on every device, also in the HA app on iOS, where the calendar's Clear button did not empty the field.
- PL: **Bułgarski:** poprawione nazwy zużycia w okresie rozliczeniowym.
- EN: **Bulgarian:** improved wording for consumption in the billing period.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.93

- PL: **Liczniki dzienne w Ustawieniach (#354):** w *Ustawienia → Energia → Liczniki dzienne* wybierasz z listy czujniki do kafelków *Prąd dziś* i *Gaz dziś* (zużycie, koszt, opłata stała, stawka gazu; np. z Octopus Energy). Nie trzeba panelu Energia w HA ani YAML. Kafelek *Gaz dziś* pokazuje też opłatę stałą za gaz. Klucze YAML `energy_page` działają dalej, a wybór w Ustawieniach wygrywa.
- EN: **Daily meters in Settings (#354):** in *Settings → Energy → Daily meters* pick the sensors for the *Electricity today* and *Gas today* tiles (usage, cost, standing charge, gas rate; for example from Octopus Energy). No HA Energy dashboard or YAML needed. The *Gas today* tile also shows the gas standing charge. YAML `energy_page` keys still work, and the Settings choice wins.
- PL: **Karta robota sprzątającego (#380):** pokazuje teraz także `filter`, `water_full` i własne wiersze `rows`, tak jak inne karty urządzeń. Niedostępne odczyty są pomijane, przyciski bez zmian.
- EN: **Robot vacuum card (#380):** now also shows `filter`, `water_full` and your own `rows`, like other device cards. Unavailable readings are left out; the buttons are unchanged.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.92

- PL: **Kolor i barwa światła w okienku światła (#376):** dla świateł, które to obsługują, okienko światła ma suwak barwy bieli (od ciepłej do zimnej, w zakresie podanym przez światło), suwak koloru i 6 gotowych kolorów. Proste żarówki wyglądają jak dotąd, a światła *Tylko podgląd* nie dostają tych przycisków.
- EN: **Colour and white temperature in the light window (#376):** for lights that support it, the light window has a white temperature slider (warm to cool, within the light's own range), a colour slider and 6 quick colours. Simple bulbs look the same as before, and *View only* lights get no such controls.
- PL: **Liczba pojedyncza w nagłówku Pokoi i poprawki rumuńskie (#377):** nagłówek *Światła* na zakładce *Pokoje* ma osobną formę dla 1 (np. „1 light on”, po polsku „1 wł. światło”, „3 wł. światła”), a po rumuńsku od 20 dochodzi „de” („20 de lumini aprinse”). Rumuński używa teraz wszędzie „aprinsă / aprinse”.
- EN: **Singular in the Rooms header and Romanian fixes (#377):** the *Lights* header on the *Rooms* tab has its own form for 1 (for example "1 light on"), and Romanian adds "de" from 20 ("20 de lumini aprinse"). Romanian now uses "aprinsă / aprinse" everywhere.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.91

- PL: **Kafelek Zadania na Domu (#374):** nowy, opcjonalny kafelek dla wybranych list zadań z HA (np. *Obowiązki*). Pokazuje się dopiero po wybraniu list w *Ustawienia → Karty na ekranie głównym → Zadania* albo w YAML `task_lists`, więc istniejące pulpity się nie zmieniają. Liczy otwarte zadania, wyróżnia zadania po terminie i na dziś, a okienko (jak przy Zakupach) sortuje zadania według terminu z opisem *Dziś*, *Jutro* albo datą. Karta Zakupy bez zmian; przy automatycznym doborze pomija listy wybrane do Zadań.
- EN: **Tasks tile on Home (#374):** a new optional tile for chosen HA to-do lists (for example *Chores*). It appears only after choosing lists in *Settings → Home screen cards → Tasks* or with YAML `task_lists`, so existing dashboards do not change. It counts open tasks, highlights overdue and due today, and its window (like Shopping) sorts tasks by due date with *Today*, *Tomorrow* or the date. The Shopping card is unchanged; when it picks lists by itself it leaves out the lists chosen for Tasks.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.90

- PL: **Szybkie poziomy jasności świateł (#373):** w trybie *Dostosuj* po stuknięciu ściemnianego światła można dodać własne poziomy jasności (1–100%, najwyżej 12). Przyciski pojawiają się na kafelku światła i w jego okienku; przy zgaszonym świetle stuknięcie zapala je od razu z tą jasnością. Domyślne poziomy dla wszystkich lub wybranych świateł można też ustawić w YAML `brightness_presets`. Zasady *Tylko podgląd* i *Pytaj przed przełączeniem* działają jak dotąd.
- EN: **Quick brightness levels for lights (#373):** in *Customise*, tap a dimmable light to add your own brightness levels (1–100%, up to 12). They show as buttons on the light tile and in the light window; on a switched-off light a tap turns it on at that level. Defaults for all or selected lights can also be set with YAML `brightness_presets`. *View only* and *Confirm before switching* work as before.
- PL: **Statystyki ładowania dla każdego auta (#371):** przy aucie w `energy_page.ev` można wpisać gotowe czujniki HA: `charge_energy`, `charge_cost`, `charge_sessions`, `charge_solar`, `charge_grid` i okres `charge_period`. Karta auta pokazuje wtedy blok *Statystyki ładowania* (energia, koszt, liczba ładowań, średni koszt za kWh tylko z tego samego okresu, energia z PV i z sieci, udział PV). Brak odczytu nie jest pokazywany jako 0, a wpis bez `soc` (np. wspólna ładowarka) jest podpisany jako ładowarka.
- EN: **Charging statistics per car (#371):** each car in `energy_page.ev` can now use existing HA sensors: `charge_energy`, `charge_cost`, `charge_sessions`, `charge_solar`, `charge_grid` and a `charge_period`. The car card then shows a *Charging statistics* block (energy, cost, sessions, average cost per kWh only from the same period, solar and grid energy, solar share). Missing readings are never shown as 0, and an entry without `soc` (for example a shared wallbox) is labelled as a charger.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.89

- PL: **Zakładki w menu na telefonach:** poprawiono układ wierszy w *Ustawienia → Zakładki w menu* (i sąsiednich listach w Ustawieniach) na wąskich ekranach, dzięki czemu przełącznik włączania/wyłączania po prawej stronie mieści się w kafelku i nie jest ucinany poza ekranem.
- EN: **Settings menu tabs on phones:** fixed row sizing and spacing in *Settings → Tabs in menu* (and matching Settings lists) on narrow screens so the right-hand on/off toggle fits inside the tile instead of clipping off-screen.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.88

- PL: **Nawigacja ze stanu kuli (czarny ekran po stuknięciu w Światła):** stuknięcie wiersza *Światła* w podglądzie stanu domu po naciśnięciu kuli przenosi teraz do zakładki *Pokoje* (`rooms`) zamiast nieistniejącej zakładki `lights`, a `navigate()` chroni przed przejściem na nieznaną stronę.
- EN: **Orb home status navigation (black screen when tapping Lights):** tapping the *Lights* row in the orb's *Home status* list now opens the *Rooms* tab (`rooms`) instead of a non-existent `lights` page, and `navigate()` guards against unknown page targets.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.87

- PL: **Liczba pojedyncza i mnoga dla włączonych świateł (#364):** rozdzielono formę dla `1` i dla reszty liczb na kafelku *Światła*, w pigułce u góry Domu, w *Stanie domu* i na kafelkach pięter (np. po bułgarsku `1 включена` / `2 включени`, 1796 tekstów w 17 językach).
- EN: **Singular and plural forms for lights on (#364):** separated the `1` form from `0 / 2+` on the Home *Lights* tile, top status chip, *Home status* list, and floor summaries (e.g. Bulgarian `1 включена` / `2 включени`, 1796 strings across 17 languages).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.86

- PL: **Tłumaczenie węgierskie (#360):** poprawiono i odświeżono tłumaczenie karty na język węgierski (`Magyar`).
- EN: **Hungarian translation (#360):** reviewed and improved the Hungarian (`Magyar`) translation.
- PL: **Kompas wiatru na telefonach (#362):** przeniesiono kompas wiatru na zakładce *Pogoda* do wiersza nagłówka, dzięki czemu na wąskich ekranach telefonów nie nachodzi już na prędkość wiatru.
- EN: **Wind compass on phones (#362):** moved the wind compass on the *Weather* tab into the label row so it no longer overlaps the wind speed on narrow phone screens.
- PL: **Skróty do innych pulpitów HA w menu (#363):** skróty w menu nie znikają już po przeładowaniu strony przy ładowaniu języka z pliku, a pusta lista w ustawieniach konta nie blokuje skrótów z YAML `menu_links`.
- EN: **Menu shortcuts to HA dashboards (#363):** shortcuts in the menu no longer disappear after a page reload when loading an external language file, and an empty account list no longer blocks YAML `menu_links`.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.85

- PL: **Język bułgarski (#358):** dodano pełne tłumaczenie karty i wersji demo na język bułgarski (`Български`, 1795 tekstów).
- EN: **Bulgarian translation (#358):** added full Bulgarian (`Български`) support for the card and demo (1795 strings).
- PL: **Ustawienia kosztów energii:** poprawiono podświetlenie przycisku *Z panelu Energia HA* przy włączonym panelu Energia w Home Assistant (zamiast *Brak*) oraz odświeżanie statystyk po jego wyborze.
- EN: **Energy cost settings:** fixed *From the HA Energy dashboard* staying highlighted when the HA Energy dashboard is active (instead of showing *None* as selected) and refreshing stats on selection.
- PL: **Nagłówki sekcji w pokojach (#351):** poprawiono działanie przycisków *Zmień nazwę*, *Ukryj nagłówek* / *Pokaż nagłówek* i własnych podnagłówków w trybie edycji pokoju (m.in. dla sekcji *Urządzenia* i *Dodatkowe kafelki*) oraz zapis klawiszem `Enter`.
- EN: **Room section headings (#351):** fixed *Rename*, *Hide header* / *Show header* and custom sub-headers in room edit mode (including *Devices* and *Extra tiles*) as well as saving with `Enter`.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.84

- PL: **Brak białego błyśnięcia przy odświeżaniu:** motyw (`dark` / `light`) jest nakładany od razu przy pierwszym rysowaniu karty i zapamiętywany lokalnie dla trybu automatycznego, więc odświeżenie w ciemnym motywie nie mruga już na biało.
- EN: **No white flash on reload:** the theme (`dark` / `light`) is applied immediately on initial mount and cached locally for Auto mode, preventing a brief white flash when refreshing the dashboard in dark mode.
- PL: **Okres rozliczeniowy w kosztach energii (#359):** w *Ustawieniach kosztów energii* można wskazać datę początku i końca okresu rozliczeniowego — zużycie, koszt i średni koszt dzienny liczą się wtedy dla wybranego zakresu zamiast miesiąca kalendarzowego.
- EN: **Custom billing period in Energy costs (#359):** *Energy cost settings* now lets you pick a billing period start and end date so total consumption, cost and average daily cost are calculated for that range instead of the calendar month.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.83

- PL: **Taryfy dynamiczne i „Tibber Price & Planning” (#357):** wykres cen prądu i statystyki dnia obsługują teraz `outlook_hours` (`price_mean` / `price_median`), a kafelek *Cena prądu* na *Energii* obsługuje `el_price`, kolorową plakietkę poziomu ceny (`el_level`), kierunek trendu (`el_trend`) oraz prognozę na najbliższe godziny (`el_outlook`).
- EN: **Dynamic electricity prices & “Tibber Price & Planning” (#357):** the electricity price chart and day stats now read `outlook_hours` (`price_mean` / `price_median`), and the *Electricity price* tile on *Energy* supports `el_price`, a colour-coded price level badge (`el_level`), trend arrows (`el_trend`) and next-hours outlook (`el_outlook`).
- PL: **Falownik wyłączający się w nocy (#328):** przy włączonym przełączniku w Ustawieniach po zachodzie słońca za `0 W` do bilansu domu liczy się każdy brak odczytu liczbowego z czujnika PV (także `'null'`, `'offline'` czy zsumowane czujniki `power.sum`).
- EN: **Inverter shutting down at night (#328):** when enabled in Settings, any non-numeric PV power state after sunset (including `'null'`, `'offline'` and summed PV power sensors) now counts as `0 W` for household consumption.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.82

- PL: **Nowe piktogramy pokoi:** dodano rysunki dla garderoby (*Ankleide / Dressing room*), spiżarni (*Speisekammer / Pantry*), warsztatu (*Werkstatt / Workshop*) i sauny (*Sauna / Spa*) oraz rozszerzono rozpoznawanie nazw we wszystkich obsługiwanych językach także dla biura (*Büro / Office*), piwnicy (*Keller / Basement*) i poddasza (*Dachgeschoss / Attic*).
- EN: **New room pictograms:** added room artwork for dressing room (*Ankleide / Wardrobe*), pantry (*Speisekammer*), workshop (*Werkstatt*) and sauna (*Spa*), and expanded multi-language name matching across all supported languages for office (*Büro*), basement (*Keller*) and attic (*Dachgeschoss*).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.81

- PL: **Kafelek-link do innego pulpitu HA (#355):** poprawiono stuknięcie oraz obsługę klawiatury (`Enter` i `Spacja`) na kafelku *Skrót do pulpitu HA*, dzięki czemu otwiera wskazaną stronę w Home Assistantcie także po kliknięciu z zakładki.
- EN: **HA dashboard link tile (#355):** fixed tapping and keyboard activation (`Enter` and `Space`) on the *HA dashboard shortcut* tile so it opens the target Home Assistant page from any tab.
- PL: Dziękuję wszystkim za zgłoszenia i testy!
- EN: Thank you all for your reports and testing!

## 0.19.80

- PL: **Sport — stabilne logo przy odliczaniu:** odliczanie do kolejnego meczu aktualizuje już tylko same cyfry w miejscu, dzięki czemu herby drużyn nie mrugają ani nie skaczą co sekundę.
- EN: **Sport — steady team logos during countdown:** the next-match countdown now updates only the digits in place, so team crests no longer flicker or jump every second.
- PL: **Kafelek „Wczoraj” (#352):** dodano brakujące tłumaczenie etykiety *Pobór z sieci* we wszystkich językach oraz rozdzielono pobór z sieci od całkowitego poboru domu (przy PV i magazynie oba wiersze pokazują właściwe wartości).
- EN: **“Yesterday” card (#352):** added the missing translation for *Grid import* across all languages and separated grid import from total home use (with solar and battery both rows show their own readings).
- PL: **Kafelek-link do innego pulpitu HA (#350):** w trybie *Dostosuj* (`+ Dodaj kafelek`) na zakładce *Ogrzewanie* oraz pozostałych wbudowanych zakładkach można dodać kafelek-skrót z nazwą, ikoną i ścieżką zaczynającą się od `/`.
- EN: **HA dashboard link tile (#350):** in *Customise* (`+ Add tile`) on the *Heating* tab and other built-in tabs you can add a shortcut tile with a name, icon and path starting with `/`.
- PL: **Nagłówki sekcji w trybie Dostosuj (#351):** w trybie edycji każdy nagłówek sekcji (np. *Dodatkowe kafelki*, *Urządzenia*, *Światła*) można przemianować albo ukryć sam nagłówek bez ukrywania kafelków.
- EN: **Section headings in Customise (#351):** in edit mode any section heading (for example *Extra tiles*, *Devices*, *Lights*) can be renamed or hidden on its own without hiding its tiles.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.79

- PL: **Przejrzysty „Stan domu” po stuknięciu kuli (#282):** gdy nie ma aktywnego zdarzenia ani własnego czujnika statusu kuli, stuknięcie kuli pokazuje czytelną listę wierszy z ikoną, kolorem ważności i bezpośrednim przejściem do baterii, świateł, klimatu lub ochrony (zamiast jednej długiej linii tekstu).
- EN: **Clear “Home status” on orb tap (#282):** when there is no active event or custom orb status sensor, tapping the orb shows a clear row list with icons, alert/warning tones and direct navigation to batteries, lights, climate or security (instead of one long text line).
- PL: **Falownik wyłączający się w nocy (#328):** w *Ustawienia → Energia → Czujniki energii* dodano przełącznik *Falownik wyłącza się w nocy*, dzięki któremu niedostępny lub nieznany czujnik PV po zachodzie słońca liczy się jako 0 W do bilansu domu bez potrzeby wpisywania YAML-a.
- EN: **Inverter shutting down at night (#328):** *Settings → Energy → Energy sensors* adds an *Inverter shuts down at night* toggle so an unavailable or unknown PV sensor after sunset counts as 0 W for household consumption without YAML configuration.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.78

- PL: **Górny pasek zakładek (PR #347):** częściowo widoczne zakładki przy krawędziach przewijanego paska nie są już ukrywane pustą luką, tylko zostają klikalne i łagodnie wygasają na krawędzi.
- EN: **Top navigation bar (PR #347):** partly visible tabs at the edges of a scrolled bar are no longer hidden with an empty gap, staying clickable with a soft edge fade instead.
- PL: **Czujnik stanu kuli (#190):** w *Ustawienia → Dom i domownicy → Czujnik stanu kuli* można wybrać czujnik z Home Assistanta (np. ze stanami `OK`, `WARNING`, `ERROR`), który steruje kolorem kuli, podpisem pod kulą i opisem po jej stuknięciu.
- EN: **Orb status sensor (#190):** in *Settings → Home and household → Orb status sensor* you can pick a Home Assistant sensor (for example with `OK`, `WARNING`, `ERROR` states) to control the orb colour, caption and details when tapped.
- PL: **Dzisiejszy ruch z kamer (#189):** na zakładce *Ochrona* dodano sekcję *Dzisiejszy ruch z kamer* pokazującą listę dzisiejszych wykryć z miniaturami kamer i godziną (z obsługą trybiku *Dostosuj*).
- EN: **Today’s camera motion (#189):** the *Security* tab adds a *Today’s camera motion* section listing today’s detections with camera thumbnails and timestamps (supporting the *Customise* gear).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.77

- PL: **Skróty w menu do innych pulpitów HA (#190):** w *Ustawienia → Zakładki w menu → Skróty do innych pulpitów HA* można dodać do 8 własnych przycisków (nazwa, ścieżka zaczynająca się od `/`, ikona lub obrazek), które otwierają inne pulpity i strony Home Assistanta bezpośrednio z menu Aury.
- EN: **Menu shortcuts to other HA dashboards (#190):** in *Settings → Menu tabs → Shortcuts to other HA dashboards* you can add up to 8 custom buttons (name, path starting with `/`, icon or picture) that open other Home Assistant dashboards and pages directly from the Aura menu.
- PL: **Kafelek „Wczoraj” na Domu (#189):** w *Ustawienia → Dom → Karty na Domu* oraz trybikiem *Dostosuj* na Domu można włączyć małą kartę *Wczoraj* z wczorajszym kosztem prądu, poborem z sieci i czujnikiem COP; stuknięcie otwiera zakładkę *Energia*.
- EN: **“Yesterday” card on Home (#189):** in *Settings → Home → Home screen cards* and via the Home *Customise* gear you can enable a compact *Yesterday* card showing yesterday’s electricity cost, grid import and COP sensor; tapping it opens the *Energy* tab.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.76

- PL: **Asystent głosowy pod kulą (#289):** w *Ustawienia → Dom → Asystent głosowy* można włączyć rozmowę z asystentem HA po przytrzymaniu kuli (albo prawym kliku na komputerze; domyślnie wyłączone). Kula może słuchać, pulsować i odpowiadać głosem (także wybranym głosem TTS) albo otworzyć okno Assist z Home Assistanta.
- EN: **Voice assistant on the orb (#289):** in *Settings → Home → Voice assistant* you can enable talking to your HA voice assistant by holding the orb (or right-clicking on a computer; off by default). The orb can listen, pulse and answer aloud (including a chosen TTS voice) or open Home Assistant's Assist dialog.
- PL: **Kolumny na pozostałych zakładkach i kompaktowe karty „Teraz” (#323):** w *Ustawienia → Wygląd → Ten ekran* dodano osobny wybór liczby kolumn (Automatycznie / 3 / 4 / 5) dla pozostałych zakładek na szerokim ekranie, a w *Ustawienia → Dom → Karty na Domu* opcjonalny rozmiar *Kompaktowy* dla kart „Teraz”.
- EN: **Columns on other tabs and compact “Now” cards (#323):** *Settings → Appearance → This screen* adds a separate column count (Automatic / 3 / 4 / 5) for other tabs on wide screens, and *Settings → Home → Home screen cards* adds an optional *Compact* size for “Now” cards.
- PL: **Kamery w pokojach i „Gaz dziś” (#319, #316):** czas odświeżania migawek kamer w pokojach można ustawić w *Ustawienia → Pokoje i piętra* (10 s / 30 s / 60 s) oraz w YAML (`camera_refresh`, `refresh` per kamera). Kafelek „Gaz dziś” pokazuje podpowiedź przy braku odczytu, obsługuje `energy_page.gas_today_m3`, a w README dodano tabelę wbudowanych pól urządzeń.
- EN: **Room cameras and “Gas today” (#319, #316):** room camera snapshot refresh can be set in *Settings → Rooms and floors* (10 s / 30 s / 60 s) and in YAML (`camera_refresh`, per-camera `refresh`). “Gas today” shows a hint when no reading is available, supports `energy_page.gas_today_m3`, and the README lists built-in device fields.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.75

- PL: **Kamera na żywo na Ochronie (#68, #318):** po włączeniu kamer na żywo zakładka Ochrona odtwarza jedną widoczną kamerę we wbudowanym odtwarzaczu Home Assistanta, pokazuje migawkę do czasu startu obrazu i wraca do niej przy błędzie lub opuszczeniu widoku. W README doprecyzowano też, kiedy zatrzymuje się strumień kamery na Domu na tabletach ściennych.
- EN: **Live camera on Security (#68, #318):** with live cameras turned on, the Security tab plays one visible camera with Home Assistant's native player, keeps the snapshot visible until video starts, and falls back to it if playback fails or leaves the screen. The README also clarifies when Home camera streams stop on wall tablets.
- PL: **Wskaźnik czujnika na kafelku pokoju (#70):** w dostosowaniu pokoju można przypisać dowolny `binary_sensor` z Home Assistanta; kafelek pokoju na Domu i w Pokojach pokazuje jego nazwę, gdy czujnik jest w stanie `on`.
- EN: **Binary sensor indicator on room tiles (#70):** in room customisation you can assign any Home Assistant `binary_sensor`; the room tile on Home and Rooms shows its name while the sensor is `on`.
- PL: **Ogrzewanie: pompy ciepła z samych czujników i dwa obiegi (#324, #39):** zakładkę Ogrzewanie można włączyć dla pomp ciepła bez termostatu (z samymi czujnikami), a w YAML `heating_page.pumps` można skonfigurować dwie pompy obiegowe z przypisaniem pokoi.
- EN: **Heating: sensor-only heat pumps and two circuits (#324, #39):** the Heating tab can now be enabled for sensor-only heat pumps without a thermostat, and YAML `heating_page.pumps` supports two circulation pumps with mapped rooms.
- PL: **Energia i Pogoda (#320, #328, #329):** kafelek Energii na Domu podpisuje kierunek mocy sieci (pobór lub oddawanie), opcja YAML `energy_page.solar_zero_at_night` utrzymuje wyliczanie mocy domu po nocnym wyłączeniu falownika PV, a zakładka Pogoda grupuje dwie stacje jakości powietrza obok siebie pod jednym nagłówkiem.
- EN: **Energy and Weather (#320, #328, #329):** the Home Energy card labels grid power direction (import or export), YAML `energy_page.solar_zero_at_night` keeps household power visible when a solar inverter shuts down at night, and the Weather tab groups two air-quality stations side by side under one heading.
- PL: **Urządzenia w pokojach i zamki (#317, #338):** karta odkurzacza tłumaczy dodatkowe statusy i obsługuje czujnik pełnego pojemnika `bin_full` w YAML, dodatkowe wiersze urządzeń korzystają z tłumaczeń stanów HA i własnych etykiet `label`, a przycisk otwarcia zamka skrócono do *Otwórz*.
- EN: **Room devices and locks (#317, #338):** the vacuum card translates secondary statuses and supports an optional `bin_full` sensor in YAML, extra device rows use Home Assistant's state translations and optional `label` entries, and the lock open action is shortened to *Open*.
- PL: **Ustawienia (#313, #315, #326, #295):** obok pola wyszukiwania dodano przycisk *Rozwiń wszystko / Zwiń wszystko*, opis *Temperatury domu* używa bieżącej nazwy zakładki Klimat, wyśrodkowano obrys ikony trybiku, a Ustawienia pomijają przerysowania od niepowiązanych odczytów liczbowych.
- EN: **Settings (#313, #315, #326, #295):** added an *Expand all / Collapse all* button next to the search field, *Home temperature* uses the current Climate tab name, the gear icon outline is centred, and Settings skips redraws from unrelated numeric sensor updates.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.74

- PL: **Czytelne nazwy czujników na Ochronie (#305):** gdy w jednym pokoju są dwa takie same czujniki (np. dwa czujniki zalania, ruchu, dymu albo dwa okna), zakładka Ochrona i widok pokoju dopisują nazwę urządzenia i zawijają dłuższy podpis na telefonie zamiast powtarzać ten sam ogólny napis.
- EN: **Clear sensor names on Security (#305):** when one room has two sensors of the same kind (for example two flood, motion, smoke or window sensors), the Security tab and the room view add the device name and wrap longer labels on phones instead of repeating the same generic label.
- PL: **Obecność na kafelkach pokoi (#306):** w Ustawienia → Pokoje i piętra można włączyć chip z ikoną osoby pod nazwą pokoju, widoczny tylko wtedy, gdy pokój jest zajęty (domyślnie wyłączone; do wyboru same czujniki obecności albo ruch i obecność).
- EN: **Presence on room tiles (#306):** in Settings → Rooms and floors you can turn on a person-icon chip under the room name, shown only while the room is occupied (off by default; presence sensors only, or motion and presence).
- PL: **Lżejsze odświeżanie (#287, #288, #295):** karta liczy widoczne zakładki raz na odświeżenie, dopasowuje rysunki tylko na zmienionych kafelkach, wpisuje zegar i nagłówki tylko po rzeczywistej zmianie, aktualizuje odczyt i wykres Energii na Domu bez przebudowy całej siatki kart, a zamknięte przyciski wyboru szczytu mocy w Ustawieniach formatują tylko wybrany licznik. Tablety mają mniej pracy, wygląd się nie zmienia.
- EN: **Lighter redraws (#287, #288, #295):** the card works out the visible tabs once per redraw, fits illustrations only on changed tiles, writes the clock and headings only when they really change, updates the Home Energy reading and sparkline without rebuilding the card grid, and formats only the selected meter on closed power-peak pickers in Settings. Wall tablets have less work, and nothing looks different.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.73

- PL: **Nowy przepływ energii:** diagram na zakładce Energia jest teraz rysunkiem w stylu Aury. Dom z ciepłą poświatą stoi w środku, a słońce, sieć, magazyn i samochód krążą wokół niego na orbicie. Kropki płyną w prawdziwym kierunku, magazyn pokazuje poziom naładowania, a własne odbiorniki stoją w rzędzie pod domem. Działa w jasnym i ciemnym motywie; przy ograniczonych animacjach kropki znikają.
- EN: **New energy flow:** the diagram on the Energy tab is now a drawing in the Aura style. The house with a warm glow sits in the middle, and the sun, grid, battery and car sit around it on an orbit. Dots move in the real direction, the battery shows its charge level, and your own consumers stand in a row under the house. It works in light and dark themes; with reduced motion the dots are hidden.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.72

- PL: **Mapa osoby od razu (#301):** w Ustawienia → Osoby można wybrać, czy mapa w okienku osoby pokazuje się od razu, czy dopiero po „Pokaż mapę”. Domyślnie, ze względu na prywatność, po stuknięciu.
- EN: **Person map right away (#301):** in Settings → People you can choose whether the map in the person popup shows right away or only after “Show map”. By default, for privacy, it waits for the tap.
- PL: **Średni koszt prądu przy spóźnionych danych (#296):** w ustawieniach kosztów energii średni koszt dzienny można liczyć „do wczoraj”, gdy dane od operatora (np. eLicznik) przychodzą z opóźnieniem. Można też wskazać własny czujnik średniego kosztu.
- EN: **Average electricity cost with late data (#296):** in the energy cost settings the average daily cost can be counted “up to yesterday” when your grid operator's data (e.g. eLicznik) arrive late. You can also pick your own average-cost sensor.
- PL: **Stacje jakości powietrza (#291):** przy źródle widać nazwę stacji, np. „GIOŚ · Zdzieszowice”. W Ustawienia → Pogoda można wybrać stację główną i drugą stację, pokazaną obok w osobnym bloku do porównania.
- EN: **Air quality stations (#291):** the station name now shows next to the source, e.g. “GIOŚ · Zdzieszowice”. In Settings → Weather you can choose the main station and a second one, shown in its own block for comparison.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.71

- PL: **Szybszy start (#294):** obrazki nagłówków zakładek i języki inne niż polski i angielski są osobnymi plikami, wczytywanymi dopiero wtedy, gdy są potrzebne. Plik karty jest ponad dwa razy mniejszy. Marketplace (dawniej HACS) instaluje te pliki sam. Przy instalacji ręcznej skopiuj z wydania obrazki `header-*.webp` do `/config/www/img/` oraz `languages.json` i pliki `language-*.json` (szczegóły w README); bez nich karta działa z grafiką zastępczą i po polsku albo angielsku.
- EN: **Faster start (#294):** tab header pictures and languages other than Polish and English are separate files that load only when needed. The card file is more than twice as small. Marketplace (formerly HACS) installs these files for you. For a manual install, copy the `header-*.webp` pictures to `/config/www/img/` and `languages.json` with the `language-*.json` files from the release (see the README); without them the card works with placeholder pictures and in Polish or English.
- PL: **Języki w Ustawieniach:** w Ustawienia → Wygląd można zarządzać językami: zainstalować kolejny albo usunąć go z tej przeglądarki.
- EN: **Languages in Settings:** in Settings → Appearance you can manage languages: install another one or remove it from this browser.
- PL: **Mniej odświeżeń (#295):** zmiany z Home Assistant, których nie wywołał użytkownik, są zbierane i rysowane razem co pół sekundy. Przyciski dalej reagują od razu, a tablety mają dużo mniej pracy.
- EN: **Fewer redraws (#295):** Home Assistant updates that you did not trigger are collected and drawn together every half second. Buttons still react at once, and wall tablets have much less work.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.70

- PL: **Okienka w stylu Aury (#243):** stuknięcie w kafelek otwiera okienko Aury zamiast okna Home Assistant: zamki (drzwi z kłódką, odblokowanie dopiero po drugim stuknięciu), bramy, bramy garażowe i rolety z rysunkiem, kamery z podglądem na żywo, osoby z mapą (po „Pokaż mapę”), światła, przełączniki i czujniki z wykresem z 24 godzin. „Szczegóły w Home Assistant” w każdym okienku otwiera okno HA, a `popups: false` w YAML wraca do okien HA wszędzie. Termostaty, odtwarzacze, odkurzacze i alarmy zostają w oknie HA.
- EN: **Aura-style popups (#243):** tapping a tile opens an Aura popup instead of the Home Assistant dialog: locks (a front door with a padlock, unlock only after a second tap), gates, garage doors and blinds with a drawing, cameras with a live view, people with a map (after "Show map"), lights, switches and sensors with a 24-hour chart. "Details in Home Assistant" in every popup opens the HA dialog, and `popups: false` in YAML switches back to the HA dialog everywhere. Thermostats, media players, vacuums and alarm panels keep the HA dialog.
- PL: **Wirtualne urządzenia (#218):** w pokoju wirtualne urządzenia stoją w tej samej siatce co zwykłe. Niedostępne wiersze można ukryć, a wiersze z przełącznikiem, przyciskiem albo wyborem mają własne przyciski. Przycisk z włączonym potwierdzeniem działa dopiero po drugim stuknięciu.
- EN: **Virtual devices (#218):** in a room, virtual devices share the grid with regular devices. Unavailable rows can be hidden, and rows with a switch, button or select get their own controls. A button with confirmation turned on works only after a second tap.
- PL: **Nieużyte przyciski i sceny:** przycisk albo scena, których nikt jeszcze nie użył (stan „nieznany” w HA), nie są już pokazane jako niedostępne i działają.
- EN: **Never-used buttons and scenes:** a button or scene that has never been used (state "unknown" in HA) is no longer shown as unavailable and works.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.69

- PL: **Pogoda na Domu (#222):** w Ustawienia → Pogoda można włączyć wilgotność i wiatr obok pogody na ekranie Domu. Dni prognozy na zakładce Pogoda można rozwinąć i zobaczyć szczegóły (opady, odczuwalna temperatura, wiatr, porywy i inne), a stuknięcie dnia w prognozie na Domu otwiera go na zakładce Pogoda.
- EN: **Weather on Home (#222):** in Settings → Weather you can show humidity and wind next to the weather on the Home screen. Forecast days on the Weather tab can be expanded to show details (precipitation, feels like, wind, gusts and more), and tapping a day in the Home forecast opens it on the Weather tab.
- PL: **Obrazek u góry w Ustawieniach (#293):** rozmiar „Duży” na zakładce Ustawienia jest teraz taki sam jak na innych zakładkach.
- EN: **Picture at top in Settings (#293):** the "Large" size on the Settings tab now matches the other tabs.
- PL: **Szybsza karta (#286):** formaty dat, godzin i liczb są tworzone raz i używane ponownie, więc karta mniej pracuje przy każdej zmianie w Home Assistant.
- EN: **Faster card (#286):** date, time and number formats are created once and reused, so the card does less work on every Home Assistant update.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.68

- PL: **Biblioteka multimediów (#36, #111):** w odtwarzaczu jest przycisk „Biblioteka multimediów”. Można przeglądać i przeszukiwać multimedia z Home Assistant i odtwarzać je na wybranym urządzeniu, a jeśli odtwarzacz to obsługuje, także dodać do kolejki. Z Music Assistant widać też ulubione i kolejkę.
- EN: **Media library (#36, #111):** the player has a "Media library" button. You can browse and search Home Assistant media and play it on the selected device, and add it to the queue when the player supports it. With Music Assistant you also see favourites and the queue.
- PL: **Grupa głośników:** suwaki grupy są domyślnie zwinięte, więc nie spychają zwykłych przycisków w dół. Przycisk „Zewnętrzny głośnik” zostaje, gdy zapisany głośnik TV zniknął, i ma odstęp od reszty okna (#283).
- EN: **Speaker group:** the group sliders start collapsed, so they no longer push the regular controls down. The "External speaker" button stays when a saved TV speaker is gone, and it has a gap from the rest of the window (#283).
- PL: **Szybszy ekran Domu (#284):** karty ukryte w trybie Dostosuj nie są już przygotowywane przy każdej zmianie w Home Assistant.
- EN: **Faster Home screen (#284):** cards hidden in Customise are no longer built on every Home Assistant update.
- PL: **Preferowane urządzenie (#281):** wybór urządzenia domownika jest teraz w Ustawienia → Osoby zamiast na kafelku osoby.
- EN: **Preferred device (#281):** the choice of a household member's device is now in Settings → People instead of on the person tile.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.67

- PL: **Odstępy między sekcjami (#274):** na zakładce Sport kafelki pod główną kartą meczu mają znów odstęp, a na własnej zakładce różne rodzaje kafelków w jednej sekcji (np. alarm, kamery, paczki) nie stykają się już ze sobą.
- EN: **Spacing between sections (#274):** on the Sport tab the cards under the main match card have a gap again, and on a custom tab different kinds of tiles in one section (for example alarm, cameras, parcels) no longer touch each other.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.66

- PL: **Diagnostyka konfiguracji (#264):** w Ustawieniach jest nowa sekcja, która wyjaśnia, dlaczego brakuje pokoju albo urządzenia: puste pokoje, encje bez przypisanego obszaru, ukryte i niedostępne encje, encje bez automatycznego kafelka oraz niedostępne albo niezgodne źródła ustawione ręcznie. Można w niej szukać, a odnośniki prowadzą do właściwych ustawień. Sekcja niczego nie zmienia, tylko pokazuje.
- EN: **Setup diagnostics (#264):** Settings has a new section that explains why a room or device is missing: empty rooms, entities without an area, hidden and unavailable entities, entities without an automatic tile, and unavailable or incompatible sources you set up yourself. You can search it, and links take you to the right settings. The section only shows information and changes nothing.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.65

- PL: **Nowe logo:** obok napisu „Aura domu” jest teraz znak domku z kulą i orbitą, taki sam jak na stronie aura-domu.org. Napis zostaje także przy nawigacji z samymi ikonami.
- EN: **New logo:** next to the "Aura domu" name there is now a house mark with an orb and an orbit, the same as on the aura-domu.org website. The name stays visible also in icon-only navigation.
- PL: **Grupy głośników:** w odtwarzaczu można dołączać zgodne głośniki do grupy i je z niej usuwać. Wspólny suwak głośności zachowuje proporcje między głośnikami, a osobne suwaki zostają.
- EN: **Speaker groups:** in the player you can add compatible speakers to a group and remove them. The group volume slider keeps the balance between speakers, and each speaker still has its own slider.
- PL: **Kamery na Domu (#223):** w trybie Dostosuj → Dodaj kafelek można dodać kamerę na zakładkę Dom. Obraz działa tylko wtedy, gdy kafelek jest widoczny, i zatrzymuje się po przewinięciu, zmianie zakładki albo włączeniu wygaszacza.
- EN: **Cameras on Home (#223):** in Customise → Add tile you can add a camera to the Home tab. The live view runs only while the tile is visible and stops when you scroll away, change tab or the screensaver starts.
- PL: **Grupy i kolejność kafelków w pokojach:** w trybie Dostosuj można zmieniać kolejność kafelków w sekcjach pokoju (światła, gniazdka, klimat, rolety, czujniki i inne) i dodawać nagłówki grup. „Przywróć domyślne” cofa te zmiany dla danego pokoju.
- EN: **Tile groups and order in rooms:** in Customise you can reorder tiles in room sections (lights, sockets, climate, covers, sensors and more) and add group headers. "Restore defaults" undoes these changes for that room.
- PL: **Przewijanie po zamknięciu odtwarzacza (#242):** po zamknięciu odtwarzacza przewijanie strony i okien HA działa znowu normalnie.
- EN: **Scrolling after closing the player (#242):** after closing the player, scrolling the page and HA dialogs works normally again.
- PL: **Powitanie na kuli (#248):** długie powiadomienia na Domu nie ściskają już powitania na kuli.
- EN: **Orb greeting (#248):** long notices on Home no longer squeeze the Orb greeting.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.64

- PL: **Pilot TV w zasięgu na niskich ekranach:** w odtwarzaczu telewizora pilot jest teraz nad szczegółami odtwarzania, więc strzałki i OK są pod ręką także na niskich ekranach i telefonie trzymanym poziomo. Dodatkowe przyciski są w osobnych rzędach, a mała okładka zostaje.
- EN: **TV remote within reach on short screens:** in the TV player the remote is now above the playback details, so the arrows and OK are within reach also on short screens and phones held sideways. Extra keys are in their own rows, and the small cover art stays.
- PL: **Odtwarzacze na własnych zakładkach:** na własnej zakładce można teraz dodać kafelek odtwarzacza. To ta sama karta co na zakładce Multimedia i otwiera ten sam odtwarzacz.
- EN: **Media players on custom tabs:** you can now add a media player tile to a custom tab. It is the same card as on the Media tab and opens the same player.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.63

- PL: **Wspólna konfiguracja pulpitu (#247):** administrator może raz ustawić wygląd pulpitu, a wszyscy użytkownicy i urządzenia dostaną ten sam układ. Obejmuje Dom, menu, nazwy i widoczność encji, pokoje, sekcje Ochrony, domowników i własne zakładki. Szkic i podgląd są w Ustawieniach (tylko dla administratora), a włączenie wymaga osobnego potwierdzenia. Jest też kopia wspólnego układu do pliku i jej wczytanie, także z innego pulpitu. Ustawienia osobiste i ustawienia ekranu zostają bez zmian. Zapisany układ mogą odczytać wszystkie konta HA.
- EN: **Shared dashboard configuration (#247):** an administrator can set up the dashboard once and every user and device gets the same layout. It covers Home, the menu, entity names and visibility, rooms, Security sections, household members and custom tabs. The draft and preview are in Settings (administrators only), and turning it on needs a separate confirmation. You can also save the shared layout to a file and load it, also from another dashboard. Personal and screen settings stay as they are. All HA accounts can read the saved layout.
- PL: **Kafelki Paczki i Odjazdy na własnych zakładkach (#217):** na własnej zakładce można teraz dodać kafelek Paczki (przesyłki w drodze i do odbioru) albo Odjazdy (najbliższe odjazdy z czujników komunikacji).
- EN: **Parcels and Departures tiles on custom tabs (#217):** you can now add a Parcels tile (parcels on the way and ready for pickup) or a Departures tile (next departures from transport sensors) to a custom tab.
- PL: **„Wyczyść zakładkę”:** na własnej zakładce przycisk „Przywróć domyślne” nazywa się teraz „Wyczyść zakładkę”, bo usuwa wszystkie kafelki i grupy z tej zakładki.
- EN: **"Clear tab":** on a custom tab the "Restore defaults" button is now called "Clear tab", because it removes all tiles and groups from that tab.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.62

- PL: **Przyciski odtwarzacza w jednym rzędzie (#246):** od 0.19.60 przyciski na karcie odtwarzacza na zakładce Multimedia układały się w kolumny. Teraz odtwarzanie jest znów po lewej, a głośność i zasilanie po prawej.
- EN: **Media player buttons in one row (#246):** since 0.19.60 the buttons on a media player card on the Media tab were stacked in columns. Playback is back on the left, volume and power on the right.
- PL: **„Ukryty” nagłówek w ciemnym motywie (#245):** rozmiar nagłówka „Ukryty” chowa teraz obrazek także w ciemnym motywie.
- EN: **"Hidden" page header in the dark theme (#245):** the "Hidden" header size now hides the picture in the dark theme too.
- PL: **Schowane odtwarzacze tylko w Dostosuj (#244):** lista schowanych odtwarzaczy na zakładce Multimedia pokazuje się tylko przy otwartym ⚙, bo służy do ich przywracania.
- EN: **Hidden players only in Customise (#244):** the list of hidden players on the Media tab shows only while ⚙ is open, because it is only used to bring them back.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.61

- PL: **Rysunki dla każdego sportu:** kafelek meczu na zakładce Sport ma teraz własny rysunek w jasnym i ciemnym motywie dla futbolu amerykańskiego, koszykówki, hokeja, baseballu, siatkówki, futbolu australijskiego, krykieta, tenisa, golfa, MMA i wyścigów. Inny sport dostaje ogólny rysunek stadionu.
- EN: **Drawings for every sport:** the match card on the Sport tab now has its own light and dark drawing for American football, basketball, hockey, baseball, volleyball, Australian football, cricket, tennis, golf, MMA and racing. Any other sport gets a general stadium drawing.
- PL: **Sport w ciemnym motywie:** rysunek boiska w kafelku meczu był jasny; teraz używa ciemnej wersji.
- EN: **Sport in the dark theme:** the pitch drawing on the match card was light; it now uses its dark version.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.60

- PL: **Odtwarzacz dla telewizora i z Domu (#111):** okno odtwarzacza działa też dla telewizora i otwiera się z Domu; grający sprzęt pokazuje na Domu okładkę i tytuł. W oknie jest wybór odtwarzacza, źródła i trybu dźwięku, a dla telewizora z encją `remote` (Android TV, Apple TV, Roku, Samsung, LG webOS) prosty pilot.
- EN: **Player for TVs and from Home (#111):** the player dialog now also works for TVs and opens from Home; a playing device shows its artwork and title on Home. The dialog lets you pick the player, source and sound mode, and a TV with a `remote` entity (Android TV, Apple TV, Roku, Samsung, LG webOS) gets a simple remote.
- PL: **Zewnętrzny głośnik dla telewizora:** głośność i wyciszenie telewizora mogą iść na wybrany soundbar (okno odtwarzacza → „Zewnętrzny głośnik”). Bez wyboru Aura bierze soundbar z tego samego urządzenia albo jedyny soundbar w tym samym pokoju.
- EN: **External speaker for a TV:** TV volume and mute can go to a chosen soundbar (player dialog → "External speaker"). Without a choice Aura uses the soundbar of the same device, or the only soundbar in the same room.
- PL: **Wywozy w Kalendarzu (#239):** Ustawienia → Kalendarze → „Odbiory odpadów wśród wydarzeń” pokazuje daty wywozu na liście i w widoku miesiąca. Domyślnie wyłączone; zakładka Kosze się nie zmienia.
- EN: **Collections in Calendar (#239):** Settings → Calendars → "Waste collections in calendar events" shows collection dates in the list and the month view. Off by default; the Bins tab stays the same.
- PL: **Kalendarz i kosze na wygaszaczu (#234):** w ustawieniach wygaszacza (każdy styl poza czarnym) można włączyć najbliższe wydarzenie i najbliższy wywóz. Ustawienie dla tego urządzenia, domyślnie wyłączone.
- EN: **Calendar and bins on the screen saver (#234):** in the screen saver settings (every style except black) you can show the next event and the next collection. The setting is per device and off by default.
- PL: **Stan Ochrony (#238):** Dom i Ochrona pokazują alarm, drzwi, okna, garaż i zamki według tych samych zasad. Drzwi, okna i grupy mieszane mają własne nazwy, brama garażowa pokazuje otwarte/zamknięte, a brak odczytu albo zablokowany zamek nie wyglądają już jak „wszystko zamknięte”.
- EN: **Security status (#238):** Home and Security show the alarm, doors, windows, garage and locks with the same rules. Doors, windows and mixed groups have their own labels, a garage door shows open or closed, and a missing reading or a jammed lock no longer looks like "all closed".
- PL: **Przygotowanie pod nowe typy kafelków (#217):** własne zakładki zachowują przyszłe specjalne kafelki przy zapisie, kopii i wczytaniu kopii, a jednoczesne zmiany z dwóch urządzeń nie nadpisują się po cichu. Nowych kafelków nie da się jeszcze dodać. Najlepiej mieć tę samą wersję Aury na wszystkich urządzeniach.
- EN: **Groundwork for new tile types (#217):** own tabs keep future specialised tiles when saving, backing up and restoring, and changes made on two devices at once no longer overwrite each other silently. New tiles cannot be added yet. Please use the same Aura version on all devices.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.59

- PL: **Chipy na własnych zakładkach (#240):** chipy dodane do kafelka na własnej zakładce pokazują się teraz pod jego wartością, tak jak na kafelkach dodanych w innych miejscach. Chip bez odczytu znika.
- EN: **Chips on own tabs (#240):** chips you add to a tile on your own tab now show under the tile's value, like on tiles added elsewhere. A chip without a reading is left out.
- PL: **Ustawienia a konta HA:** zapis ustawień, który czekał albo trwał w chwili zmiany konta Home Assistant, mógł trafić na nowe konto. Teraz zapis zawsze zostaje przy koncie, na którym się zaczął; niezapisane zmiany poprzedniego konta pójdą do HA, gdy to konto znów otworzy pulpit.
- EN: **Settings and HA accounts:** a settings save that was still waiting or in progress when the Home Assistant account changed could end up on the new account. A save now always stays with the account it started on; unsaved changes of the previous account are sent the next time that account opens the dashboard.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.58

- PL: **Jakość powietrza (#236):** stacje InPost Air są wykrywane same, bez konfiguracji. Aura rozumie też europejski indeks jakości powietrza (dobra, dostateczna, umiarkowana, zła, bardzo zła, skrajnie zła) na jego własnej skali; tekstowy indeks działa bez względu na wielkość liter. Gdy stacja podaje dwa indeksy, Aura bierze ten, który rozumie.
- EN: **Air quality (#236):** InPost Air stations are found by themselves, with no configuration. Aura also understands the European air quality index (good, fair, moderate, poor, very poor, extremely poor) on its own scale; a text index works in any letter case. When a station gives two indexes, Aura uses the one it understands.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.57

- PL: **Wirtualne urządzenia w „Dostosuj” pokoju (#221):** przyciski „Dodaj wirtualne urządzenie”, edycja wirtualnego urządzenia i przycisk przywracania ukrytego kafelka wirtualnego znowu działają. Gdy jedyną zmianą w pokoju jest ukryty kafelek wirtualny, pojawia się też „Przywróć domyślne”.
- EN: **Virtual devices in room Customise (#221):** the "Add virtual device" button, editing a virtual device and the button that shows a hidden virtual device tile work again. When the only change in a room is a hidden virtual device tile, "Restore defaults" now shows too.
- PL: **Piętra w Pokojach i Roletach:** kolejność pięter wykrytych z Home Assistanta zostaje po zmianie nazwy piętra (Aura zapamiętuje piętro po jego ID). Dotychczasowa kolejność przenosi się sama.
- EN: **Floors in Rooms and Covers:** the order of floors found in Home Assistant stays when you rename a floor (Aura now remembers a floor by its ID). Your current order carries over.
- PL: **Kolejność sekcji:** sekcja, która chwilowo nie ma danych (np. urządzenie offline), zachowuje swoje miejsce, gdy przestawiasz pozostałe.
- EN: **Section order:** a section that is temporarily unavailable (for example an offline device) keeps its place when you reorder the others.
- PL: **Kopia ustawień ekranu** zapamiętuje też widok Kalendarza (lista albo miesiąc).
- EN: **Screen settings backup** now also keeps the Calendar view (list or month).
- PL: Na Domu i w Ochronie przycisk w „Dostosuj” nazywa się teraz „Przywróć układ kafelków”, żeby było jasne, co przywraca.
- EN: In Home and Security Customise the button is now called "Reset tile layout", so it is clear what it resets.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.56

- PL: **Komunikat „Urządzenie przestało pracować” (#189):** dla urządzeń, które mają pracować bez przerwy, np. pompy przydomowej oczyszczalni albo zamrażarki. W **Ustawienia → Dom → Komunikaty na Domu → Urządzenia, które mają stale pracować** wybierasz ich czujniki mocy, a stuknięcie czasu obok nazwy zmienia go (15 min, 30 min, 1, 3 albo 6 godz.; domyślnie 30 min). Gdy moc spadnie do około 0 W (2 W lub mniej) na dłużej niż ten czas, na Domu pojawia się czerwony komunikat „Ważne”, np. „Nie pracuje: Pompa · 0 W · od 45 min”. Brak odczytu z czujnika nie jest liczony jako postój. Źródło wyłączysz przełącznikiem „Urządzenie przestało pracować”.
- EN: **"Device stopped" notice (#189):** for devices that should run all the time, like a septic tank aerator pump or a freezer. In **Settings → Home → Notices on Home → Devices that should always run** pick their power sensors; tap the time next to a name to change it (15 min, 30 min, 1, 3 or 6 h; 30 min by default). When power drops to about 0 W (2 W or less) for longer than that time, a red "Important" notice shows on Home, e.g. "Not running: Pump · 0 W · for 45 min". A sensor with no reading does not count as stopped. Turn the source off with the "Device stopped" switch.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.55

- PL: **Krótsze i prostsze Ustawienia:** sześć sekcji (Wygląd, Dom, Energia, Ogrzewanie, Urządzenia, Zaawansowane) jest teraz zwiniętych, a pod nazwą każdej sekcji widać krótki stan, np. „Karty na Domu: 6/10”. Stuknięcie otwiera sekcję, a kafelki wyrastają z wklęsłego kółka jak na zakładkach i chowają się w nie przy zamykaniu. Wyszukiwarka sama otwiera sekcje z wynikami. Rząd przycisków skrótów u góry zniknął, bo zastępują go nagłówki sekcji.
- EN: **Shorter, simpler Settings:** the six sections (Appearance, Home, Energy, Heating, Devices, Advanced) are now folded, and each one shows a short state under its name, e.g. "Home screen cards: 6/10". A tap opens a section: its tiles grow out of a concave dot like on the tabs and sink back into it when you close it. Search opens the sections with results. The row of shortcut buttons at the top is gone, the section headers replace it.
- PL: **Mniejsze kafelki w Ustawieniach:** „Ten ekran” dzieli się na „Ten ekran”, „Menu i ekran Domu” oraz „Wygaszacz i animacje”; „Dom i domownicy” na „Dom i domownicy”, „Osoby”, „Kalendarze”, „Kosze” i „Pogoda”; „Czujniki energii” na „Czujniki energii”, „Cena prądu” i „Szczyt mocy”. Każde ustawienie zostaje w tej samej sekcji i działa jak dotąd.
- EN: **Smaller tiles in Settings:** "This screen" splits into "This screen", "Menu and Home screen" and "Screen saver and animations"; "Home and household" into "Home and household", "People", "Calendars", "Bins" and "Weather"; "Energy sensors" into "Energy sensors", "Electricity price" and "Power peak". Every setting stays in the same section and works as before.
- PL: **Spokojniejsze kafelki pod myszką:** w Ustawieniach kafelek tylko lekko się unosi, bez przechyłu, więc łatwiej trafić w przyciski. Duże kafelki na innych zakładkach przechylają się słabiej.
- EN: **Calmer tiles under the mouse:** in Settings a tile only lifts slightly, without tilting, so buttons are easier to hit. Large tiles on other tabs tilt less.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.54

- PL: **Własne odbiorniki na diagramie przepływu energii (#40):** urządzenia takie jak grzałka PV (np. Ohmpilot) pokazujesz jako osobne gałęzie domu. Wybierzesz je w **Ustawienia → Czujniki energii → Odbiorniki na diagramie** albo w YAML `energy_page.flow_devices` (nazwa, czujnik mocy, ikona). Na diagramie mieszczą się 4, każdy ma też kafelek w bloku **Przepływ energii** (ukrywanie i przesuwanie w trybie **Dostosuj**).
- EN: **Own consumers in the energy flow diagram (#40):** devices such as a PV heating rod (e.g. Ohmpilot) show as separate branches of the home. Pick them in **Settings → Energy sensors → Consumers in the diagram** or in YAML `energy_page.flow_devices` (name, power sensor, icon). The diagram fits 4, and each one also gets a tile in the **Energy flow** block (hide and move it in **Customise** mode).
- PL: **Dodatkowy odczyt na kafelkach urządzeń energii (#40):** np. temperatura wody pod mocą grzałki. Stuknij kafelek urządzenia i dodaj chipy (jak na kafelkach Domu) albo wpisz `extra` w `energy_page.devices`.
- EN: **Extra readings on energy device tiles (#40):** for example the water temperature under the heating rod's power. Tap a device tile and add chips (like on Home tiles), or set `extra` in `energy_page.devices`.
- PL: **Poprawki wykrywania AGD w trybie Auto (#219):** wybór programu piekarnika działa też, gdy nazwa encji to np. „Programm”; pralki, zmywarki i suszarki pokazują „Czas trwania” zamiast „Czas wizyty”; robot sprzątający ze stacją myjącą (np. Dreame) nie pojawia się już jako pralka.
- EN: **Appliance detection fixes in Auto mode (#219):** the oven programme picker also works when the entity is named e.g. "Programm"; washers, dishwashers and dryers show "Duration" instead of "Visit length"; a robot vacuum with a self-wash base (e.g. Dreame) no longer shows up as a washer.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.53

- PL: **Szczyt mocy na zakładce Energia (#42):** dla taryf mocowych (opłata za najwyższą średnią moc w okresie, np. 15 min). Nowy kafelek w bloku **Liczniki** pokazuje prognozę albo średnią bieżącego okresu, pasek do limitu z progiem ostrzeżenia (zielony, ostrzeżenie, powyżej limitu), poprzedni okres, najwyższy w miesiącu i czas do końca okresu. Wszystko liczy Home Assistant, Aura tylko pokazuje czujniki. Ustawisz to w **Ustawienia → Czujniki energii → Szczyt mocy** (czujniki w W, kW albo MW, limit jako liczba w kW albo encja, długość okresu, próg ostrzeżenia, opcjonalnie czujnik końca okresu) albo w YAML `energy_page.peak`. Kafelek ukryjesz i przesuniesz w trybie **Dostosuj**.
- EN: **Power peak on the Energy tab (#42):** for capacity tariffs (you pay for the highest average power in an interval, e.g. 15 min). A new tile in the **Meters** block shows the forecast or the current interval average, a bar towards the limit with a warning mark (green, warning, over the limit), the last interval, the highest this month and the time left in the interval. Home Assistant does all the calculations, Aura only shows the sensors. Set it up in **Settings → Energy sensors → Power peak** (sensors in W, kW or MW, a limit as a number in kW or an entity, interval length, warning threshold, optional interval end sensor) or in YAML `energy_page.peak`. You can hide and move the tile in **Customise** mode.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.52

- PL: **Widok miesiąca w Kalendarzu (#211):** w zakładce Kalendarz przełączysz **Lista / Miesiąc**. Strzałkami ‹ › przejdziesz do innych miesięcy, **Dziś** wraca do bieżącego, a stuknięcie dnia pokazuje jego wydarzenia. Kropki mają kolory kalendarzy, a tydzień zaczyna się od dnia ustawionego w profilu Home Assistanta. Wydarzenia pobierają się dla widocznego miesiąca, więc sprawdzisz też terminy za kilka miesięcy. Lista 14/60 dni działa jak dotąd.
- EN: **Month view in the Calendar (#211):** on the Calendar tab switch between **List / Month**. Use ‹ › to move between months, **Today** to come back, and tap a day to see its events. Dots use the calendar colours, and the week starts on the day set in your Home Assistant profile. Events load for the visible month, so you can check dates months ahead. The 14/60-day list works as before.
- PL: **Karta „Kalendarz: miesiąc” na Domu (#211):** opcjonalna karta na pełną szerokość z tym samym widokiem miesiąca. Włączysz ją trybikiem na Domu albo w **Ustawienia → Karty na Domu**.
- EN: **“Calendar: month” card on Home (#211):** an optional full-width card with the same month view. Turn it on with the cog on Home or in **Settings → Home cards**.
- PL: **Wirtualne urządzenia w trybie automatycznym (#166):** od Home Assistanta 2025.12 administrator doda w **Ustawienia → Urządzenia w Aura → Dodaj wirtualne urządzenie** własny kafelek urządzenia z wybranych encji (np. pralka z gniazdka albo jakość wody w basenie): pokój, ikona, główny stan i do 12 wierszy. Definicje są wspólne dla wszystkich użytkowników pulpitu, a każdy może kafelek ukryć albo przesunąć w trybie **Dostosuj** pokoju. Encje zostają też widoczne jako zwykłe kafelki.
- EN: **Virtual devices in auto mode (#166):** on Home Assistant 2025.12 or later an admin can open **Settings → Devices in Aura → Add virtual device** to build a device tile from chosen entities (for example a washer on a smart plug or pool water quality): room, icon, primary status and up to 12 rows. Definitions are shared by all users of the dashboard, and everyone can hide or move the tile in the room's **Customise** mode. The entities also stay visible as normal tiles.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.51

- PL: **Ustawienia nie przeskakują przy zmianach stanu (#203):** gdy Home Assistant odświeża urządzenia, strona Ustawień zostaje w tym samym miejscu i da się przewinąć do ostatnich ustawień.
- EN: **Settings no longer jump during state updates (#203):** when Home Assistant updates devices, the Settings page keeps its scroll position, so the last settings can be reached.
- PL: **Kula na Domu zostaje u góry (#63):** gdy pod sceną jest prognoza albo komunikaty, kula zostaje w pierwszym rzędzie także na wąskich ekranach i przy menu z boku.
- EN: **The Home orb stays at the top (#63):** with the forecast or notices below the scene, the orb stays in the first row, also on narrow screens and with the side menu.
- PL: **Własny tekst nagłówka na własnych zakładkach (#206):** w edycji własnej zakładki z obrazkiem wybierzesz **Automatycznie**, **Własny tekst** (do 80 znaków) albo **Bez tekstu**. Ustawienie trafia do kopii zapasowej.
- EN: **Own header text on custom tabs (#206):** when editing a custom tab with a picture, choose **Automatic**, **Custom text** (up to 80 characters) or **No text**. The setting is included in backups.
- PL: **Wybór urządzenia osoby (#127):** gdy osoba ma kilka urządzeń (np. telefon i tablet), na zakładce Osoby wybierzesz, z którego Aura bierze baterię, ładowanie i lokalizację. Domyślnie zostaje **Automatycznie**.
- EN: **Choose the device for each person (#127):** when a person has several devices (for example a phone and a tablet), pick on the People tab which one Aura uses for battery, charging and location. **Automatic** stays the default.
- PL: **Akcje na Ochronie (#205):** w **Ochrona → Dostosuj → Dodaj akcję** dodasz przyciski `input_button` i `button` z Home Assistant. Każda akcja może mieć własną nazwę, ikonę i drugie stuknięcie dla potwierdzenia.
- EN: **Actions on the Security tab (#205):** in **Security → Customise → Add action** add Home Assistant `input_button` and `button` entities. Each action can have its own name, icon and a second tap to confirm.
- PL: **Źródło pogody i jednostka deszczu (#202):** w **Ustawienia → Dom → Dom i domownicy → Źródło pogody** wybierzesz encję pogody dla zakładki Pogoda, Domu i Ogrzewania. Opady na zakładce Pogoda są w jednostce z Home Assistanta (np. cale zamiast mm).
- EN: **Weather source and rain unit (#202):** in **Settings → Home → Home and household → Weather source** pick the weather entity for the Weather tab, Home and Heating. Rain on the Weather tab uses the unit from Home Assistant (for example inches instead of mm).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.50

- PL: **Nagłówek „Teraz” zostaje po ukryciu wszystkich kafelków (#200):** gdy w trybie **Dostosuj** ukryjesz wszystkie kafelki „Teraz” na Domu, nagłówek z trybikiem już nie znika. Pod nim pojawia się podpowiedź „Wszystkie kafelki są ukryte. Stuknij trybik, aby je pokazać.”, a trybik pozwala przywrócić kafelki.
- EN: **The “Now” heading stays when all tiles are hidden (#200):** when you hide all “Now” tiles on Home in **Customise** mode, the heading with its cog no longer disappears. A short note says “All tiles are hidden. Tap the cog to show them.”, and the cog brings the tiles back.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.49

- PL: **„Wyczyść wszystkie” dla komunikatów na Domu (#199):** przy co najmniej dwóch komunikatach pojawia się przycisk „Wyczyść wszystkie”. Pierwsze stuknięcie prosi o potwierdzenie, drugie usuwa komunikaty. Komunikaty Home Assistanta są usuwane w HA jeden po drugim (tylko te, które pokazuje Aura), a komunikaty Aury wracają dopiero przy zmianie stanu, tak jak po ×.
- EN: **“Clear all” for notices on Home (#199):** with two or more notices a “Clear all” button appears. The first tap asks you to confirm, the second clears the notices. Home Assistant notifications are dismissed in HA one by one (only the ones Aura shows), and Aura's own notices come back only when the state changes, just like with ×.
- PL: **Kolejność kamer na Ochronie (#197):** w trybie **Dostosuj** kamery można przesuwać strzałkami, ukrywać i przywracać z listy ukrytych kafelków.
- EN: **Camera order on the Security tab (#197):** in **Customise** mode cameras can be moved with the arrows, hidden, and restored from the list of hidden tiles.
- PL: **Nazwa zaworu, odkurzacza i wentylatora (#196):** kafelek pokazuje nazwę ustawioną w ustawieniach urządzenia w Aurze, a nie nazwę domyślną.
- EN: **Valve, vacuum and fan names (#196):** the tile shows the name set in the device settings in Aura, not the default name.
- PL: **Nowy język: ukraiński (#198).**
- EN: **New language: Ukrainian (#198).**
- PL: W trybie **Dostosuj** kafelek, który jest sam w swojej grupie (np. Pokoje na Domu), nie pokazuje już wyszarzonych strzałek.
- EN: In **Customise** mode a tile that is alone in its group (for example Rooms on Home) no longer shows greyed-out arrows.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.48

- PL: **Nagłówki na własnych zakładkach (#191):** w trybie **Dostosuj** własnej zakładki przycisk „Dodaj nagłówek” dzieli kafelki na nazwane grupy, np. „Otwarte” i „Zamknięte”. Nagłówek można przemianować, przesunąć razem z jego kafelkami, ukryć albo usunąć (kafelki przechodzą wtedy do grupy wyżej). Kafelki przechodzą między grupami strzałkami albo przyciskiem „Przenieś do…”. Bez nagłówków zakładka wygląda jak dotąd.
- EN: **Headers on your own tabs (#191):** in **Customise** mode on your own tab, “Add header” splits the tiles into named groups, for example “Open” and “Closed”. A header can be renamed, moved together with its tiles, hidden or removed (its tiles then go to the group above). Tiles move between groups with the arrows or with “Move to…”. Without headers the tab looks as before.
- PL: **Ukrycie sekcji Pokoje na Domu (#192):** w trybie **Dostosuj** na Domu całą sekcję Pokoje można ukryć i przywrócić z listy ukrytych kafelków.
- EN: **Hide the Rooms section on Home (#192):** in **Customise** mode on Home the whole Rooms section can be hidden, and restored from the list of hidden tiles.
- PL: **Kalendarz (#193):** wydarzenie całodniowe, które skończyło się wczoraj, nie pokazuje się już pod „Dziś”.
- EN: **Calendar (#193):** an all-day event that ended yesterday no longer shows under Today.
- PL: **Własny obrazek na górze zakładki (#194):** w ciemnym motywie można wybrać „Wtopiony w tło” (jak dotąd) albo „Bez zmian”. Tekst na obrazku nie znika już po zmianie obrazka.
- EN: **Own picture at the top of a tab (#194):** in the dark theme you can choose “Blended in” (as before) or “As it is”. The text on the picture no longer disappears after you change the picture.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.47

- PL: **Centrala alarmowa na Ochronie (#15):** nowa sekcja „Centrala alarmowa” z kafelkiem dla każdej centrali `alarm_control_panel` (także kilku central lub sekcji, np. Jablotron). Kafelek pokazuje stan i tylko te tryby, które centrala obsługuje: W domu, Poza domem, Noc, Urlop, Własny. Gdy centrala wymaga kodu, otwiera się okienko z klawiaturą; na ekranie widać same kropki, a kod nie jest nigdzie zapisywany. Bez kodu rozbrojenie wymaga drugiego stuknięcia. Sekcja pokazuje się tylko wtedy, gdy jest centrala, i można ją ukryć lub przesunąć w trybie **Dostosuj**.
- EN: **Alarm panel on the Security tab (#15):** a new “Alarm panel” section with a tile for each `alarm_control_panel` (also several panels or sections, e.g. Jablotron). The tile shows the state and only the modes the panel supports: Home, Away, Night, Vacation, Custom. When the panel needs a code, a small keypad window opens; the screen shows dots only and the code is never saved. Without a code, disarming needs a second tap. The section only appears when there is an alarm panel, and it can be hidden or moved in **Customise** mode.
- PL: **Chipy na dodanych kafelkach (#188):** kafelek dodany w trybie **Dostosuj** może pokazywać do 3 chipów z wartościami innych encji pod swoją wartością, np. opóźnienie obok najbliższego odjazdu. Ustawia się je przyciskiem **Chipy** przy kafelku; dla każdego chipu można wybrać „Ukryj przy 0” oraz „+” i ciepły kolor powyżej 0. Chip bez odczytu znika.
- EN: **Chips on added tiles (#188):** a tile added in **Customise** mode can show up to 3 chips with values of other entities below its value, for example a delay next to the next departure. Set them with the **Chips** button on the tile; for each chip you can choose “Hide at 0” and “+” with a warm colour above 0. A chip without a reading disappears.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.46

- PL: **„Ostatni ruch” po restarcie HA (#94):** kafelki ruchu na Ochronie pokazują prawdziwy czas ostatniego ruchu z historii HA, a nie chwilę restartu Home Assistanta.
- EN: **“Last motion” after an HA restart (#94):** motion tiles on the Security tab show the real time of the last motion from the HA history, not the moment Home Assistant restarted.
- PL: **Czujnik ruchu otwiera kamerę (#94):** stuknięcie w kafelek ruchu na Ochronie otwiera kamerę z tego samego miejsca (wpis kamery w YAML, to samo urządzenie albo jedyna kamera w tym obszarze). Bez pasującej kamery otwiera się okno czujnika jak dotąd.
- EN: **Motion sensors open the camera (#94):** tapping a motion tile on the Security tab opens the camera from the same place (the camera entry in YAML, the same device, or the only camera in that area). Without a matching camera the sensor dialog opens as before.
- PL: **Kafelek ceny prądu: najniższa, najwyższa i średnia (#183):** przy cenach dynamicznych kafelek „Cena prądu” na Energii pokazuje najniższą i najwyższą cenę dnia z godziną, średnią oraz etykietę „Teraz” przy aktualnej cenie.
- EN: **Electricity price tile: low, high and average (#183):** with dynamic prices the “Electricity price” tile on the Energy tab shows today's lowest and highest price with the time, the average, and a “Now” label on the current price.
- PL: **Menu z samymi ikonami (#186, #187):** w *Ustawienia → Menu → Wygląd menu* można wybrać **Tylko ikony**, żeby na telefonie mieściło się więcej zakładek. Wybór dotyczy tego ekranu i działa z menu górnym, bocznym i dolnym.
- EN: **Icon-only menu (#186, #187):** in *Settings → Menu → Menu appearance* you can choose **Icons only** so more tabs fit on a phone. The choice applies to this screen and works with the top, side and bottom menu.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.45

- PL: **Pokój otwiera się z Domu przy ukrytej zakładce Pokoje (#180, #182):** stuknięcie w pokój na Domu otwiera go także wtedy, gdy zakładka Pokoje jest ukryta.
- EN: **Rooms open from Home when the Rooms tab is hidden (#180, #182):** tapping a room on Home now opens it even when the Rooms tab is hidden.
- PL: **Lepsze ikony i tła pokoi w 17 językach (#176, #179):** ikona i rysunek pokoju korzystają z tych samych wzorców nazw, więc np. niemieckie, holenderskie i inne nazwy pokoi dostają właściwy obrazek.
- EN: **Better room icons and backgrounds in 17 languages (#176, #179):** the room icon and the room drawing now use the same name patterns, so German, Dutch and other room names get the right picture.
- PL: **Presety Versatile Thermostat (#93):** przyciski termostatu pokazują „Boost” zamiast „Turbo” i „Ręcznie” zamiast „Normalny” dla presetu `none`. Klimatyzacja bez zmian.
- EN: **Versatile Thermostat presets (#93):** thermostat buttons show “Boost” instead of “Turbo” and “Manual” instead of “Normal” for the `none` preset. Air conditioners are unchanged.
- PL: **Ceny prądu Ostrom (#183):** wykres cen czyta też atrybut `prices` zapisany jako słownik `{czas: cena}`.
- EN: **Ostrom electricity prices (#183):** the price chart now also reads a `prices` attribute stored as a `{time: price}` map.
- PL: **Drobne poprawki (#94):** długie komunikaty na pasku Komunikaty zawijają się do 2 linii; pusty pokój pokazuje „Gotowy na pierwsze urządzenie” zamiast „Brak urządzeń”; panel „Ustawienia kosztów energii” można ukryć w trybie **Dostosuj** na zakładce Energia.
- EN: **Small fixes (#94):** long messages in the notices bar wrap to 2 lines; an empty room shows “Ready for the first device” instead of “No devices”; the “Energy cost settings” panel can be hidden in **Customise** mode on the Energy tab.
- PL: **Kopia ustawień z ustawieniami tego ekranu (#181, #185):** przy kopii ustawień można dołączyć ustawienia tego ekranu (zostają tylko na tym urządzeniu, nie trafiają do HA), z możliwością cofnięcia importu.
- EN: **Settings backup with this screen's settings (#181, #185):** a settings backup can now include this screen's settings (kept on this device only, never saved to HA), and an import can be undone.
- PL: **Demo w wybranym języku (#184):** demo na żywo pokazuje przykładowe treści w wybranym języku.
- EN: **Demo in your language (#184):** the live demo shows its sample content in the selected language.
- PL: **Szablony zgłoszeń po polsku i angielsku (#178).**
- EN: **Issue templates in Polish and English (#178).**
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.44

- PL: **Brak migotania piktogramów na kafelkach (#175):** dopasowywanie rozmiaru ilustracji na kafelkach uruchamia się teraz synchronicznie na końcu renderowania (przed rysowaniem klatki i animacją wejścia zakładki) oraz po przeliczeniu układu Domu, a nieużywane kafelki są odpinane z `ResizeObserver` — koniec z miganiem ikon na iPadzie i w Safari.
- EN: **No more flickering tile icons (#175):** tile artwork sizing now runs synchronously at the end of `render()` (before paint and tab entry animations) and after Home layout updates, and detached tiles are cleaned up from `ResizeObserver`, fixing icon flicker on iPad and Safari.
- PL: **Odświeżona prezentacja README (#162):** zaktualizowano `README.md` i `README.pl.md` o czytelniejsze otwarcie, szybkie linki do live demo i instalacji, podgląd trybu jasnego, ciemnego i telefonu, skrót najważniejszych funkcji oraz opisy pompy ciepła, przepływu energii, Multimediów, własnych zakładek, kolejności sekcji i wszystkich pięciu stylów wygaszacza.
- EN: **Refreshed README presentation (#162):** updated `README.md` and `README.pl.md` with a clearer introduction, prominent live demo and setup links, light/dark/mobile previews, a feature overview table, and descriptions for heat pumps, energy flow, Media, custom tabs, section ordering and all five screensaver styles.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.43

- PL: **Sekcja Wentylatory w zakładce Klimat (#165, #173):** wentylatory (`fan.*` bez oczyszczaczy oraz przełączniki rozpoznane lub oznaczone jako wentylator) mają teraz na zakładce **Klimat** własną sekcję **Wentylatory** z pełną obsługą trybiku **Dostosuj** (ukrywanie, kolejność kafelków i kolejność sekcji) oraz osobną grupę we własnych zakładkach; zakładka Klimat zostaje widoczna obok Ogrzewania, gdy w domu są wentylatory.
- EN: **Dedicated Fans section on the Climate tab (#165, #173):** fans (native `fan.*` excluding air purifiers, and switches detected or classified as fans) now have their own **Fans** section on the **Climate** tab with full **Customise** support (hiding, tile order and section order), plus a separate group on custom tabs; Climate stays visible alongside Heating whenever fans are present.
- PL: **Wykluczanie osobnych grzejników z centralnego ogrzewania (#159, #172):** w edytorze urządzenia grzewczego doszedł wybór **Część centralnego ogrzewania** (*Automatycznie / Tak / Nie*, zapis na koncie HA) — wykluczenie osobnego grzejnika elektrycznego zostawia go w pokoju i w Klimacie, ale usuwa z zakładki Ogrzewanie, akcji grupowych i statusu grzania na ekranie Dom.
- EN: **Exclude standalone heaters from central heating (#159, #172):** the heater device editor now has a **Part of central heating** choice (*Automatic / Yes / No*, saved to your HA account) — excluding a standalone space heater keeps it in its room and on Climate while removing it from Heating circuits, group actions and Home heating status.
- PL: **Ukrywanie wybranych rodzajów odpadów (#174):** w *Ustawienia → Kosze → Rodzaje odpadów* doszedł przełącznik **Pokaż ten rodzaj odpadów**, który pozwala ukryć pojedynczy typ dokładnie po jego nazwie ze źródła (np. `Restmüll` bez ukrywania `Restmüll-50%`) na ekranie Dom, w przypomnieniach, zakładce Kosze i w Kalendarzu.
- EN: **Hide individual waste collection types (#174):** *Settings → Bins → Waste types* now includes a **Show this waste type** toggle to hide a single waste type by its exact source name (for example hiding `Restmüll` while keeping `Restmüll-50%`) across Home, reminders, Bins and the Calendar waste section.
- PL: **Czytelniejsze nazwy baterii (#164, #171):** ogólne lub powtarzające się nazwy baterii (np. *Batterie*, *Batteriestatus*) są automatycznie doprecyzowywane nazwą urządzenia lub integracji niezależnie od języka HA w oknie baterii, na Domu, w komunikatach i w Ochronie, z zachowaniem własnych nazw.
- EN: **Clearer battery names (#164, #171):** generic or duplicate battery sensor labels (such as *Batterie* or *Batteriestatus*) are now automatically disambiguated with their device or integration name regardless of HA language across the Batteries dialog, Home summary, notices and Security, while preserving custom names.
- PL: **Naprawa przycisków w trybie „Dostosuj” pokoju (#167, #170):** w trybie edycji pokoju ponownie działają przyciski **+ Dodaj kafelek**, **Przywróć domyślne** oraz przesuwanie i usuwanie dodanych kafelków.
- EN: **Room Customise actions fixed (#167, #170):** **+ Add tile**, **Reset** and moving or removing added tiles work properly again in room Customise mode.
- PL: **Płynniejszy rysunek i animacja pompy ciepła (#161, #163):** wentylator pompy ciepła obraca się dokładnie wokół piasty bez wychodzenia poza pierścień, łopatki na kafelku dostają kolor akcentu podczas grzania, a zasysane powietrze i ciepło nad grzejnikiem mają lekkie, skończone animacje respektujące wyłączone animacje.
- EN: **Improved heat pump artwork and animation (#161, #163):** the heat pump fan now spins cleanly around its hub inside the ring, the tile blades tint while heating, and intake air and radiator warmth play lightweight finite animations that respect disabled animations.
- PL: **Tłumaczenia (#168):** poprawiono 39 tłumaczeń niderlandzkich (`nl.json`) i zaktualizowano wszystkie 17 języków bez braków (`1463/1463`).
- EN: **Translations (#168):** improved 39 Dutch translations (`nl.json`) and updated all 17 languages with zero missing strings (`1463/1463`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.42

- PL: **Automatyczne wykrywanie Soccer Live i Football Hub w zakładce Sport:** kluby dodane w **Soccer Live** (ESPN / API-Football) lub **Football Hub** (FotMob / API-Football) — w tym ligi spoza ESPN, takie jak polska **Ekstraklasa** — pojawiają się teraz w zakładce **Piłka / Sport** automatycznie, bez YAML-a i bez dublowania klubów obecnych już w Team Trackerze (z meczem na żywo, odliczaniem, tabelą, terminarzem, formą oraz notką źródła w *Ustawienia → Sport*).
- EN: **Automatic Soccer Live and Football Hub detection on the Sport tab:** clubs configured in **Soccer Live** (ESPN / API-Football) or **Football Hub** (FotMob / API-Football) — including domestic leagues not on ESPN, such as the Polish **Ekstraklasa** — now appear on the **Football / Sport** tab automatically with zero YAML and without duplicating teams already tracked in Team Tracker (with live scores, countdowns, standings, fixtures, form and a source hint in *Settings → Sport*).
- PL: **Niezależna kolejność sekcji na zakładkach (#145, #160):** tryb **Dostosuj** pozwala teraz niezależnie przesuwać całe sekcje (`▲` / `▼`) oraz przywracać ich domyślną kolejność osobno w **Pokojach**, **Roletach**, **Multimediach**, **Klimacie** i **Ochronie** (zapis na koncie HA, bez wpływu na Dom, kafelki i YAML; w Ochronie widoczność sekcji zostaje lokalna na urządzeniu).
- EN: **Independent section ordering per tab (#145, #160):** **Customise** now lets you move sections (`▲` / `▼`) and reset section order independently on **Rooms**, **Covers**, **Media**, **Climate** and **Security** (saved to your HA account without affecting Home, tiles or YAML; Security section visibility stays device-local).
- PL: **Poprawna moc sieci przy wielu taryfach (#150, #158):** każdy czujnik mocy sieci w panelu Energii HA jest teraz liczony raz w obrębie wielu taryf z zachowaniem kierunku (import/eksport), dzięki czemu druga taryfa bez własnego czujnika albo dzieląca ten sam czujnik nie powoduje już wyświetlania `—` ani podwojonej mocy.
- EN: **Accurate grid power with multiple tariffs (#150, #158):** each configured grid power sensor in the HA Energy dashboard is now counted once across tariff entries while preserving import/export direction, so a second tariff without its own power sensor or sharing the same sensor no longer shows `—` or doubles the wattage.
- PL: **Tłumaczenia:** wszystkie 17 języków zaktualizowane bez braków (`1461/1461`).
- EN: **Translations:** all 17 languages updated with zero missing strings (`1461/1461`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.41

- PL: **Płynniejsze suwaki i odświeżanie odtwarzacza mediów (#151, #152):** suwaki głośności i postępu w oknie odtwarzacza pozostają aktywne pod palcem podczas zmian metadanych, akcje odtwarzacza są bezpiecznie blokowane przy rozłączeniu z Home Assistantem, a otwarty odtwarzacz odświeża się także w trakcie animacji wejścia na zakładkę.
- EN: **Smoother media player sliders and refresh (#151, #152):** volume and seek sliders in the media player dialog stay uninterrupted while metadata updates arrive, player actions are disabled when Home Assistant is offline, and an open player refreshes during tab entry animations.
- PL: **Spójniejsze odświeżanie list zakupów (#153):** spóźnione odpowiedzi z Home Assistanta nie nadpisują już nowszego odczytu listy zakupów (`todo`) ani jej bieżącego stanu.
- EN: **Safer shopping list cache updates (#153):** late responses from Home Assistant can no longer overwrite a newer shopping list (`todo`) refresh or stale state.
- PL: **Niezawodniejsze subskrypcje komunikatów i prognozy pogody (#154, #156):** chwilowo nieudane subskrypcje powiadomień `persistent_notification` są automatycznie ponawiane po 30 s (z rozróżnieniem konta użytkownika), a nieaktualne subskrypcje prognozy pogody są zwalniane przy zmianie połączenia lub zniknięciu encji.
- EN: **More reliable notice and weather forecast subscriptions (#154, #156):** temporarily failed `persistent_notification` subscriptions now retry automatically after 30 s (tracking the current HA user), and obsolete weather forecast subscriptions are released when the connection changes or the weather entity disappears.
- PL: **Czystsze sprzątanie zasobów i lżejsze wykrywanie zdarzeń (#155, #157):** odłączenie karty czyści oczekujący timer przeliczania paska górnego (`topTimer`), a `observeEvents()` nie tworzy już zbędnych par tablicowych przy każdej aktualizacji stanów.
- EN: **Cleaner disconnect handling and lighter event detection (#155, #157):** detaching the card now cancels pending top-bar resize timers (`topTimer`), and `observeEvents()` iterates state keys directly without allocating temporary `[id, state]` entry pairs on every update.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.40

- PL: **Pigułki mediów obok siebie na scenie Domu (#149):** poszerzono lewą kolumnę sceny Domu w układzie z prognozą lub komunikatami, dzięki czemu pigułki statusu i skróty odtwarzaczy mediów znów mieszczą się wygodnie obok siebie na komputerze i tablecie.
- EN: **Side-by-side media chips on the Home stage (#149):** widened the left Home stage column when the forecast or notices are shown so status and media shortcut pills sit cleanly side-by-side again on desktop and tablet screens.
- PL: **Kolor kuli zgodny z ustawieniem „Temperatura domu” (#147):** kolor kuli na Domu korzysta teraz z wybranego źródła temperatury domu (Termostat / Jeden pokój / Wybrane pokoje / Średnia bez wykluczonych pokoi) i pomija w średniej skrajne czujniki poniżej 10 °C (np. lodówka czy budynek gospodarczy).
- EN: **Home orb colour follows the Home temperature setting (#147):** the orb hue now uses your chosen Home temperature source (Thermostat, One room, Selected rooms, or Average without excluded rooms) and ignores extreme readings below 10 °C in averages.
- PL: **Rozbudowany magazyn energii na kafelku Energia na Domu (#124):** kafelek Energia pokazuje teraz moc ładowania/rozładowania magazynu, pozostałe i łączne kWh (gdy znana jest pojemność) oraz subtelny pasek stanu naładowania.
- EN: **Home battery power, kWh and charge bar on the Home Energy tile (#124):** the Home Energy tile now shows live battery charging/discharging power, available/total kWh when capacity is known, and a subtle charge bar.
- PL: **Przyciski presetów termostatu w pokojach, Klimacie i Ogrzewaniu (#93):** kafelki zwykłych termostatów obsługujących `preset_modes` (np. Versatile Thermostat: Komfort, Eco, Turbo, Przeciwmrozowy) pokazują teraz przyciski przełączania presetów bez nadpisywania harmonogramu; wszystkie 17 języków zaktualizowane (`1456/1456`).
- EN: **Per-room thermostat preset buttons (#93):** thermostat tiles on room, Climate and Heating views now show buttons for `preset_modes` (such as Comfort, Eco, Boost, Frost) so you can switch presets directly without overriding the schedule; all 17 languages updated (`1456/1456`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.39

- PL: **Animacja powrotu prognozy na scenie Domu:** po zamknięciu komunikatu lub podglądu zdarzenia 5-dniowa prognoza pogody wraca teraz na scenę Domu z animacją wyłaniania się z wklęsłego okręgu (tak jak kafelki przy wejściu na zakładki; respektuje wyłączone animacje).
- EN: **Home stage forecast emerge animation:** when notices or an event preview close, the 5-day weather forecast now returns to the Home stage with the same concave-circle emerge animation used by tiles (respecting disabled animations and reduced motion).
- PL: **Nowe piktogramy kafelków i lepsze dopasowanie na ciasnych kafelkach:** dodano piktogram termometru na kafelkach termostatów (Ogrzewanie i Klimat), nowy piktogram płomienia gazu na kafelku **Gaz dziś** (Ogrzewanie i Energia), automatyczne piktogramy liniowe dla ręcznie dodanych kafelków rozpoznanych kategorii oraz dokładniejszy pomiar kolizji w `fitArt()` (dzięki czemu piktogram np. Drukarki 3D pozostaje widoczny także na węższych kafelkach ekranu Dom).
- EN: **New tile pictograms and tighter fit on narrow tiles:** added the thermometer artwork to thermostat tiles on Heating and Climate, a new gas flame artwork to the **Gas today** tile on Heating and Energy, automatic line artwork for manually added tiles matching known categories, and tighter `fitArt()` collision bounds (keeping room artwork like the 3D printer visible on narrower Home tiles).
- PL: **Diagram przepływu energii (magazyn + EV):** gdy na diagramie Energii widoczne jest auto elektryczne, podpis magazynu energii przesuwa się pod jego węzeł, dzięki czemu nie nachodzi już na kółko samochodu (#140).
- EN: **Energy flow diagram (battery + EV):** when an electric vehicle is shown in the Energy flow diagram, the home battery label now sits below the battery node so it never overlaps the car circle (#140).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.38

- PL: **Układ przycisków zamków według szerokości kafelka:** przyciski akcji na kafelkach zamków (zarówno 2-, jak i 3-przyciskowych) zawijają się teraz w nowy wiersz na podstawie rzeczywistej szerokości kafelka (`@container`), a nie szerokości całego okna — dzięki temu nazwa i stan zamka pozostają czytelne w wielokolumnowych siatkach na komputerach i tabletach oraz w dłuższych tłumaczeniach.
- EN: **Tile-width lock button wrapping:** lock tile action buttons (both 2- and 3-button locks) now wrap onto their own row based on the actual tile width (`@container`) rather than the viewport width, keeping lock names and states readable across multi-column desktop/tablet grids and longer translations.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.37

- PL: **Zamykanie strumieni kamer na żywo poza widokiem:** podgląd MJPEG na zakładce **Ochrona** działa teraz w odizolowanym dokumencie (`iframe`), dzięki czemu strumień natychmiast się zamyka po wyjściu z Ochrony, ukryciu karty, włączeniu wygaszacza lub usunięciu karty z widoku — i wraca po powrocie na ekran (z zachowaniem czytelnego podpisu na kafelku).
- EN: **Stop live camera streams when no longer visible:** live MJPEG previews on the **Security** tab now run inside a sandboxed document (`iframe`), so streams close immediately when leaving Security, hiding the tab, entering the screensaver or detaching the card — and resume cleanly when visible again (keeping the readable label gradient on live tiles).
- PL: **Stabilniejsze subskrypcje ustawień po ponownym połączeniu:** poprawiono cykl życia subskrypcji ustawień użytkownika i systemu przy reconnect, odłączeniu karty i zmianie konta w Home Assistant, zapobiegając duplikatom subskrypcji oraz mieszaniu danych między kontami.
- EN: **Cleaner preference subscriptions after reconnect:** improved the lifecycle of user and system preference subscriptions across WebSocket reconnects, card detaches and HA account switches, preventing duplicate subscriptions and stale callbacks from mixing data across accounts.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.36

- PL: **Woda z panelu Energii Home Assistant:** liczniki wody skonfigurowane w *Ustawienia → Pulpity → Energia* pojawiają się teraz na zakładce **Energia** jako chip i kafelek **Woda dziś** z dziennym kosztem z ceny w HA (obsługa wielu liczników, litrów i galonów oraz pełna edycja pod trybikiem **Dostosuj**; zakładka Energia pojawia się również wtedy, gdy woda jest jedynym źródłem, a ręczne opcje wody w `energy_page` zachowują pierwszeństwo).
- EN: **Water from the Home Assistant Energy dashboard:** water meters set up in *Settings → Dashboards → Energy* now appear on the **Energy** tab as a **Water today** chip and tile with today’s cost from the HA price (summing multiple meters, using litres/gallons like HA, with full **Customise** support; the Energy tab also shows when water is the only source, and manual `energy_page` water options keep priority).
- PL: **Natychmiastowe odświeżanie widoczności i nazw encji:** karta automatycznie odświeża cache encji po zmianie składu grup świateł (przy ukrywaniu członków grupy), zmianie `underlying_entities` w termostatach nadrzędnych oraz po usunięciu `friendly_name` (powrót do nazwy z rejestru i aktualizacja wyszukiwania).
- EN: **Live entity cache refresh for group members and names:** the card now refreshes its entity cache automatically when light group members change (with hidden group members enabled), when wrapper thermostat `underlying_entities` change, or when a `friendly_name` is removed (restoring the registry name and search text).
- PL: **Tłumaczenia:** wszystkie 17 języków zaktualizowane bez braków (`1455/1455`).
- EN: **Translations:** all 17 languages updated with zero missing strings (`1455/1455`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.35

- PL: **Komunikaty na scenie Domu i przełącznik prognozy:** na komputerze i tablecie aktywne komunikaty pojawiają się teraz bezpośrednio w miejscu 5-dniowej prognozy na scenie Domu (skalując się od 1 do 4 wierszy, z przyciskiem „Pokaż wszystkie” przy większej liczbie), a po ich zamknięciu wraca prognoza. Pod trybikiem **Dostosuj** na Domu dodano przełącznik **Prognoza na 5 dni**, a w **Ustawienia → Komunikaty** wybór **Czas komunikatu AGD** (`15 min / 30 min / 1 godz. / Do zamknięcia`, z natychmiastowym czyszczeniem po otwarciu drzwiczek).
- EN: **Home stage notices, forecast toggle and appliance notice duration:** on desktop and tablet screens, active notices now appear directly in the Home stage slot in place of the 5-day forecast (scaling smoothly from 1 to 4 rows, with a “Show all” button when there are more) and return to the forecast once dismissed. Home’s **Customise** gear bar gains a **5-day forecast** toggle, and **Settings → Notices** adds **Appliance notice duration** (`15 min / 30 min / 1 h / Until dismissed`, clearing right away when the appliance door opens).
- PL: **Czytelne zamki z 3 przyciskami i na telefonach:** zamki z trzecim przyciskiem („Otwórz drzwi”) oraz zamki na wąskich ekranach telefonów układają przyciski w osobnym wierszu pod nazwą i stanem, żeby tekst nigdy nie znikał.
- EN: **Readable 3-button and mobile lock tiles:** locks with three actions (“Unlock / Lock / Open door”) and locks on narrow phone screens now place their action buttons on their own row so the lock name and state stay clearly visible.
- PL: **Płynniejszy wygaszacz ekranu:** otwarte okno odtwarzacza mediów zamyka się automatycznie przy starcie wygaszacza bez przerywania odtwarzania, dym w wygaszaczu **Horyzont** animuje się płynniej przy mniejszym obciążeniu przeglądarki, a niezmienione ikony pogody w wygaszaczu nie są niepotrzebnie przebudowywane co minutę.
- EN: **Smoother screensaver:** an open media player dialog now closes automatically when the screensaver starts without interrupting playback, smoke in the **Horizon** screensaver animates with less layout work, and unchanged weather icons in the screensaver are reused instead of rebuilt every minute.
- PL: **Tłumaczenia:** wszystkie 17 języków zaktualizowane bez braków (`1454/1454`).
- EN: **Translations:** all 17 languages updated with zero missing strings (`1454/1454`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.34

- PL: **Jednoznaczne nazwy encji na wszystkich listach w Ustawieniach:** listy wyboru encji (m.in. pompa ciepła, temperatura zewnętrzna, powitanie, kafelek Energii, szybkie akcje, domownicy, zwierzęta, własne komunikaty, listy zakupów, czujniki energii/kosztów/ceny, „Dodaj kafelek”, czujnik mocy gniazdka oraz czujniki temperatury i wilgotności pokoju) pokazują teraz pełne nazwy z Home Assistanta z nazwą urządzenia zamiast krótkiej nazwy z kafelka, a przy powtórkach automatycznie dopisują urządzenie, integrację lub `entity_id` — zachowując własne nazwy i zapisując tylko identyfikatory encji.
- EN: **Distinct entity names across all Settings pickers:** entity lists in Settings (including heat pump roles, outdoor temperature, greeting, Energy tile, quick actions, people, pets, custom notices, shopping lists, energy/cost/price sensors, “Add tile”, socket power sensors, and room temperature/humidity pickers) now show full Home Assistant names with the device name instead of short tile labels, disambiguating remaining duplicates by device, integration or entity ID while keeping custom names and saving entity IDs only.
- PL: **Czytelniejsze wiersze list wyboru:** długie etykiety na listach wyboru w Ustawieniach automatycznie powiększają wysokość swojego wiersza zamiast wylewać się poza jego obrys.
- EN: **Cleaner picker rows:** long labels in Settings picker lists now expand their row height instead of overflowing.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.33

- PL: **Jednoznaczne nazwy kalendarzy w Ustawieniach:** listy wyboru **Kalendarze** oraz **Kalendarze koszy** pokazują teraz pełne nazwy kalendarzy z Home Assistanta, a przy powtarzających się nazwach automatycznie dopisują nazwę urządzenia, integracji lub identyfikator encji — zachowując własne nazwy i zapisując tylko `entity_id`.
- EN: **Distinct calendar names in Settings pickers:** the **Calendars** and **Bin calendars** pickers now show full Home Assistant calendar names and automatically append the device name, integration or entity ID when names collide, while preserving custom names and saving entity IDs only.
- PL: **Numerowane nazwy ogólne encji:** ogólne nazwy zakończone liczbą (np. `Motion 2`, `Energy 12`) zachowują teraz prefiks urządzenia z Home Assistanta zamiast być skracane do samej ogólnej końcówki.
- EN: **Numbered generic entity names:** generic entity names ending with a number (such as `Motion 2` or `Energy 12`) now keep their Home Assistant device prefix instead of being stripped down to the generic suffix.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.32

- PL: **Pełny odtwarzacz muzyki (zakładka Multimedia):** kliknięcie karty głośnika, soundbara, radia lub amplitunera otwiera teraz okno odtwarzacza dopasowane do możliwości urządzenia — okładka utworu, suwak postępu na żywo, głośność i wyciszenie, losowe odtwarzanie oraz powtarzanie (`off` / `all` / `one`), bez ingerencji w tryb „Dostosuj” ani karty TV.
- EN: **Full music player dialog (Media tab):** tapping a speaker, soundbar, radio or receiver card now opens a capability-aware player dialog with artwork, live progress slider, volume and mute, shuffle, and repeat (`off` / `all` / `one`), while keeping Customise mode and TV cards untouched.
- PL: **5-dniowa prognoza pogody na ekranie Dom:** w górnej scenie zakładki **Dom** (na komputerze i tablecie, ukryta na telefonie oraz podczas zdarzeń i alarmów) pojawia się 5-dniowa prognoza pogody z 15 nowymi wektorowymi piktogramami w stylu cienkiej linii z akcentem koloru; stuknięcie prognozy otwiera zakładkę **Pogoda**.
- EN: **5-day weather forecast on Home:** on desktop and tablet screens, the upper **Home** stage now shows a 5-day forecast with 15 crisp thin-line vector weather pictograms (hidden on phones and during stage events or alarms); tapping it opens the **Weather** tab.
- PL: **Nowe style wygaszacza ekranu:** w **Ustawienia → Ten ekran → Wygaszacz ekranu** można teraz wybrać spośród 5 wyglądów: **Kula i orbita** (domyślny z płynną animacją orbit i kolorem temperatury domu), **Stacja i pogoda** (z 5-dniową prognozą), **Horyzont** (z żywym pejzażem pogody), **Minimalny** (głęboka czerń OLED) oraz **Czarny ekran** — wszystkie z płynną ochroną przed wypalaniem ekranu.
- EN: **Selectable screensaver styles:** in **Settings → This screen → Screensaver**, choose between 5 styles: **Orb and rings** (default, with smooth orbit animation and house-temperature tint), **Station and weather** (with 5-day forecast), **Horizon** (with live weather scenery), **Minimal** (deep OLED black), and **Black screen** — all with smooth burn-in pixel shift.
- PL: **Tłumaczenia:** wszystkie 17 języków zaktualizowane bez braków (`1453/1453`).
- EN: **Translations:** all 17 languages updated with zero missing strings (`1453/1453`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.31

- PL: **Automatyczny motyw według słońca:** przycisk **Jak w systemie** w **Ustawienia → Ten ekran** zmienił nazwę na **Automatyczny** — od wschodu słońca ustawia motyw jasny, a po zachodzie ciemny (na podstawie `sun.sun` z lokalizacji Home Assistanta, bez ręcznych godzin).
- EN: **Automatic sunrise/sunset theme:** the **System** button in **Settings → This screen** is now **Automatic** — it switches to the light theme from sunrise and the dark theme after sunset using Home Assistant's `sun.sun` location entity, with no manual schedule needed.
- PL: **Pokoje — zawory, nawilżacze i termostaty-nakładki:** encje `valve.*` (nawadnianie, zawory wody i gazu) pojawiają się jako kafelki urządzeń z bezpiecznym przyciskiem Otwórz/Zamknij na dwa stuknięcia; nawilżacze (`humidifier.*`) dostały przycisk zasilania i ikonę wody, a kafelki urządzeń (poza AGD) mają przycisk **Więcej** otwierający okno szczegółów HA; głowice TRV sterowane przez Versatile Thermostat lub Better Thermostat są ukrywane automatycznie (można je przywrócić w oknie urządzenia).
- EN: **Rooms — valves, humidifiers and wrapper thermostats:** `valve.*` entities (irrigation, water or gas valves) now appear as device tiles with a two-tap Open/Close button; humidifiers (`humidifier.*`) get a power button and water icon, and non-appliance device tiles show a **More** button for HA details; TRVs managed by Versatile Thermostat or Better Thermostat are hidden automatically (and can still be shown again in the device dialog).
- PL: **Czytelność i nawigacja:** dodane kafelki czujników dobierają ikonę według `device_class`; sporty inne niż piłka nożna (np. NFL, NBA, NHL) pokazują tablicę wyników i właściwą ikonę zamiast piłki nożnej; górny pasek zakładek ukrywa częściowo ucięte napisy na krawędziach zarówno na komputerze, jak i na ekranach dotykowych.
- EN: **Visual clarity and navigation:** added sensor tiles pick their icon from `device_class`; non-soccer sports (such as NFL, NBA, NHL) show a scoreboard and matching sport icon instead of soccer artwork; the top navigation bar avoids partially clipped tab labels at the edges on both desktop and touch screens.
- PL: **Tłumaczenia i formatowanie:** poprawione formy liczby mnogiej przez `Intl.PluralRules` (w tym czeski, słowacki, rosyjski i rumuński), lokalizowane czasy trwania i ułamki minut, uzupełnione nazwy krajów F1 oraz komplet 17 języków bez braków (`1442/1442`).
- EN: **Translations and formatting:** improved plural forms via `Intl.PluralRules` (including Czech, Slovak, Russian and Romanian), localised durations and decimal minutes, complete F1 country translations, and all 17 languages up to date with zero missing strings (`1442/1442`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.30

- PL: **Pełny ekran i wygaszacz na tablet:** w **Ustawienia → Ten ekran** (lub przez `kiosk: true`, `screensaver: 300`, `screensaver_style: clock|black` w YAML) można włączyć wbudowany tryb pełnego ekranu bez dodatku `kiosk-mode` (bezpieczne wyjście przez **Pokaż menu HA**, **Edytuj pulpit** lub `?disable_km`) oraz wygaszacz z zegarem i pogodą albo czarnym ekranem (z delikatnym ruchem przeciw wypalaniu, zamykany stuknięciem, dzwonkiem lub alarmem, z przyciskiem **Pokaż teraz**).
- EN: **Wall tablet full screen and screensaver:** in **Settings → This screen** (or `kiosk: true`, `screensaver: 300`, `screensaver_style: clock|black` in YAML), enable built-in full screen without the `kiosk-mode` add-on (safe exits via **Show HA menu**, **Edit dashboard** or `?disable_km`) and a clock-and-weather or black screensaver (subtle burn-in shift, closed by tap, doorbell or alarms, with a **Show now** preview button).
- PL: **Kolumny na ekranie Dom:** w **Ustawienia → Ten ekran → Kolumny na Domu** (lub przez `home_columns` w YAML) można wybrać liczbę kolumn dla kart „Teraz” i pokoi na szerokim ekranie: **Automatycznie / 3 / 4 / 5** (zapamiętywane per urządzenie; na telefonie zawsze zostają 2 kolumny).
- EN: **Home screen columns:** in **Settings → This screen → Home screen columns** (or `home_columns` in YAML), choose the number of columns for the “Now” cards and rooms on wide screens: **Auto / 3 / 4 / 5** (saved per device; phones always keep 2 columns).
- PL: **Poprawki czytelności (Ochrona, Dostosuj i Komunikaty):** opcja **Ukryj nazwy obszarów** pod dodanymi kafelkami w trybie „Dostosuj”; czas ostatniego ruchu (`Ostatni ruch …`) i ostatniego kontaktu czujników bateryjnych (`Kontakt …`) w Ochronie; godzina rozpoczęcia alarmu dymu/zalania i przycisk **Wycisz syrenę** (gdy urządzenie udostępnia encję wyciszenia); opcjonalny komunikat **Milczące czujniki** na ekranie Dom (12 / 24 / 48 godz. bez kontaktu).
- EN: **Readability improvements (Security, Customise and Notices):** **Hide area names** toggle for added tiles in Customise mode; last motion time and last contact time for battery/sleeping safety sensors in Security; alarm start time and a **Silence siren** button for active smoke/leak alarms (when the device exposes a mute entity); optional **Silent sensors** notice on Home (12 / 24 / 48 h without contact).
- PL: **Pełne tłumaczenia:** wszystkie 17 języków zaktualizowane bez braków (`1440/1440`).
- EN: **Complete translations:** all 17 languages updated with zero missing strings (`1440/1440`).
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.29

- PL: **Własne zakładki:** w **Ustawienia → Zakładki w menu → Dodaj zakładkę** można utworzyć do 5 własnych zakładek z wybraną nazwą, ikoną (ikony Aury, ponad 110 ikon Home Assistant z wyszukiwaniem, dowolna nazwa `mdi:` lub własny plik `/local/…` z folderu `www`) oraz opcjonalnym obrazkiem na górze. Kafelki dowolnych encji (światła ze ściemniaczem, przełączniki, rolety i bramy, termostaty, multimedia, sceny i skrypty, czujniki, kamery) dodaje się i układa trybikiem „Dostosuj” (`◀ ▶`, `▲ ▼`, rozmiar obrazka, usuwanie). Ustawienia własnych zakładek zapisują się w osobnej sekcji konta HA, więc działają na wszystkich urządzeniach i przetrwają aktualizacje.
- EN: **Custom tabs:** in **Settings → Menu tabs → Add tab**, you can create up to 5 custom tabs with your own name, icon (Aura icons, 110+ Home Assistant icons with search, any `mdi:` icon by name, or an image from `/local/…`) and an optional picture on top. Add and arrange tiles for any entity (lights with dimmer, switches, blinds and gates, thermostats, media, scenes and scripts, sensors, cameras) using the Customise gear button (`◀ ▶`, `▲ ▼`, picture size, remove). Custom tabs are saved in their own section of your HA account, so they stay across devices and updates.
- PL: **Pełne tłumaczenia:** wszystkie 17 języków (w tym hiszpański i węgierski) zawierają pełny zestaw napisów dla własnych zakładek.
- EN: **Full translations:** all 17 languages (including Spanish and Hungarian) include the complete set of texts for custom tabs.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.28

- PL: **Pompa ciepła (zakładka Ogrzewanie):** opcjonalny kafelek pompy ciepła (domyślnie wyłączony; włączany w Ustawienia → Pompa ciepła lub przez `heating_page.heat_pump`) z rysunkiem jednostki zewnętrznej, wierszami stanu, mocy, modulacji, zasilania/powrotu/zadanej, CWU, prądu i ciepła dziś, wyliczanego COP, odszraniania, grzałki i usterki, wykrywaniem jednoznacznych czujników oraz czystszym układem bez termostatów pokojowych.
- EN: **Heat pump (Heating tab):** optional heat pump tile (off by default; enabled in Settings → Heat pump or via `heating_page.heat_pump`) with outdoor unit artwork, status, power, modulation, flow/return/target temperatures, hot water, electricity and heat today, calculated COP, defrost, electric backup heater and fault rows, unambiguous sensor detection, and a cleaner layout without room thermostats.
- PL: **Język węgierski (`hu`):** pełne tłumaczenie interfejsu (łącznie 17 języków), do wyboru w Ustawienia → Język lub automatycznie z profilu Home Assistant.
- EN: **Hungarian translation (`hu`):** full interface translation (17 languages in total), selectable in Settings → Language or automatically from your Home Assistant profile.
- PL: **Spójne „Dostosuj” na wszystkich zakładkach:** trybik pozwala ukrywać, przywracać oraz przesuwać w poziomie (`◀ ▶`) i w pionie (`▲ ▼`) wszystkie kafelki i bloki na zakładkach (w tym pompę ciepła, tryby/pracę/plan ogrzewania, pełną kartę EV, przepływ energii, urządzenia, jakość powietrza, pyłki, prognozy i zwierzęta), a trybik Ochrony przeniesiono do nagłówka obok tytułu.
- EN: **Consistent Customise mode across tabs:** the gear button now lets you hide, restore and reorder tiles and blocks both horizontally (`◀ ▶`) and vertically (`▲ ▼`) across tabs (including heat pump, heating modes/runtime/plan, full EV card, energy flow, devices, air quality, pollen, forecasts and pets), and the Security gear button moved into the title header.
- PL: **Przycisk Wł./Wył. na kafelku kotła:** gdy `heating_page.boiler` jest przełącznikiem (`switch` lub `input_boolean`), w Ustawienia → Kafelki w zakładce Ogrzewanie (lub przez `heating_page.boiler_control: true`) można włączyć bezpieczny przycisk sterowania na dwa stuknięcia.
- EN: **Optional boiler on/off button:** when `heating_page.boiler` is a `switch` or `input_boolean`, Settings → Tiles on the Heating tab (or `heating_page.boiler_control: true`) can add a safe two-tap on/off button to the boiler tile.
- PL: **Energia (osobne czujniki mocy) i Ochrona (wiele paneli alarmu):** obsługa osobnych dodatnich czujników poboru/oddawania sieci (`grid_import_power`/`grid_export_power`) oraz ładowania/rozładowania magazynu (`battery_charge_power`/`battery_discharge_power`) w YAML, Ustawieniach i wykrywaniu; `security_page.alarm` obsługuje listę wielu paneli alarmu z osobnymi chipami sekcji i wspólnym stanem.
- EN: **Energy (separate power sensors) and Security (multiple alarm panels):** support for separate positive grid import/export (`grid_import_power`/`grid_export_power`) and battery charge/discharge (`battery_charge_power`/`battery_discharge_power`) sensors in YAML, Settings and auto-detection; `security_page.alarm` now accepts a list of alarm panels with per-section chips and a combined state.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.27

- PL: **Język hiszpański (`es`):** pełne tłumaczenie interfejsu (łącznie 16 języków), do wyboru w Ustawienia → Język lub automatycznie z profilu Home Assistant.
- EN: **Spanish translation (`es`):** full interface translation (16 languages in total), selectable in Settings → Language or automatically from your Home Assistant profile.
- PL: **Odświeżony kafelek Klimatu na Domu:** większa tarcza temperatury oraz nowy piktogram termometru i fal ciepła.
- EN: **Refreshed Climate tile on Home:** larger temperature dial and updated thermometer and heat-wave artwork.
- PL: **Binarne czujniki baterii:** `binary_sensor` z klasą `battery` (`on` = niska, `off` = OK) są teraz zliczane na chipie i pasku komunikatów Domu oraz pokazywane w Ochronie.
- EN: **Binary battery sensors:** `binary_sensor` battery entities (`device_class: battery`, `on` = low, `off` = OK) are now counted in the Home battery chip and notices, and listed in Security.
- PL: **Strefy wewnątrz Domu i czystsza Ochrona na Domu:** mniejsza strefa położona w granicach strefy Dom liczy się teraz jako „W domu” (`in_zones` z zapasowym sprawdzaniem promienia); kafelek Ochrona na Domu pojawia się tylko przy realnych urządzeniach ochrony i bez duplikatów nazw czujników.
- EN: **Zones inside Home and cleaner Home Security card:** a smaller zone inside the Home zone now counts as "At home" (`in_zones` with radius fallback); the Security card on Home appears only when real security devices exist, with no duplicate sensor names.
- PL: **Jednostki temperatur i spójne nazwy:** czujniki temperatury w innej jednostce niż Home Assistant (°F/°C/K) są przeliczane na jednostkę HA; kafelki na Domu i sekcje Ustawień przejmują własne nazwy zakładek; nagłówek Klimatu pokazuje „Ogrzewanie” podczas grzania; liczby bez jednostki (np. COP) używają lokalnego separatora dziesiętnego, a nazwy urządzeń w Energii pomijają końcówkę „Energy”.
- EN: **Temperature unit conversion and cleaner names:** temperature sensors in another unit than Home Assistant (°F/°C/K) are converted to HA's unit before display; Home cards and Settings sections follow custom tab names; the Climate heading shows "Heating" when all air conditioners are heating; unitless numbers (such as COP) use the locale decimal separator, and Energy tab device names strip trailing "Energy" suffixes.
- PL: Dziękuję wszystkim za sugestie, tłumaczenia i zgłoszenia!
- EN: Thank you all for your suggestions, translations and reports!

## 0.19.26

- PL: **Zwierzęta w zakładce Osoby:** nowa sekcja pod domownikami dla lokalizatorów GPS (Tractive, Weenect) oraz klapek (Sure Petcare) z baterią, ostrzeżeniem poniżej 20% i linkiem do mapy. W Ustawieniach → Dom i domownicy → Zwierzęta wybierzesz encje lub ukryjesz sekcję.
- EN: **Pets on the People tab:** new section under people for GPS trackers (Tractive, Weenect) and pet flaps (Sure Petcare) with tracker battery, a warning from 20%, and a map link. In Settings → Home and household → Pets you can pick entities or hide the section.
- PL: **Pyłki w zakładce Pogoda:** nowy blok prognozy pyłków pod jakością powietrza z obsługą integracji Home Assistant (m.in. DWD, Google Pollen, AccuWeather, Tomorrow.io, Polleninformation.at, IQVIA) oraz opcjonalnym Open-Meteo dla Europy (wyłączone domyślnie w Ustawienia → Dom i domownicy → Pyłki z internetu).
- EN: **Pollen on the Weather tab:** new pollen forecast block under air quality supporting Home Assistant integrations (DWD, Google Pollen, AccuWeather, Tomorrow.io, Polleninformation.at, IQVIA) and opt-in Open-Meteo for Europe (off by default in Settings → Home and household → Pollen from the internet).
- PL: **Porządek w Ochronie:** sekcja Domownicy na dole Ochrony jest domyślnie ukryta, gdy widoczna jest zakładka Osoby (kliknięcie chipa u góry przenosi na Osoby; sekcję nadal można włączyć pod trybikiem w Ochronie), a Baterie czujników pokazują się w Ochronie tylko wtedy, gdy bateria czujnika jest słaba albo bez odczytu.
- EN: **Cleaner Security tab:** the duplicate People section at the bottom of Security is hidden by default when the People tab is visible (tapping the top chip jumps to People; still toggleable under the Security cog), and Sensor batteries only show in Security when an alarm sensor battery is low or unavailable.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.25

- PL: **Energia — prognoza PV:** nowy kafelek prognozy produkcji z instalacji słonecznej (Forecast.Solar, Solcast, Open-Meteo Solar Forecast).
- EN: **Energy — solar forecast:** new tile showing expected solar production (Forecast.Solar, Solcast, Open-Meteo Solar Forecast).
- PL: **Sport:** więcej dyscyplin i drużyn oraz szczegóły meczów i wydarzeń na żywo dla każdej dyscypliny.
- EN: **Sport:** more sports and teams, plus live match and event details for each sport.
- PL: **Dostosowywanie zakładek:** na każdej zakładce pod ikoną koła zębatego nad ilustracją można zmieniać rozmiar ilustracji, ukrywać kafelki, dodawać encje z wyszukiwarką i przestawiać kolejność strzałkami bez przeskakiwania strony.
- EN: **Tab customisation:** under the gear icon above each tab's illustration you can resize the illustration, hide tiles, add entities with search, and reorder tiles with arrows without the page jumping.
- PL: **Rolety i wygląd:** przyciski na kafelkach rolet reagują pewnie także w trakcie ruchu, odświeżona ilustracja zakładki Rolety i neumorficzne kafelki rolet, a w Domowym komforcie dodane piktogramy pokoi.
- EN: **Blinds and look:** buttons on blind tiles keep responding reliably while the blind is moving, refreshed Blinds tab artwork and neumorphic blind tiles, and room pictograms added in Home comfort.
- PL: **Komunikaty i baterie:** ostrzeżenia o otwartych oknach i drzwiach po 5 minutach z wygodnym przyciskiem `×` na telefonie; wykrywanie baterii z całego domu, wybór trybu chipa na Domu, próg `10–25%` bez YAML oraz opcjonalny komunikat „Słabe baterie” na pasku Domu.
- EN: **Notices and batteries:** open window/door notices after 5 minutes with a `×` dismiss button that works cleanly on phones; whole-home battery list, 3 Home chip modes, `10–25%` low-battery threshold without YAML, and an optional Low batteries notice on Home.
- PL: **Poprawki:** usunięty błąd na krańcowych położeniach rolety, usunięty surowy klucz `hidden_tabs` z opisu w Ustawieniach oraz poprawiony układ kart Sportu na telefonie.
- EN: **Fixes:** fixed an error when a blind reaches its end position, removed raw `hidden_tabs` text from Settings, and fixed Sport card text clipping and icon overlap on phones.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.24

- PL: **Ustawienia podzielone na sekcje:** zakładka Ustawienia ma teraz sześć przejrzystych sekcji — **Wygląd**, **Dom**, **Energia**, **Ogrzewanie**, **Urządzenia** i **Zaawansowane** (z Pulpitem i Home Assistant na dole). Przyciski skrótów na górze prowadzą prosto do sekcji, a wyszukiwarka ukrywa puste sekcje i znajduje sekcję także po jej nagłówku. Żadne ustawienia ani ich zapis się nie zmieniły.
- EN: **Settings organised into sections:** the Settings tab now groups its tiles under six clear headings — **Appearance**, **Home**, **Energy**, **Heating**, **Devices** and **Advanced** (with Dashboard and Home Assistant at the bottom). The shortcut buttons at the top jump straight to each section, and search hides empty sections and also matches section headings. No settings or saved preferences changed.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.23

- PL: **Pasek komunikatów na Domu:** nad „Teraz” pokazuje się pasek tylko z tym, co wymaga uwagi, i znika, gdy nic nie ma. Zbiera komunikaty Home Assistanta (`×` usuwa je także w HA), długo otwarte okna, drzwi i bramy (drzwi i bramy na czerwono jako ważne, okna na pomarańczowo jako ostrzeżenie), zakończone programy AGD, dostępne aktualizacje HA (tylko dla administratorów, domyślnie wyłączone) oraz własne czujniki, pomocniki i listy z szablonów.
- EN: **Notices bar on Home:** a bar above *Now* shows only what needs attention and disappears when empty. It collects Home Assistant notifications (`×` also dismisses them in HA), windows, doors and gates left open (doors and gates in red as important, windows in orange as warning), finished appliances, available HA updates (administrators only, off by default), and your own sensors, helpers or template lists.
- PL: **Ustawienia komunikatów:** w Ustawienia → Komunikaty na Domu włączysz lub wyłączysz poszczególne źródła, wybierzesz własne encje (z wyszukiwarką przy długiej liście) i ustawisz ich ważność (Informacja, Ostrzeżenie, Ważne), albo skonfigurujesz je w YAML pod `notices`.
- EN: **Notice settings:** in Settings → Notices on Home you can turn individual sources on or off, pick your own entities (with search for long lists) and set their importance (Info, Warning, Important), or configure them in YAML under `notices`.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.22

- PL: **Kosze w zakładce Kalendarz:** gdy jest zakładka Kalendarz, kosze pokazują się w niej pod wydarzeniami, a osobna zakładka Kosze znika z menu. Karta Kosze na Domu zostaje. Osobną zakładkę przywrócisz w Ustawienia → Dom i domownicy → Gdzie pokazać kosze.
- EN: **Bins in the Calendar tab:** when there is a Calendar tab, bins show there below the events and the separate Bins tab leaves the menu. The Bins card on Home stays. Bring the own tab back in Settings → Home and household → Where to show bins.
- PL: **Rodzaje odpadów:** własna nazwa, kolor i ikona dla każdego rodzaju odpadów (Ustawienia → Rodzaje odpadów) i więcej rozpoznawanych rodzajów.
- EN: **Waste types:** own name, colour and icon per waste type (Settings → Waste types) and more known types.
- PL: **Układ:** przyciski i teksty nie zasłaniają innych elementów, także na małych ekranach.
- EN: **Layout:** buttons and texts no longer cover other content, also on small screens.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.21

- PL: **Kosze:** po dzisiejszym odbiorze można od razu pokazywać następny. Ustawienia → Dom i domownicy → Dzisiejszy odbiór: cały dzień (jak dotąd), do 9:00, do 12:00 albo do 15:00.
- EN: **Bins:** after today's collection the next one can be shown right away. Settings → Home and household → Today's collection: all day (as before), until 9:00, 12:00 or 15:00.
- PL: **Ogrzewanie:** kafelki Tryb ogrzewania, Praca kotła dziś i Plan ogrzewania można osobno ukryć (Ustawienia → Kafelki w zakładce Ogrzewanie).
- EN: **Heating:** the Heating mode, Boiler runtime today and Heating plan tiles can be hidden one by one (Settings → Tiles on the Heating tab).
- PL: **Pokoje:** gdy gniazdko ma w nazwie słowo „lampa” lub podobne, Aura zapyta, czy pokazywać je jako światło.
- EN: **Rooms:** when a smart plug has a lamp word in its name, Aura asks whether to show it as a light.
- PL: **Rolety:** suwak pozycji w osobnym rzędzie na całą szerokość kafelka.
- EN: **Blinds:** the position slider has its own full-width row on the tile.
- PL: **Ustawienia:** pogrubione nagłówki, jeden rozmiar przycisków, a w parach wł./wył. najpierw wybór „na tak”.
- EN: **Settings:** bold headings, one button size, and the positive choice first in on/off pairs.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.20

- PL: **Nowy język: portugalski** (Português).
- EN: **New language: Portuguese** (Português).
- PL: **Rolety: przyciski pozycji dla każdej rolety.** Na kafelku rolety w zakładce Rolety są przyciski, domyślnie 25%, 50% i 75%, które ustawiają tylko tę jedną roletę. Własne wartości (najwyżej 4) albo brak przycisków ustawisz w oknie rolety (Dostosuj → roleta).
- EN: **Blinds: position buttons for each blind.** The blind tile on the Blinds tab has buttons, by default 25%, 50% and 75%, that move only that blind. Pick your own values (up to 4) or none in the blind's window (Customise → blind).
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.19

- PL: **Nowy język: rosyjski** (Русский).
- EN: **New language: Russian** (Русский).
- PL: **Zakładka Klimat nazywa się teraz „Domowy komfort”.** Własna nazwa zakładki ustawiona w Ustawieniach zostaje bez zmian.
- EN: **The Climate tab is now called "Home comfort".** A tab name you set yourself in Settings stays as it is.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.18

- PL: **Wyszukiwarka w Ustawieniach:** wpisz słowo, a zostaną tylko pasujące kafelki. Enter przewija do pierwszego, Esc czyści pole.
- EN: **Search in Settings:** type a word and only the matching tiles stay. Enter jumps to the first one, Esc clears the field.
- PL: **Kilka kalendarzy koszy:** `bins.calendar` może być listą (np. osobny kalendarz dla każdego koloru kosza), także w Ustawienia → Kalendarze koszy.
- EN: **Several bin calendars:** `bins.calendar` can be a list (e.g. one calendar per bin colour), also in Settings → Bin calendars.
- PL: **Ochrona:** chip w banerze przewija do sekcji tak, że pierwszy rząd nie chowa się pod paskiem. Chip „N bez odczytu” prowadzi do czujników bez odczytu i na chwilę je podświetla.
- EN: **Security:** a banner chip scrolls to its section without hiding the first row under the header. The "N without a reading" chip takes you to those sensors and highlights them for a moment.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.17

- PL: **Kosze w wielu językach:** nazwy odpadów po norwesku, szwedzku, duńsku, niemiecku, holendersku, francusku, włosku, czesku, słowacku i rumuńsku dostają właściwy kolor. „Glass/Metallemballasje” to szkło.
- EN: **Bins in many languages:** waste type names in Norwegian, Swedish, Danish, German, Dutch, French, Italian, Czech, Slovak and Romanian get the right colour. "Glass/Metallemballasje" is glass.
- PL: **Ogrzewanie bez gazu:** kafelek „Gaz dziś” pokazuje się tylko, gdy jest gaz. Z ustawioną pompą aktywne obiegi idą za pompą, więc nie migają przy palniku włączającym się i wyłączającym.
- EN: **Heating without gas:** the "Gas today" tile shows only when there is gas. With a pump set, active circuits follow the pump, so they do not blink with an on/off burner.
- PL: **Cena prądu:** waluta z Home Assistant jest wybrana od razu, a jednostka zależy od kraju (np. ct/kWh w Niemczech). Dostępne PLN, GBP i EUR.
- EN: **Electricity price:** the currency from Home Assistant is selected by default and the unit follows the country (e.g. ct/kWh in Germany). PLN, GBP and EUR are available.
- PL: **Ustawienia:** kafelki „Pulpit” i „Home Assistant” są teraz na samym dole.
- EN: **Settings:** the "Dashboard" and "Home Assistant" tiles are now at the bottom.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.16

- PL: **Ogrzewanie w mieszkaniu bez kotła:** nowe ustawienie Rodzaj domu (Automatycznie, Dom z kotłem, Mieszkanie bez kotła). W mieszkaniu zakładka Ogrzewanie pokazuje przegląd pokoi zamiast kotła, przyciski Ciepło, Oszczędnie, Dogrzej, Harmonogram oraz −/+ dla wszystkich pokoi.
- EN: **Heating in a flat without a boiler:** new Home type setting (Automatic, House with boiler, Flat without boiler). In a flat the Heating tab shows a room overview instead of the boiler, Warm, Save, Heat up and Schedule buttons, and −/+ for all rooms.
- PL: **Plan ogrzewania:** administrator ustawia godziny i temperatury (także dla pojedynczych pokoi). Aura zapisuje w HA pomocnika Harmonogram i jedną automatyzację, więc plan działa także przy zamkniętym panelu.
- EN: **Heating plan:** an administrator sets times and temperatures (also per room). Aura saves a Schedule helper and one automation in HA, so the plan runs even when the dashboard is closed.
- PL: **Klimat i Ogrzewanie bez powtórzeń:** gdy zakładka Ogrzewanie jest widoczna, Klimat nie pokazuje drugi raz termostatów grzejników, tylko odnośnik.
- EN: **Climate and Heating without duplicates:** when the Heating tab is visible, Climate no longer repeats the radiator thermostats and links to Heating instead.
- PL: **Ochrona:** stan alarmu jest zawsze widoczny w zakładce (np. przy niepełnych danych), a kafelek na Domu pokazuje stan jak zakładka oraz liczbę kamer i czujników.
- EN: **Security:** the alarm state always stays visible on the tab (e.g. with incomplete data), and the Home tile shows the state like the tab plus the number of cameras and sensors.
- PL: **Kafelek Klimat bez termostatu:** pod średnią temperaturą do 4 pomieszczeń z temperaturą.
- EN: **Climate tile without a thermostat:** up to 4 rooms with their temperature under the average.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.15

- PL: **Karta Kalendarz na Domu (opcjonalna):** najbliższe wydarzenie i kolejne trzy z kolorami kalendarzy. Włączysz ją w Ustawienia → Karty na Domu → Kalendarz albo przez `calendar` w `overview`. Gdy jest włączona, chip wydarzenia znika z nagłówka.
- EN: **Calendar card on Home (optional):** the next event and three more, with calendar colours. Turn it on in Settings → Home screen cards → Calendar or add `calendar` to `overview`. When it is on, the event chip disappears from the header.
- PL: **Pogoda, kafelek Słońce:** duża godzina to najbliższe zdarzenie (wschód lub zachód), drugie jest raz pod spodem, a przy każdym widać dzień (dziś, jutro).
- EN: **Weather, Sun tile:** the big time is the next event (sunrise or sunset), the other one is shown once below, each with its day (today, tomorrow).
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.14

- PL: **Kopia ustawień w pliku:** w Ustawieniach Aura domu możesz zapisać kopię jako plik `.json` i wczytać ją z pliku, np. na tablecie ściennym. Dotychczasowe przyciski to teraz „Kopiuj jako tekst” i „Wczytaj z tekstu”.
- EN: **Settings backup as a file:** in Aura domu settings you can save the backup as a `.json` file and restore it from a file, for example on a wall tablet. The existing buttons are now "Copy as text" and "Restore from text".
- PL: **Rolety:** większy suwak pozycji, wygodniejszy do palca.
- EN: **Blinds:** a bigger position slider that is easier to use with a finger.
- PL: **Pogoda na ekranie głównym:** chip pokazuje nazwę pogody dla każdego stanu (np. deszcz ze śniegiem, grad) zamiast surowego tekstu.
- EN: **Weather on Home:** the chip shows the weather name for every state (e.g. snowy-rainy, hail) instead of the raw text.
- PL: **Pomoc:** nowe FAQ dla błędów widocznych tylko w aplikacji Home Assistant (wyczyść pamięć podręczną aplikacji), także po niemiecku.
- EN: **Help:** new FAQ for errors that only show in the Home Assistant app (reset the app's frontend cache), also in German.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.13

- PL: **Wentylatory w pokoju:** wentylatory (także przełączniki z kategorią „Wentylator”) mają własną sekcję „Wentylatory” zamiast „Światła”.
- EN: **Fans in a room:** fans (also switches with the "Fan" category) have their own "Fans" section instead of "Lights".
- PL: **Kategoria „Inne”:** przełącznik z kategorią „Inne” nie znika z pokoju, tylko pokazuje się w sekcji „Inne”.
- EN: **"Other" category:** a switch set to "Other" no longer disappears from its room; it shows in an "Other" section.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.12

- PL: **Pytaj przed przełączeniem:** opcjonalnie światło lub przełącznik zmienia stan dopiero po drugim stuknięciu (w ciągu 5 s). Włączysz to dla jednego urządzenia w karcie (Dostosuj → urządzenie → „Pytaj przed przełączeniem”) albo w YAML: `confirm_toggles: true` lub lista encji. Domyślnie wyłączone.
- EN: **Confirm before switching:** optionally a light or switch changes only after a second tap (within 5 s). Turn it on for one device in the card (Customise → device → "Confirm before switching") or in YAML: `confirm_toggles: true` or a list of entities. Off by default.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.11

- PL: **Nowy język: słowacki** (Slovenčina).
- EN: **New language: Slovak** (Slovenčina).
- PL: **Ochrona:** nagłówek sekcji czujników dopasowuje się sam: „Okna”, „Drzwi” albo „Drzwi i okna”, zależnie od typu czujników w Home Assistant.
- EN: **Security:** the contact sensor heading now fits the sensors: "Windows", "Doors" or "Doors and windows", based on their device class in Home Assistant.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.10

- PL: **Ciemny motyw:** osobne rysunki nagłówków zakładek do ciemnego tła, ostre i bez prostokąta. Rysunki są też ostrzejsze w jasnym motywie.
- EN: **Dark theme:** separate tab header drawings made for the dark background, sharp and without a rectangle. Drawings are also sharper in the light theme.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.9

- PL: **Pokoje na telefonie:** rysunek na kafelku jest mniejszy i zostaje w prawym dolnym rogu, nie wchodzi pod przycisk żarówki.
- EN: **Rooms on a phone:** the tile drawing is smaller and stays in the bottom-right corner, not under the bulb button.
- PL: **Nagłówek pokoju** ma ten sam rysunek co kafelek (np. Drukarka 3D, Kocia strefa, WC, Korytarz), a nie ogólny.
- EN: **The room header** has the same drawing as its tile (for example 3D printer, cat corner, WC, hallway), not a generic one.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.8

- PL: **Nowe rysunki** w nagłówkach Multimediów i Ustawień.
- EN: **New drawings** in the Media and Settings headers.
- PL: **Sport:** w kreatorze „Dodaj drużynę” sporty mają jasne nazwy (piłka nożna na górze, „Futbol amerykański (NFL)” zamiast mylącego „Football”). Drużyny innych sportów (NFL, NBA, NHL…) też są widoczne: najbliższy mecz i wynik; tabela i forma tylko dla piłki nożnej. Zakładka nazywa się wtedy „Sport”.
- EN: **Sport:** in "Add team" the sports have clear names (football (soccer) first, "American football (NFL)" instead of a confusing "Football"). Teams of other sports (NFL, NBA, NHL…) are shown too: the next game and the score; the table and form only for football (soccer). The tab is then called "Sport".
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.7

- PL: **Nowe rysunki w nagłówkach zakładek:** Pokoje, Klimat, Ogrzewanie, Kalendarz, Energia, Ochrona, Osoby, Kosze i Piłka. W ciemnym motywie odwracają się same.
- EN: **New drawings in the tab headers:** Rooms, Climate, Heating, Calendar, Energy, Security, People, Bins and Football. They invert by themselves in the dark theme.
- PL: **Karta auta na zakładce Energia** (#30): duży procent baterii z zasięgiem i limitem ładowania, stan (ładowanie, podłączone, jazda, zaparkowane, uśpione), szczegóły tylko gdy są w HA (czas do pełna, dodana energia, zamki, otwarte drzwi i szyby, tryb strażnika, kabina, opony z przeliczeniem bar/psi/kPa, przebieg, oprogramowanie, ładowarka). Rysunek auta bez marki z animacją: kabel przy ładowaniu, kręcące się koła przy jeździe. Auta z HA (np. Tesla) są wykrywane same; więcej w `energy_page.ev`.
- EN: **Car card on the Energy tab** (#30): big battery percentage with range and charge limit, status (charging, plugged in, driving, parked, asleep), details only when HA has them (time to full, energy added, locks, open doors and windows, sentry mode, cabin, tyres converted to bar/psi/kPa, odometer, software, charger). An unbranded car drawing with animation: the cable while charging, turning wheels while driving. Cars in HA (for example Tesla) are found by themselves; more in `energy_page.ev`.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.6

- PL: **Powitanie z czujnika HA:** Ustawienia → Dom i domownicy → Powitanie albo `greeting_entity`. Np. szablon „Dzień dobry, Ewa i Jan” na tablecie z kontem technicznym.
- EN: **Greeting from a HA sensor:** Settings → Home and household → Greeting, or `greeting_entity`. For example a template "Good morning, Eugenia and Jens" on a tablet with a technical account.
- PL: **Deutsch:** poprawki słownictwa i jednolite nazwy zakładek (od społeczności).
- EN: **Deutsch:** wording fixes and consistent tab names (from the community).
- PL: **Zakupy:** kafelek na Domu z listą zakupów z Home Assistant (`todo.*`, np. lista HA, Mealie, Bring, Todoist). Stuknięcie otwiera listę: dopisywanie, odhaczanie i „Wyczyść kupione”. Kilka list z przełączaniem; wybór list w Ustawienia → Dom i domownicy. Wspólna dla wszystkich domowników.
- EN: **Shopping:** a Home tile with your shopping list from Home Assistant (`todo.*`, for example the HA list, Mealie, Bring, Todoist). Tap it to open the list: add, tick off and "Clear bought". Several lists with switching; choose lists in Settings → Home and household. Shared by everyone at home.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.5

- PL: **AGD w każdym języku** (od społeczności): zmywarki, pralki, suszarki, ekspresy do kawy i piekarniki z Home Connect, Miele, SmartThings, LG ThinQ i podobnych są rozpoznawane niezależnie od języka HA. Karta pokazuje stan, drzwi, start, czas trwania, koniec i postęp, a w spoczynku wybór programu ze **Startem**; w trakcie **Stop** i Pauza. Start i Stop wymagają drugiego stuknięcia. Powiadomienie po końcu programu.
- EN: **Appliances in any language** (from the community): dishwashers, washers, dryers, coffee machines and ovens from Home Connect, Miele, SmartThings, LG ThinQ and similar are recognised in any HA language. The card shows status, door, start time, duration, end and progress, and while idle a programme picker with **Start**; while running **Stop** and Pause. Start and Stop need a second tap. A notice when a programme ends.
- PL: **Własne nazwy zakładek:** Ustawienia → Zakładki w menu → przycisk przy zakładce, np. „Ciepło” zamiast „Klimat”. Zapis na koncie HA.
- EN: **Your own tab names:** Settings → Tabs in the menu → the button next to a tab, for example "Warmth" instead of "Climate". Saved to your HA account.
- PL: **Fotowoltaika:** stare źródło PV bez czujnika mocy (zostawione tylko dla historii) nie ukrywa już mocy PV.
- EN: **Solar:** an old PV source without a power sensor (kept only for history) no longer hides the PV power.
- PL: **Multimedia:** schowane odtwarzacze są domyślnie zwinięte (sama liczba), lista po stuknięciu.
- EN: **Media:** hidden players are collapsed by default (just the count), the list opens on tap.
- PL: **Animacje wyłączone** wyłączają też pochylanie kafelków pod myszką.
- EN: **Animations off** also turns off the tile tilt under the mouse.
- PL: **Energia:** zero bez minusa (zamiast „-0 kWh”), licznik gazu chowa się bez czujnika gazu, bez powtórzonego kafelka „Moc teraz”, jeden opis pod kosztami zamiast „Odczyt” w każdej linii.
- EN: **Energy:** zero without a minus sign (instead of "-0 kWh"), the gas meter hides without a gas sensor, no repeated "Power now" tile, one note under costs instead of "Reading" on every line.
- PL: **Nazwy:** czujniki nazwane tylko „Energia”, „Ruch” itp. dostają pełną nazwę z urządzeniem.
- EN: **Names:** sensors named only "Energy", "Motion" and similar get the full name with the device.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.4

- PL: **ไทย.** Tłumaczenie na tajski od społeczności. Przy tajskim profilu HA karta przełącza się sama.
- EN: **ไทย.** A Thai translation from the community. With a Thai HA profile the card switches by itself.
- PL: **Piłka: dodawanie drużyn w Aurze.** Ustawienia → Sport → Dodaj drużynę: sport, liga, wyszukanie drużyny i gotowe. Aura uruchamia kreator Team Tracker w HA (konto administratora). Lista śledzonych drużyn z usuwaniem.
- EN: **Football: add teams in Aura.** Settings → Sport → Add team: sport, league, search for the team and done. Aura runs the Team Tracker setup in HA (administrator account). A list of followed teams with remove.
- PL: **Piłka:** tabela i terminarz innej ligi nie pokazują się już przy ulubionej drużynie (np. tabela Premier League przy Barcelonie).
- EN: **Football:** a table and fixtures from another league no longer show for your favourite team (for example the Premier League table with Barcelona).
- PL: **Chip „słabe baterie”** na Domu można stuknąć: lista słabych baterii, „Wycisz” dla pojedynczej baterii i wyłączenie całego chipa. Ochrona dalej pokazuje wszystkie.
- EN: **The "low batteries" chip** on Home can be tapped: a list of low batteries, "Mute" for a single battery and turning the whole chip off. Security still shows all of them.
- PL: **Kafelek Energia:** w Ustawienia → Dom i domownicy wybierzesz czujnik dla dużej liczby i wykresu, np. pobór z sieci zamiast poboru domu.
- EN: **Energy tile:** in Settings → Home and household choose the sensor for the big number and the chart, for example grid import instead of home use.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.3

- PL: **Dansk.** Pełne tłumaczenie na duński, przysłane przez społeczność. Przy duńskim profilu HA karta przełącza się sama.
- EN: **Dansk.** A full Danish translation from the community. With a Danish HA profile the card switches by itself.
- PL: **Daty z czujników** podawane jako tekst (np. 2026-10-15T14:36:42…) są pokazywane czytelnie: dziś sama godzina, inny dzień data i godzina.
- PL: **Ikona urządzenia:** w oknie urządzenia można wybrać ikonę Aury (36 do wyboru). Aura ma własne ikony w jednym stylu i nie używa ikon z HA.
- PL: **Kafelek Piłki na Domu** ma swój rysunek.
- EN: **Dates from sensors** sent as text (for example 2026-10-15T14:36:42…) now show in a readable way: only the time for today, the date and time for other days.
- EN: **Device icon:** choose an Aura icon in the device window (36 to pick from). Aura has its own icons in one style and doesn't use HA icons.
- EN: **The Football tile on Home** has its own drawing.
- PL: **Zakładka Osoby** (od społeczności): gdzie jest każdy domownik, bateria telefonu i ładowanie, opcjonalnie odczyty zdrowia (YAML). Dane z aplikacji Home Assistant na telefonie. **Adres jest domyślnie ukryty**; włączysz go w Ustawienia → Dom i domownicy.
- EN: **People tab** (from the community): where each person is, phone battery and charging, optional health readings (YAML). Data from the Home Assistant app on the phone. **The address is hidden by default**; turn it on in Settings → Home and household.
- PL: **Nowy obszar z HA** (jeszcze bez urządzeń) jest na liście pokoi w oknie urządzenia. Po przeniesieniu urządzenia pokój pojawia się w Aurze.
- EN: **A new HA area** (still without devices) is in the room list in the device window. Move a device there and the room shows in Aura.
- PL: **„Zeruj naliczanie”** w ustawieniach kosztów nie zwija już okna, więc od razu widać „Stuknij ponownie, aby wyzerować”.
- EN: **"Reset counting"** in the energy cost settings no longer closes them, so "Tap again to reset" shows right away.
- PL: **Nowe rysunki:** czytelniejsze Wejście, Światła i Ochrona na Domu oraz nowe piktogramy pokoi: Biuro, Pokój dziecka, Balkon / Taras, Kotłownia, Strych i Siłownia.
- EN: **New drawings:** clearer Entrance, Lights and Security on Home, and new room pictures: Office, Kids room, Balcony / Terrace, Boiler room, Attic and Gym.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.2

- PL: **Zegar 12 / 24 h.** Domyślnie jak w profilu użytkownika HA; w Ustawieniach → Ten ekran można wybrać 24 h albo 12 h (AM/PM) na danym urządzeniu. Dotyczy zegara i wszystkich godzin w Aurze.
- PL: **Włączniki światła** nazwane od pomieszczenia (np. „Kuchnia”) trafiają do świateł, gdy model urządzenia w HA to np. „Wall Switch”, „Light Switch” albo „Dimmer”.
- EN: **12 / 24 h clock.** By default it follows your HA user profile; in Settings → This screen you can choose 24 h or 12 h (AM/PM) on each device. It covers the clock and all times in Aura.
- EN: **Light switches** named after a room (for example "Kitchen") now show as lights when the HA device model is for example "Wall Switch", "Light Switch" or "Dimmer".
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.1

- PL: **Nowy wykres cen prądu:** 24 zaokrąglone słupki godzinowe (dane co 15 i 30 min są uśredniane), przełącznik Dzisiaj / Jutro, „Aktualna cena” w kolorze, przerywana linia „Teraz”, najniższa i najwyższa cena na dole.
- PL: **Gniazdka:** przy dwóch czujnikach mocy Aura pomija „zużycie własne” gniazdka i bierze właściwy pobór. W oknie gniazdka można też wybrać czujnik mocy ręcznie.
- EN: **New electricity price chart:** 24 rounded hourly bars (15 and 30 minute data is averaged), a Today / Tomorrow switch, the current price in colour, a dashed "Now" line, the lowest and highest price at the bottom.
- EN: **Sockets:** with two power sensors, Aura skips the plug's own consumption and uses the real power use. You can also choose the power sensor in the socket window.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.19.0

- PL: **Piłka nożna.** Nowa zakładka obok F1: najbliższy mecz z odliczaniem i rysunkiem stadionu, wynik na żywo z minutą, ostatni wynik, forma (W/R/P) z historii HA, tabela ligi wokół ulubionej drużyny i terminarz. Dane z darmowej integracji Team Tracker (HACS, ESPN). Tabela i terminarz z dowolnej integracji, która je podaje (np. Soccer Live), albo z encji w `football`. Drużyny mają tarcze Aury z inicjałami i kolorami; logo z integracji jest opcją.
- PL: **Ustawienia → Sport:** F1, piłka nożna, oba albo ukryte; ulubiona drużyna; tryb bez spoilerów; herby. Opcjonalny kafelek meczu w „Teraz” na Domu.
- EN: **Football.** A new tab next to F1: the next match with a countdown and a stadium drawing, the live score with the minute, the last result, form (W/D/L) from HA history, the league table around your favourite team, and fixtures. Data from the free Team Tracker integration (HACS, ESPN). The table and fixtures come from any integration that provides them (for example Soccer Live) or from entities set in `football`. Teams get Aura shields with initials and colours; logos from the integration are optional.
- EN: **Settings → Sport:** F1, football, both or hidden; favourite team; spoiler-free mode; badges. An optional match tile in "Now" on Home.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.18.10

- PL: **Ελληνικά.** Pełne tłumaczenie na grecki, przysłane przez społeczność jako pull request. Wybór w Ustawieniach → Język, a przy greckim profilu HA karta przełącza się sama.
- PL: **Koszty energii z własnych czujników.** Ustawienia kosztów energii: wskaż czujniki z HA dla kosztu dnia, kosztu miesiąca i prognozy rachunku (np. z opustem albo z własnej taryfy). Aura pokaże je zamiast własnego wyliczenia, a prognoza pojawi się na karcie kosztów. Zapis na koncie HA.
- PL: **Prostsze ustawienia kosztów:** stała cena bez wpisanej waluty używa waluty z Home Assistant; „zł” jest rozpoznawane jako PLN.
- EN: **Ελληνικά.** A full Greek translation from the community, sent as a pull request. Choose it in Settings → Language; with a Greek HA profile the card switches by itself.
- EN: **Energy costs from your own sensors.** In the energy cost settings, choose HA sensors for today's cost, this month's cost and a bill forecast (for example with a discount or your own tariff). Aura shows them instead of its own calculation, and the forecast appears on the cost card. Saved to your HA account.
- EN: **Simpler cost settings:** a fixed price without a currency uses the Home Assistant currency; "zł" is recognised as PLN.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.18.9

- PL: **Górne menu na komputerze.** Gdy zakładki się nie mieszczą, po bokach pojawiają się strzałki, a kółko myszy przewija pasek w poziomie. Logo „Aura domu” wraca na Dom. Aktywna zakładka jest zawsze cała widoczna. Na telefonie bez zmian.
- PL: **Klimatyzacja:** w trybie bez jednej nastawy (sam nawiew, osuszanie) albo z zakresem od–do karta nie pisze już „wyłączone”, tylko pokazuje tryb albo zakres.
- PL: **Ceny prądu:** rozpoznawane jest też „groszy/kWh”, a ceny w PLN za MWh (np. RCE) są przeliczane na kWh.
- EN: **Top menu on a computer.** When the tabs don't fit, arrows show at the sides and the mouse wheel scrolls the bar sideways. The "Aura domu" logo goes back to Home. The active tab is always fully visible. No change on phones.
- EN: **Air conditioning:** in a mode without a single set point (fan only, dry) or with a from–to range, the card no longer says "off". It shows the mode or the range.
- EN: **Electricity prices:** "groszy/kWh" is recognised too, and prices in PLN per MWh (for example RCE) are converted to kWh.
- PL: **Ustawienia → Dom i domownicy (bez YAML).** Szybkie akcje pod kulą: sceny, skrypty, światła i przełączniki, w wybranej kolejności. Pokoje na Domu: które i w jakiej kolejności (zakładka Pokoje pokazuje wszystkie). Domownicy: np. bez konta technicznego. Kalendarze do zakładki Kalendarz i ukrywanie wydarzeń ze słowami (np. urodziny). Ikona każdej szybkiej akcji do wyboru. Kosze z dowolnego kalendarza HA. Temperatura na zewnątrz z własnego czujnika zamiast prognozy. Zapis na koncie HA.
- PL: **Okno urządzenia:** „Tylko podgląd” chowa przyciski i blokuje polecenia z Aury. „Nie licz w ocenie Ochrony” pomija błędnie wykryty czujnik w stanie domu, a urządzenie dalej jest widoczne w pokoju. „Ukryj w Aura domu” działa jak dotąd.
- EN: **Settings → Home and household (no YAML).** Quick actions under the orb: scenes, scripts, lights and switches, in your order. Rooms on Home: which ones and in what order (the Rooms tab shows all). Household: for example without a technical account. Calendars for the Calendar tab, and hiding events with chosen words (for example birthday). A chosen icon for each quick action. Bins from any HA calendar. Outdoor temperature from your own sensor instead of the forecast. Saved to your HA account.
- EN: **Device window:** "View only" hides the buttons and blocks commands from Aura. "Don't count in Security status" leaves a wrongly detected sensor out of the home status, while the device still shows in its room. "Hide in Aura domu" works as before.
- PL: **Gniazdka:** Aura rozpoznaje też gniazdka nazwane od sprzętu (np. „Lodówka”) po modelu urządzenia w HA, np. „Zigbee smart plug”, „Smart Plug”, TS011F.
- EN: **Sockets:** Aura also finds plugs named after what they power (for example "Fridge") by the device model in HA, for example "Zigbee smart plug", "Smart Plug", TS011F.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.18.8

- PL: **Energia na Domu: zużycie z wielu taryf.** Pod mocą karta pokazuje zużycie, np. „278,5 kWh · w tym miesiącu”. Automatycznie sumuje liczniki miesięczne (utility_meter) jednego licznika ze wszystkimi taryfami. W Ustawieniach → Czujniki energii → „Zużycie na karcie Energia” można dodać i usunąć pojedyncze czujniki. Sumowane są tylko kWh z tego samego okresu, a grupa i jej składowe nie są liczone dwa razy. Poprawka: licznik kWh z „taryfą” w nazwie nie jest już brany za cenę prądu.
- PL: **Gniazdka w pokojach.** Nowa sekcja „Gniazdka”: włącz / wyłącz i pobór mocy, gdy gniazdko ma czujnik. Aura wykrywa gniazdka (klasa outlet albo nazwa plug, socket, gniazdko) w obszarach HA, także dla pokoi z własnej listy `rooms` (obszar o tym samym id albo nazwie), ale nie światła i nie przełączniki ustawień urządzeń (LED, blokada, ochrona). Kategoria „Gniazdko” w oknie urządzenia dodaje inny przełącznik, a „Inne” albo „Ukryj” chowa gniazdko. Pokój bez gniazdek nie ma tej sekcji.
- PL: **Wykres cen prądu na zakładce Energia.** Ceny na dziś i jutro z Nord Pool, Octopus Energy, Energi Data Service, ENTSO-e, Amber i podobnych integracji: cena teraz, min. i maks., pionowa linia „Teraz” i delikatne kolory tanich, zwykłych i drogich godzin. Przedziały 15, 30 i 60 minut, ceny ujemne i strefa czasowa HA. Bez cen na jutro pokazuje tylko dziś. Wybór encji albo ukrycie w Ustawieniach → Czujniki energii. Bez ApexCharts.
- EN: **Energy on Home: usage from several tariffs.** Under the power, the card shows usage, for example "278.5 kWh · this month". By default it adds up the monthly meters (utility_meter) of one meter with all its tariffs. In Settings → Energy sensors → "Usage on the Energy card" you can add and remove single sensors. Only kWh from the same period are added up, and a group and its parts are not counted twice. Fix: a kWh meter with "tariff" in its name is no longer taken for the electricity price.
- EN: **Sockets in rooms.** A new "Sockets" section: on / off and power use when the plug has a power sensor. Aura finds plugs (outlet class, or plug, socket in the name) in HA areas, also for rooms from your own `rooms` list (the area with the same id or name), but not lights and not device settings switches (LED, child lock, protection). The "Socket" category in the device window adds another switch, and "Other" or "Hide" removes a plug. A room without plugs has no such section.
- EN: **Electricity price chart on the Energy tab.** Prices for today and tomorrow from Nord Pool, Octopus Energy, Energi Data Service, ENTSO-e, Amber and similar integrations: the price now, min and max, a vertical "Now" line, and soft colours for cheap, normal and expensive hours. 15, 30 and 60 minute slots, negative prices and the HA time zone. Without tomorrow's prices it shows only today. Choose the entity or hide the chart in Settings → Energy sensors. No ApexCharts needed.
- PL: **Instrukcja instalacji: Marketplace (dawniej HACS).** Od Home Assistant 2026.11 HACS jest wbudowany jako Marketplace (Ustawienia → Marketplace → Zainstaluj). README PL i EN opisują teraz oba sposoby: Marketplace w nowym HA i HACS w starszym. Dodana uwaga, że po aktualizacji HA Aura zainstalowana przez HACS przechodzi do Marketplace sama. Sama karta się nie zmienia.
- EN: **Install guide: Marketplace (formerly HACS).** Since Home Assistant 2026.11, HACS is built in as Marketplace (Settings → Marketplace → Install). The English and Polish READMEs now cover both: Marketplace on new HA and HACS on older HA. A note says that Aura installed with HACS moves to Marketplace by itself after the HA update. The card itself does not change.
- PL: Dziękuję wszystkim za sugestie i zgłoszenia!
- EN: Thank you all for your suggestions and reports!

## 0.18.7

- PL: **Svenska i Italiano.** Pełne tłumaczenia na szwedzki i włoski, przysłane przez społeczność jako pull requesty. Wybór w Ustawieniach → Język, a przy szwedzkim albo włoskim profilu HA karta przełącza się sama. Dziękuję @yeager (szwedzki) i @szagari (włoski)!
- EN: **Svenska and Italiano.** Full Swedish and Italian translations from the community, sent as pull requests. Choose them in Settings → Language; with a Swedish or Italian HA profile the card switches by itself. Thanks to @yeager (Swedish) and @szagari (Italian)!

## 0.18.6

- PL: **Français i Čeština.** Pełne tłumaczenia na francuski (format kanadyjski fr-CA) i czeski, przysłane przez społeczność. Wybór w Ustawieniach → Język, a przy francuskim albo czeskim profilu HA karta przełącza się sama. Dziękuję @DomoSolutionsip (francuski) i @Petekox (czeski)!
- EN: **Français and Čeština.** Full French (Canadian format, fr-CA) and Czech translations from the community. Choose them in Settings → Language; with a French or Czech HA profile the card switches by itself. Thanks to @DomoSolutionsip (French) and @Petekox (Czech)!

## 0.18.5

- PL: **Koszty energii: zerowanie naliczania.** Ustawienia → Koszty energii → „Zeruj naliczanie” (stuknij dwa razy, żeby potwierdzić). Koszt dnia i miesiąca liczy się od tej chwili, a karta kosztów pokazuje „Liczone od: …”. Ceny, czujniki i historia HA zostają bez zmian. „Przywróć pełne okresy” wraca do liczenia od początku dnia i miesiąca.
- PL: **Sieć – moc** przyjmuje teraz do 10 czujników (wcześniej 4, bez technicznego powodu). Każdy można dodać i usunąć osobno.
- PL: **Pobór domu:** każde stuknięcie w czujnik od razu go dodaje albo usuwa i zapisuje. Można dodać wiele czujników (do 10) bez usuwania poprzednich, a zamknięcie okna niczego nie gubi. Grupa i jej składowe nadal nie są liczone dwa razy.
- EN: **Energy costs: reset.** Settings → Energy costs → "Reset counting" (tap twice to confirm). Today's and this month's cost count from that moment, and the cost card shows "Counted from: …". Prices, sensors and HA history stay unchanged. "Restore full periods" goes back to counting from the start of the day and month.
- EN: **Grid power** now takes up to 10 sensors (before 4, with no technical reason). Each one can be added and removed on its own.
- EN: **Home use:** each tap on a sensor adds or removes it and saves at once. You can add many sensors (up to 10) without removing the earlier ones, and closing the window loses nothing. A group and its parts are still not counted twice.

## 0.18.4

- PL: **Energia: Dom i Sieć w „Przepływie energii”.** Kafelek Dom bierze teraz te same czujniki co „Pobór domu” w Ustawieniach (jeden albo suma kilku, bez liczenia grupy dwa razy), a bez nich czujnik „Mocy teraz” z konfiguracji. Wcześniej mógł pokazywać 0 W, gdy „Moc teraz” miała prawidłowy odczyt. Suma gniazdek nie jest już traktowana jako pobór z sieci: bez czujnika sieci kafelek Sieć pokazuje „—”, a nie fikcyjne 0 W. Prawdziwy odczyt 0 W zostaje. Przy falowniku (PV albo magazyn) sieć jest wyliczana jak wcześniej.
- EN: **Energy: Home and Grid in "Energy flow".** The Home tile now uses the same sensors as "Home use" in Settings (one, or the sum of several without counting a group twice), and without them the "Power now" sensor from the configuration. Before, it could show 0 W while "Power now" had a correct reading. A sum of smart plugs is no longer treated as power from the grid: with no grid sensor the Grid tile shows "—", not a made-up 0 W. A real 0 W reading stays. With an inverter (solar or battery), grid power is worked out as before.

## 0.18.3

- PL: **Temperatura domu.** Ustawienia → Temperatura domu: termostat (jak dotąd), jedno pomieszczenie, średnia wszystkich albo średnia wybranych pomieszczeń. W ostatnim trybie zaznaczasz pomieszczenia na liście, np. bez balkonu i piwnicy. Pominięte pomieszczenie nadal widać w Pokojach i Klimacie. Bez YAML, zapis na koncie HA.
- PL: **Kafelek Klimat bez termostatu** pokazuje teraz temperaturę pomieszczeń i ich liczbę zamiast kreski i „Brak termostatu”. Wybrane pomieszczenie pokazuje swoją nazwę. W trybie średniej nie ma przycisków −/+. Kafelek, pigułka na Domu i nagłówek Klimatu liczą to samo. Niedostępne i błędne odczyty są pomijane, działa °C i °F. Z termostatem wszystko działa jak wcześniej.
- PL: **Nederlands.** Pełne tłumaczenie na holenderski, z holenderskim formatem dat i liczb. Wybór w Ustawieniach → Język, a przy profilu HA po holendersku (nl, nl-BE) karta przełącza się sama.
- EN: **House temperature.** Settings → House temperature: thermostat (as before), one room, the average of all rooms, or the average of selected rooms. In the last mode you tick rooms in a list, for example without the balcony and the cellar. A room left out of the average still shows in Rooms and Climate. No YAML, saved to your HA account.
- EN: **Climate tile without a thermostat** now shows the room temperature and the number of rooms instead of a dash and "No thermostat". A single chosen room shows its name. In average mode there are no −/+ buttons. The tile, the pill on Home and the Climate header use the same numbers. Unavailable and invalid readings are skipped, and °C and °F both work. With a thermostat, everything works as before.
- EN: **Nederlands.** A full Dutch translation with Dutch dates and numbers. Choose it in Settings → Language; with a Dutch HA profile (nl, nl-BE) the card switches by itself.
- PL: **Poprawka:** przycisk „Edytuj” przy poborze domu w Ustawieniach i komunikat ładowania Kalendarza nie są już po polsku w innych językach. Nowy test pilnuje, żeby każdy tekst miał tłumaczenie.
- EN: **Fix:** the "Edit" button for home use in Settings and the Calendar loading message no longer show in Polish in other languages. A new test makes sure every text has a translation.

## 0.18.2

- PL: Energia wykrywa spójny zestaw czujników mocy i naładowania falownika bez konfiguracji panelu Energia w HA, m.in. Deye przez Solarman. Zachowuje ręczne przypisania i odwracanie kierunku.
- EN: Energy detects a coherent set of inverter power and battery level sensors without a configured HA Energy dashboard, including Deye via Solarman. Manual sensor assignments and direction overrides still take precedence.
- PL: **Pobór domu** może mieć kilka czujników mocy naraz: zaznaczasz je w jednym oknie i nie trzeba usuwać poprzednich. Grupa i jej składowe nie są liczone dwa razy.
- PL: **Ceny prądu w PLN** wyświetlają się jako PLN/kWh albo gr/kWh (wybór w Ustawieniach), a nie w pensach.
- PL: **Koszty energii** są prostsze: statystyki poboru, zużycia domu i narastającego kosztu Aura wykrywa sama, gdy panel Energia HA ich nie ma. Wybierasz je przyciskami, bez wpisywania identyfikatorów. Waluta domyślnie z HA.
- PL: **Klimat:** klimatyzator spoza list pokoi (np. Rotenso), widoczny na Domu, jest też w zakładce Klimat.
- PL: **Pogoda:** prognoza godzinowa i dzienna (np. OpenWeatherMap) ponawia się, gdy HA nie odpowie, a przy braku prognozy jest jasny komunikat zamiast stałego „Czekam…”.
- PL: **Ogrzewanie:** przyciski trybu ma każdy termostat, także główny, a tryby spoza listy (np. `eco_boost`) mają czytelną nazwę.
- PL: **Ukrywanie:** w Ustawieniach → Pokoje i piętra ukryjesz pokój albo całe piętro i pojedyncze żarówki należące do grupy świateł (grupa zostaje). Odtwarzacze ukryjesz jak dotąd w Multimediach („Schowaj w Aura domu”).
- PL: **Aktualizacja zachowuje ustawienia:** wszystko, co ustawiasz w Aurze (Ustawienia, konto HA, ten ekran) i YAML pulpitu, zostaje. Aktualizacja nadpisuje tylko plik `aura-domu.js`, więc ręczne zmiany w nim giną.
- EN: **Home use** can have several power sensors at once: tick them in one window, with no need to remove the previous ones. A group and its parts are not counted twice.
- EN: **Electricity prices in PLN** show as PLN/kWh or gr/kWh (choose in Settings), not in pence.
- EN: **Energy costs** are simpler: Aura finds the grid import, home use and running cost statistics by itself when the HA Energy dashboard has none. You pick them with buttons, with no IDs to type. The currency comes from HA by default.
- EN: **Climate:** an air conditioner that is not in any room list (for example Rotenso) and already shows on Home now also shows in the Climate tab.
- EN: **Weather:** the hourly and daily forecast (for example OpenWeatherMap) retries when HA does not answer, and shows a clear message instead of an endless "Waiting…" when there is no forecast.
- EN: **Heating:** every thermostat has mode buttons, including the main one, and modes outside the usual list (for example `eco_boost`) get a readable name.
- EN: **Hiding:** in Settings → Rooms and floors you can hide a room, a whole floor, and single bulbs that belong to a light group (the group stays). Hide media players as before in Media ("Hide in Aura domu").
- EN: **Updates keep your settings:** everything you set in Aura (Settings, HA account, this screen) and your dashboard YAML stays. An update only replaces the `aura-domu.js` file, so manual edits to that file are lost.

## 0.18.1 — pełna aktualizacja / full update

### Najważniejsze zmiany od 0.17.10 (PL)

- **Koszty energii.** Opcjonalna sekcja pokazuje zużycie domu, dzisiejszy i miesięczny koszt poboru z sieci, średnią dzienną oraz dostępne koszty urządzeń osobno. Skorzystaj ze statystyk HA Energy lub ustaw stałą cenę bez YAML. Szacunki są oznaczone. Bieżąca stawka dynamiczna nie służy do wyceny historii.

- **Wygląd i pokoje.** Piktogramy Pokoi v2 i rysunki na Domu. Większe ilustracje zakładek z danymi na żywo. Wybierz duży, mały lub ukryty nagłówek osobno dla każdej obsługiwanej zakładki.
- **Multimedia.** Nowa zakładka grupuje odtwarzacze w pokojach, wykrywa ich rodzaj i pozwala przypiąć do trzech odtwarzaczy na Domu. Dostępne polecenia zależą od encji w Home Assistant.
- **Energia.** Przepływy sieci, fotowoltaiki i magazynu, stan naładowania, energia dzisiaj i EV. Ustawienia pozwalają przypisać czujniki mocy i odwrócić kierunek. Stawki zachowują jednostki, a brytyjskie progi dotyczą tylko GBP/GBp na kWh.
- **Ochrona.** Interaktywny rysunek pokazuje okna, wejścia, kamery i domowników. Nieznane i niedostępne odczyty są oznaczane. Brak odczytu nie potwierdza zamknięcia okien ani zaryglowania wejść.
- **Dom i ustawienia.** Kafelek Klimat otwiera zakładkę również bez głównego termostatu. Zachowano dostępne wcześniej Kosze na Domu, ustawienia Kalendarza, pełne powitanie i indywidualne nazwy encji. Przełącznik można przypisać do oświetlenia z poziomu ustawień urządzeń.
- **Języki.** Polski, angielski, niemiecki i rumuński. Uzupełniono teksty nowych ilustracji i komunikaty Ochrony.

### Highlights since 0.17.10 (EN)

- **Energy costs.** An optional section shows home consumption, today's and month-to-date grid costs, a daily average and available device costs separately. Use HA Energy statistics or enter a fixed rate without YAML. Estimates are labelled. Current dynamic prices are not applied to past usage.

- **Dashboard and rooms.** New room pictograms and Home artwork. Illustrated, live tab headers can be set to large, small or hidden on supported tabs.
- **Media.** A dedicated room-grouped tab detects player types, supports manual categories and lets you pin up to three players to Home. Available controls follow each Home Assistant entity.
- **Energy.** Grid, solar and battery flows, state of charge, today's energy and EV data. Pick power sensors or invert their direction in Settings. Tariffs retain their units and UK thresholds apply only to GBP or GBp per kWh.
- **Security.** An interactive house illustration shows windows, entrances, cameras and residents. Unknown and unavailable readings are flagged. Missing readings cannot confirm closed windows or locked entrances.
- **Home and settings.** The Climate card opens without a main thermostat. Bins on Home, Calendar preferences, full greeting names and individual entity names are retained. Switches can be assigned as lights in device settings.
- **Languages.** Polish, English, German and Romanian, including the new illustration and Security messages.

### Szczegóły techniczne i wcześniejsze zmiany włączone do wydania


- Dom zachowuje opcjonalne Kosze i ustawienia z 0.17.10. Kafelek Klimat otwiera zakładkę także bez termostatu. Energia zachowuje jednostkę taryfy, a progi cenowe dotyczą tylko GBP i pensów.
- Home retains the existing optional Bins card and existing settings from 0.17.10. The Climate card opens without a thermostat. Energy retains the tariff unit and applies price thresholds only to GBP and pence.

- Powitanie na Domu wyświetla pełną nazwę z konta HA albo pełną nazwę ustawioną w konfiguracji karty.

**Kosze na Domu**
- W **Ustawienia → Karty na Domu** włącz kafelek Kosze i ustaw jego pozycję w sekcji „Teraz”. Pokazuje najbliższy odbiór z istniejącego harmonogramu i otwiera zakładkę Kosze.

**Bins on Home (EN)**
- Go to **Settings → Home screen cards** to enable and reorder the Bins card in Now. It shows the next collection from your existing schedule and opens the Bins tab.

**Kalendarz**
- Przełącznik **Ustawienia → Kalendarz → Ukryj szczegóły wydarzeń** zostawia nazwę, datę i godziny wydarzenia. Wybór jest zapamiętywany w przeglądarce. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Ustawienia**
- Nowy układ karty „Ten ekran”, skróty do sekcji i stała ikona Ustawień obok przełącznika motywu. Istniejące preferencje są zachowane.

**Poprawki: rozpoznawanie urządzeń**
- **Samochody** (Tesla, BMW, Volvo, Kia, Skoda i inne) są rozpoznawane po lokalizacji, liczniku przebiegu i integracji. Ich okna, klapki, zamki, klimatyzacja i czujniki nie trafiają już do pokoi, rolet, ochrony ani temperatury domu. Tesla Powerwall i inne urządzenia producentów aut, które nie są autem, zostają.
- **Rolety a bramy:** zakładka Rolety i przyciski „Otwórz / Zamknij wszystkie” obejmują tylko osłony (roleta, zasłona, żaluzja, okiennica). Brama bez typu urządzenia rozpoznana po nazwie trafia do „Zamki i bramy” z podwójnym stuknięciem. Markizy i okna dachowe zostają w pokoju, ale bez „otwórz wszystkie”. Cover bez typu, nazwy i pozycji nie jest już traktowany jak roleta.
- Cover bez typu urządzenia i bez rozpoznanej nazwy (także nazwy i modelu urządzenia, np. IKEA FYRTUR) nie jest już zgadywany jako roleta, bo brama też bywa sterowana pozycją. Zostaje w pokoju jako „inne” i jest na liście „Do sprawdzenia”. Kafelek covera, lista i polecenia używają tego samego rodzaju urządzenia: brama rozpoznana po nazwie także na kafelku w pokoju otwiera się dopiero po drugim stuknięciu. W trybie Dostosuj karta nie wysyła żadnych poleceń, także przy stuknięciu w trakcie animacji wejścia. Zakładka Rolety i „Otwórz / Zamknij wszystkie” obejmują tylko rolety, także przy własnych `rooms`: markizy, okna dachowe i bramy (także rozpoznane po nazwie) nigdy. Nieznany cover z własnej listy `rooms` zostaje, ale „wszystkie” wymaga wtedy drugiego stuknięcia i podaje jego nazwę. `type: shade` przy pozycji rozstrzyga.
- Własna lista `rooms` działa jak dotąd. Nowa opcja `type` przy coverze (`shade`, `awning`, `window`, `gate`, `door`, `damper`, `other`) pozwala poprawić rozpoznanie.
- **Temperatura pokoju:** karta wybiera czujnik z rankingu, a nie pierwszy z alfabetu:
  - wygrywa czujnik pokojowy mierzący też wilgotność, potem mały czujnik;
  - elektronika (NAS, router, UPS, amplituner, TV, ładowarka, drukarka) i integracje systemowe odpadają;
  - słowa w **nazwie pokoju** („Ground floor…”, „Cinema”) nie wykluczają już czujników;
  - chwilowo niedostępny czujnik pokazuje „—”, zamiast przełączać pokój na inny, a czujnik, który zaczyna pokazywać wartość spoza pokoju (np. 70 °C), od razu ustępuje zapasowemu;
  - brak wartości temperatury (`null`, pusty tekst) to „—”, a nie 0 °C;
  - wilgotność pochodzi z tego samego urządzenia co temperatura.
  - czujniki odkurzaczy, kosiarek, multimediów i ładowarek aut (np. temperatury uchwytu i płytki Tesla Wall Connector) nigdy nie są temperaturą pokoju; model urządzenia (np. „Hue outdoor motion sensor” w garażu) nie wyklucza czujnika.
- **Mapa odkurzacza nie jest kamerą:** Dreame / Mova / Roborock (`camera.…_map`) nie trafiają już do kamer pokoju ani do Ochrony.
- **Kafelek „Klimat” na ekranie Dom** pokazuje `climate_entity`, a bez niego źródło ogrzewania albo pierwszy termostat grzewczy. Nie bierze już pierwszego alfabetycznie klimatyzatora ani klimatyzacji auta.
- **Kamery:** kilka strumieni tej samej kamery to jeden kafelek z najlepszym strumieniem i czytelną nazwą:
  - UniFi Protect „High / Medium / Low resolution channel” i wersja „(insecure)”;
  - Reolink „Clear / Fluent / Snapshots”;
  - „main / sub”.

  Inne kamery tego samego urządzenia, np. kamera paczkowa dzwonka, zostają osobno. `camera_streams: all` przywraca wszystkie strumienie, a kamery wpisane ręcznie w `rooms` się nie zmieniają.

**Ustawienia na wszystkich urządzeniach**
- Nowy kafelek **Ustawienia → Ustawienia Aura domu**. Ustawienia karty (od kolejnego kroku: ukryte, przemianowane i ręcznie wybrane urządzenia) zapisują się na **koncie użytkownika Home Assistanta**. Działają na telefonie, tablecie i komputerze i zmieniają się na żywo na wszystkich ekranach naraz.
- Każdy pulpit ma osobny zapis. Bez połączenia z HA ustawienia zostają w przeglądarce i trafiają do HA przy następnym połączeniu.
- **Kopia ustawień / Wczytaj kopię** przenosi ustawienia na inne konto, np. tabletu na ścianie.
- Karta nadal niczego nie zmienia w konfiguracji pulpitu ani w Home Assistant. Motyw, język, menu i animacje zostają osobne dla każdego urządzenia.
- Zapis nakłada tylko zmienione pozycje na najnowszą wersję z HA, więc zmiana zrobiona w tym czasie na innym urządzeniu nie ginie. Wiadomość z HA, która przyjdzie w trakcie zapisu, nie cofa nowych ustawień. Po błędzie zapis wraca przy następnej zmianie albo po ponownym połączeniu. Zmiany są zapisywane pole po polu, więc nazwa zmieniona na telefonie i ukrycie tego samego urządzenia na tablecie nie kolidują ze sobą. Każdy zapis ma identyfikator, a ustawienia w HA niosą historię ostatnich 20 zapisów. Urządzenie wie więc, czy drugie urządzenie widziało jego zmianę, nawet gdy potwierdzenie z HA przyszło z opóźnieniem. Zmiana nadpisana przez równoczesny zapis jest nakładana ponownie, a późniejsza świadoma zmiana drugiego urządzenia jest przyjmowana. Liczba ponowień jest ograniczona, więc zapisy zawsze się kończą. Gdy dwa urządzenia zapiszą naraz (HA nie ma zapisu warunkowego), karta wykrywa nadpisanie po numerze wersji i zapisuje swoje zmiany jeszcze raz, więc obie zostają. Błąd odczytu z HA przerywa zapis. Kopia w przeglądarce jest osobna dla każdego konta HA, a niezapisane zmiany przeżywają przeładowanie strony. Import i dane z HA są sprawdzane: złe pola i identyfikatory odrzucane, limit 512 KB. Wczytanie kopii najpierw sprawdza jej strukturę (zła kopia niczego nie zmienia), pusta kopia wymaga drugiego stuknięcia, a „Cofnij wczytanie” przywraca poprzedni stan. Zmiany w trakcie zapisu zostają oznaczone jako oczekujące, także gdy strona zamknie się w połowie zapisu.

**Urządzenia w Aura (Entity Manager)**
- W widoku pokoju jest nowy przycisk **Dostosuj**. W tym trybie stuknięcie w urządzenie nie przełącza go, tylko otwiera okno z ustawieniami w Aura:
  - własna nazwa;
  - kategoria: roleta, markiza, okno, brama, drzwi, przepustnica, inne; dla przełączników: światło, wentylator, inne;
  - przeniesienie do innego pokoju;
  - „to nie jest samochód”;
  - strumień kamery;
  - ukryj albo pokaż;
  - przywróć automat;
  - szczegóły w HA.
- W trybie Dostosuj można też wybrać **czujnik temperatury i wilgotności pokoju** z listy kandydatów z bieżącymi odczytami. Pokój pokazuje ukryte urządzenia, żeby dało się je przywrócić.
- **Ustawienia → Urządzenia w Aura:** wyszukiwarka i filtry *Zmienione*, *Ukryte*, *Do sprawdzenia* (covery bez rozpoznanego typu, urządzenia uznane za samochód).
- Ustawienia użytkownika mają pierwszeństwo przed automatem i przed konfiguracją YAML, ale niczego w niej nie zmieniają. Działają też w Ochronie. Ukrycie nie wyłącza ani nie zmienia urządzenia w Home Assistant.

**Energia: fotowoltaika i magazyny**
- Zakładka Energia sama czyta **ustawienia panelu Energia w Home Assistant**, niezależnie od falownika i integracji (Enphase, SolarEdge, Huawei, Tesla Powerwall…). Nowe kafle **Przepływ energii**:
  - **Dom**: zużycie teraz i dziś;
  - **Sieć**: pobór albo oddawanie teraz, pobrano i oddano dziś;
  - **Fotowoltaika**: moc i produkcja dziś, kilka instalacji razem;
  - **Magazyn energii**: poziom naładowania (kilka magazynów ważonych pojemnością), moc z kierunkiem ładowanie / rozładowanie, energia dziś.
- Kafle pojawiają się tylko dla źródeł, które dom ma. Brak odczytu to „—”, nigdy fałszywe 0. Gdy jedno z kilku źródeł danego rodzaju nie ma czujnika mocy albo statystyki dziennej, suma to „—”, a nie niepełna liczba. Zużycie domu dziś jest liczone tylko wtedy, gdy każde istniejące źródło (także ręczna fotowoltaika) ma dzienną statystykę. Ręczny czujnik zastępuje tylko źródło o tym samym numerze. Zużycie domu jest liczone tylko wtedy, gdy znane są wszystkie składniki. Kierunek przepływu wynika z konwencji HA (także odwrócony znak i para czujników od / do). W, kW i MW są przeliczane.
- „Dziś” pochodzi ze statystyk HA od północy, a nie z odejmowania stanów licznika.
- Ręczne przypisania w `energy_page`: `grid_power`, `solar_power`, `battery_power`, `battery_soc`, `home_power` (także listy).
- Zakładka Energia pojawia się sama, gdy panel Energia w HA jest skonfigurowany. Ekran Dom pokazuje moc domu z panelu Energia, gdy brak `power_entity`, i dopisek „PV 2,4 kW · magazyn 72%”.
- Własna `energy_page` (liczniki, koszty, gaz, woda) działa jak dotąd. Demo ma przykładową fotowoltaikę i magazyn.
- **Animowany diagram przepływu** (gdy dom ma fotowoltaikę albo magazyn):
  - sieć, fotowoltaika, magazyn i dom połączone liniami;
  - kropki płyną w prawdziwym kierunku energii, tym szybciej, im większa moc;
  - brak odczytu to linia przerywana bez ruchu.

  Liczby odświeżają się bez restartu animacji. Animacja zatrzymuje się razem z resztą karty po bezczynności. Wyłączenie: `energy_flow: false`.
- **Samochód elektryczny** (gdy jest w HA):
  - kafel z poziomem baterii, zasięgiem i stanem („ładuje · 7,2 kW”, „podłączony, nie ładuje”);
  - gałąź dom → auto na diagramie;
  - na ekranie Dom dopisek „auto 64% · ładuje”.

  Auto rozpoznawane jest samo (bateria trakcyjna, nie 12 V; moc ładowania; zasięg; stan ładowania). Ładowarki: Easee, Wallbox, myenergi zappi, Ohme, go-e, Tesla Wall Connector, OpenEVSE, OCPP, Zaptec i inne. Auto i ładowarka mają osobne kafle. Karta nie zgaduje, które auto ładuje dana ładowarka: gdy w domu są naraz auta i ładowarki z czujnikami mocy, suma na diagramie to „—”. Dokładną sumę daje ręczna lista `energy_page.ev`, w której każda pozycja to jedno źródło (np. moc z ładowarki). Ta lista w konfiguracji pulpitu ma pierwszeństwo przed ustawieniami konta. Ręcznie: `energy_page.ev: [{name, soc, power, range, charging}]`, wyłączenie: `ev: false`.

**Inne poprawki**
- **Multimedia (0.18.1):** nowa zakładka ze wszystkimi odtwarzaczami według pokoi. Aura sama rozpoznaje telewizor, soundbar, głośnik, radio i amplituner po modelu i nazwie, bo typ z Home Assistant bywa błędny. Rodzaj można zmienić stuknięciem w „Wykryto”. Odtwarzacze, które nie są urządzeniami w domu (aplikacja w telefonie, czujnik integracji, długo niedostępne), są schowane, ale można je pokazać. Głośnik kamery nie trafia do Multimediów. Do 3 odtwarzaczy można przypiąć do Domu: przycisk obok stanu domu włącza lub wstrzymuje odtwarzanie, a przytrzymany otwiera okrągłe menu z przyciskami, które dane urządzenie obsługuje.
- **Ochrona: rysunek domu (0.18.1).** Na górze zakładki, jak w Pogodzie, jest dom w stylu linii, który pokazuje stan na żywo: tarczę alarmu (zielona, złota, czerwona z pulsowaniem), otwarte okna na złoto, drzwi zaryglowane lub otwarte, bramę garażu, domowników przy wejściu i kamery (czerwona kropka przy wykryciu). Stuknięcie w okno, drzwi, domowników albo kamerę przewija do tej sekcji. Wielkość: **Duży / Mały / Ukryty** w „Dostosuj”, osobno na każdym urządzeniu.
- **Ogrzewanie: otwarcie zaworu.** Linia po lewej stronie kafelka pokoju wypełnia się według otwarcia zaworu (złoto, gdy zawór czeka na kocioł, terakota, gdy grzeje), a tekst pokazuje procent. Aura bierze go z termostatu, z encji zaworu tej samej głowicy (np. Shelly BLU TRV) albo, dla grupy termostatów, z najbardziej otwartego zaworu. Można też wskazać encję w `heating_page.rooms[].valve`.
- **Kocioł z czujnikiem mocy** (np. Shelly 1PM jako `boiler:`): kocioł liczy się jako grzejący dopiero od 30 W, bo w spoczynku pobiera kilka watów. Próg zmienisz opcją `boiler_on_power`. Nowa opcja `pump_name` nadaje własną nazwę pompie (np. cyrkulacji ciepłej wody).
- **Energia: kierunek magazynu i sieci.** Nowy kafelek **Ustawienia → Czujniki energii**: wybierasz tam czujniki mocy sieci, paneli, magazynów i domu (kilka instalacji PV i magazynów, zapis na koncie HA), bez YAML. Przycisk ⇅ odwraca kierunek czujnika, który liczy odwrotnie (np. Huawei EMMA pokazywała „ładowanie” przy rozładowaniu). W YAML: `energy_page.invert`.
- **Dom: Ochrona** pokazuje „Zaryglowane”, gdy alarm jest rozbrojony, a zamki i bramy są zamknięte. **Stan domu** (kula) wymienia słabe baterie czujników i czujniki bez odczytu, a pod powitaniem pojawia się o nich krótka informacja. Obrazek stanu domu to teraz domek.
- **Zakładka Ochrona:** kamery są wyżej, a przycisk „Dostosuj” pozwala ustawić kolejność sekcji i ukryć niepotrzebne (np. Domownicy) na tym urządzeniu. Tam też włączysz **kamery na żywo** (strumień z HA, tylko na otwartej zakładce). Baterie czujników: domyślnie tylko słabe, „Pokaż wszystkie” rozwija listę.
- **Kolejność pokoi:** nowy kafelek w Ustawieniach, zapis na koncie HA.
- **Zamki:** zamek, który umie otworzyć drzwi (np. Aqara, Nuki), ma trzeci przycisk **„Otwórz drzwi”**. Jak odblokowanie działa dopiero po drugim stuknięciu.
- **Termostaty:** głowice, podłogówka i inne termostaty (nie klimatyzacja) mają przyciski trybu, np. **Grzanie / Wył. / Auto**, w pokoju i na zakładce Ogrzewanie. Wyłączony termostat można więc włączyć z Aury. Kolory tarczy temperatury: niebieski przy minusie, pomarańczowy przy plusie (wcześniej były odwrócone).
- **Rolety:** jedna równa siatka na piętro, a nazwa pokoju jest na kafelku. Na telefonie mieszczą się dwie mniejsze rolety obok siebie, więc mniej przewijania. Na tablecie nie ma już pustych miejsc przy pokoju z jedną roletą.
- **Szybkie menu pokoju:** światła mają jeden przycisk. Żarówka w rogu zapala i gasi, a przytrzymana otwiera menu świateł, więc pasek na dole nie powtarza już przycisku świateł.
- **Temperatura pokoju i zadana:** czujniki temperatury zadanej, korekty i kalibracji termostatu (np. Tado, Netatmo, Z-Wave) nie są już brane za temperaturę pokoju. Kafelki pokoi na Domu, w Pokojach i w Klimacie pokazują rzeczywistą temperaturę dużymi cyframi, a temperaturę zadaną włączonego termostatu mniejszymi, np. „19,4 °C · cel 21°”.
- **Uwagi testerów:**
  - kamery z głośnikiem (np. UniFi Protect) są widoczne w pokoju i w Ochronie, a ich głośnik nie trafia do Multimediów;
  - gdy czujniki pokoju chwilowo nie odpowiadają, kafelek pokazuje „Brak odczytu” zamiast „Brak urządzeń”, a pokój zostaje w Klimacie z „—”;
  - niedostępne urządzenia są szare, a nie czerwone jak alarm;
  - zamek ma zawsze przyciski „Odblokuj” i „Zablokuj”; odblokowanie nadal wymaga drugiego stuknięcia;
  - przycisk „Dostosuj” jest w prawym górnym rogu nagłówka pokoju;
  - suwak jasności nie wychodzi poza kafelek;
  - w **Ustawienia → Zakładki w menu** można zmienić kolejność zakładek (zapamiętuje ją ten ekran; domyślna z `tab_order`);
  - szybkie menu świateł ma na pasku własną ikonę, inną niż żarówka w rogu;
  - Energia: sieć ma ikonę słupa; gdy znane jest zużycie domu (np. `home_power`), karta liczy moc sieci; stan naładowania magazynów jest liczony jak w panelu Energia HA; bez czujnika mocy sieci pojawia się podpowiedź.
- **Dzwonek (też w 0.17.5):** Wykrycia kamery z dzwonkiem, takie jak pojazd, osoba, ruch, zwierzę, paczka czy dźwięk, nie pokazują już komunikatu „Naciśnięto dzwonek” (#4). Dzwonek jest rozpoznawany po typie `doorbell` albo zdarzeniu `ring` z Home Assistant, np. w UniFi Protect, Ring, Nest, DoorBird i HomeKit. Nazwa z „doorbell”, „dzwonek” lub „visitor” wystarcza tylko wtedy, gdy w HA nie ma żadnej encji z typem `doorbell`. Dzięki temu w UniFi Protect jedno naciśnięcie nie pokazuje się już dwa razy.
- **Temperatura pokoju:** karta najpierw używa czujników temperatury i wilgotności ustawionych dla obszaru w Home Assistant, więc po aktualizacji pokój może pokazać inny czujnik. Bez nich temperatura z czujnika drzwi lub okna jest używana dopiero po zwykłych czujnikach. Wybór w „Dostosuj” i `rooms` w YAML nadal mają pierwszeństwo. W „Dostosuj” widać `entity_id` czujników.
- **Drzwi AGD:** rozpoznane drzwi pralki, suszarki, ekspresu i podobnych urządzeń nie są dodawane automatycznie do Ochrony ani nie liczą się jako otwarte okno. Zostają w pokoju. Niepewne czujniki pozostają w Ochronie. Możesz też dodać wybrane drzwi w `security_page`.
- **Energia:** gaz i urządzenia z panelu Energia w Home Assistant pojawiają się automatycznie z dzisiejszym zużyciem, a urządzenia także z mocą, jeśli jest ustawiona w panelu. Własny gaz i lista `devices` w `energy_page` mają pierwszeństwo. `devices: []` wyłącza listę urządzeń.
- **Szybkie menu w pokojach (do włączenia):** okrągłe menu świateł, temperatury i rolet na kafelkach pokoi. Otwiera je mała ikona albo przytrzymanie żarówki. Włączysz je w **Ustawienia → Ten ekran** albo przez `room_menu: true`. Bram, drzwi, zamków i nierozpoznanych napędów nie ma w tym menu.
- **Przywracanie ustawień tego ekranu:** w Ustawieniach → Ten ekran jest przycisk **„Przywróć domyślne”** (motyw, język, menu, animacje, zakładki; po drugim stuknięciu; ustawienia konta HA bez zmian). Awaryjnie, gdy Ustawień nie widać, wystarczy dopisać `#reset` na końcu adresu pulpitu. Nieprawidłowa zapisana wartość motywu daje motyw automatyczny. (Sugestia z #2)
- **Przełącznik jako światło bez YAML:** w „Dostosuj” albo w Ustawieniach → Urządzenia w Aura wybierz kategorię „Światło”. Gdy karta nie wie, gdzie pokazać urządzenie (własna lista `rooms` albo brak obszaru), prosi o wybór pokoju. Niedokończone ustawienia są na liście „Do sprawdzenia”. Sam wybór pokoju nie robi już światła ze zwykłego przełącznika (np. czajnika), kategoria „Inne” zawsze wyklucza ze świateł, a przeniesione urządzenia zachowują rodzaj z konfiguracji (wentylator, brama).
- **Okienko wyboru w stylu Aury:** język i pokój urządzenia wybiera się w okienku dopasowanym do jasnego i ciemnego motywu, a nie z listy przeglądarki. Można je zamknąć przyciskiem, klawiszem Esc albo stuknięciem obok, a po opcjach poruszać się strzałkami. Długie listy przewijają się w okienku.
- **Niemiecki i pełny rumuński:** karta ma kompletny język niemiecki, a rumuński nie ma już brakujących tekstów. Jeśli profil HA jest po niemiecku i nie ustawiono innego języka karty, przełączy się ona automatycznie. Tryb klimatyzacji „Nawiew” i „Siła nawiewu” mają osobne nazwy. Wcześniej po angielsku oba wyświetlały się jako „Fan speed”.
- **Bramy w Ustawieniach:** klasa bramy, garażu lub drzwi z Home Assistanta ma pierwszeństwo także przed kategorią wybraną w Aurze. Okno urządzenia wyjaśnia wtedy, dlaczego nadal jest chronione. Nierozpoznane urządzenia z własnej listy `rooms` nie są już w poleceniach dla wszystkich rolet, a otwarcie ich lub części samochodu wymaga dwóch stuknięć. Model sterownika, np. „Roller Shutter”, nie wystarcza już do rozpoznania rolety.
- **Przenoszenie urządzeń z `devices`:** karta urządzenia (np. oczyszczacz) przechodzi w całości do nowego pokoju, bez duplikatu. Encja ustawiona jako światło lub wentylator znika z `devices`. Przycisk świateł w pokoju steruje tylko światłami z tego pokoju.
- **Górne menu zostaje widoczne przy przewijaniu:** przykleja się pod nagłówkiem HA i robi się niższe, z przezroczystym tłem. Na telefonie zostają wtedy same zakładki. Menu boczne i dolne bez zmian.
- Obrazki kamer i zdjęcia osób są pokazywane tylko z adresów HA albo http(s). Inne adresy (np. `javascript:`, `data:`) dają „Brak podglądu”.
- Pogoda na telefonie (do 480 px): wiersze prognozy na kolejne dni mieszczą się w ekranie.
- Prognoza pogody wraca po ponownym połączeniu z Home Assistant, a nieudana subskrypcja jest ponawiana.
- Usunięta karta nie zostawia nasłuchów na oknie przeglądarki ani nasłuchu zmiany motywu systemu.
- Pogoda: długie wartości w kafelkach (np. kierunek wiatru) zawijają się zamiast ucinać.
- Błędnie zakodowany adres (np. `#%`) otwiera ekran Dom zamiast błędu.

**Wydajność**
- Zmiana stanu czujnika nie przelicza już od nowa całego domu. Karta podmienia tylko zmienioną wartość, a pokoje, rozpoznawanie urządzeń i automatyczną konfigurację liczy ponownie dopiero wtedy, gdy zmienią się urządzenia, obszary, nazwy albo dostępność encji.
- Poza ekranem Dom karta nie liczy kafelków Dom. Kosze i kalendarz nie przeszukują wszystkich encji przy każdym odświeżeniu.
- Pomiar w demo (komputer, 3000 encji, odświeżenie po jednej zmianie stanu): ekran Dom **16,2 → 3,6 ms**, inne zakładki ok. 2 ms. To ważne dla tabletów na ścianie i dużych instalacji.

**What's new (EN)**
- **Media (0.18.1):** a new tab with all your media players by room. Aura recognises TVs, soundbars, speakers, radios and receivers by model and name, because the Home Assistant device class is sometimes wrong. Tap "Detected" to change the type. Players that are not real devices (a phone app, an integration sensor, or a player unavailable for a long time) are hidden, but you can show them. Camera speakers are not listed. Pin up to 3 players to Home: the button next to the home status plays or pauses, and holding it opens a round menu with the controls that device supports.
- **Security: house picture (0.18.1).** Like the Weather tab, the top of the tab now shows a line drawing of a house with the live state: the alarm shield (green, gold, or red and pulsing), open windows in gold, the door locked or open, the garage gate, people at home by the door, and cameras (a red dot when something is detected). Tap a window, the door, the people or a camera to jump to that section. Size: **Large / Small / Hidden** in "Customise", set separately on each device.
- **Heating: valve opening.** The line on the left of each room tile now fills up to the valve opening (gold while the valve waits for the boiler, terracotta while it heats), and the text shows the percentage. Aura reads it from the thermostat, from the valve entity of the same TRV (for example Shelly BLU TRV), or for a thermostat group, from the most open valve. You can also set the entity in `heating_page.rooms[].valve`.
- **Boiler with a power sensor** (for example a Shelly 1PM as `boiler:`): the boiler counts as heating only above 30 W, because it uses a few watts when idle. Change the limit with `boiler_on_power`. The new `pump_name` option gives the pump your own name (for example hot water circulation).
- **Energy: battery and grid direction.** New tile **Settings → Energy sensors**: pick the power sensors for the grid, solar, batteries and home there (several solar systems and batteries, saved to your HA account), with no YAML. The ⇅ button flips a sensor that counts the other way (for example, Huawei EMMA showed "charging" while discharging). In YAML: `energy_page.invert`.
- **Home: Security** shows "Locked" when the alarm is disarmed and all locks and gates are closed. **Home status** (the orb) lists low sensor batteries and sensors with no reading, and a short note about them appears under the greeting. The Home status picture is now a house.
- **Security tab:** cameras are higher up, and a "Customise" button lets you order the sections and hide the ones you don't need (for example Household) on this device. You can also turn on **live cameras** there (stream from HA, only while the tab is open). Sensor batteries: only low ones by default, "Show all" opens the full list.
- **Room order:** a new tile in Settings, saved to your HA account.
- **Locks:** a lock that can open the door (for example Aqara or Nuki) has a third button, **"Open door"**. Like unlocking, it works only after a second tap.
- **Thermostats:** radiator valves, floor heating and other thermostats (not air conditioners) have mode buttons, for example **Heat / Off / Auto**, in the room and on the Heating tab. You can now turn on a thermostat that is off from Aura. Temperature dial colours: blue next to minus, orange next to plus (they were the wrong way round).
- **Blinds:** one even grid per floor, with the room name on each tile. On a phone, two smaller blinds fit side by side, so there is less scrolling. On a tablet, a room with one blind no longer leaves empty space.
- **Room quick menu:** lights have one button. The bulb in the corner turns lights on and off, and holding it opens the lights menu, so the strip at the bottom no longer repeats the lights button.
- **Room and target temperature:** thermostat setpoint, offset and calibration sensors (for example Tado, Netatmo, Z-Wave) are no longer used as the room temperature. Room tiles on Home, Rooms and Climate show the actual temperature in large digits and the target of a thermostat that is on in smaller digits, for example "19.4 °C · target 21°".
- **Tester feedback:**
  - cameras with a speaker (such as UniFi Protect) now show in the room and in Security, and their speaker is no longer listed under Media;
  - when a room's sensors are briefly unavailable, the tile shows "No reading" instead of "No devices", and the room stays on Climate with "—";
  - unavailable devices are grey instead of red like an alarm;
  - locks always show "Unlock" and "Lock"; unlocking still needs a second tap;
  - the *Customise* button is in the top-right corner of the room header;
  - the brightness slider no longer goes past the edge of the tile;
  - you can change the order of tabs in **Settings → Menu tabs** (saved on this screen; set a default with `tab_order`);
  - the quick light menu has its own icon on the strip, different from the bulb in the corner;
  - Energy: the grid has a pylon icon; if your home consumption is known (for example `home_power`), the card calculates grid power; battery charge is calculated like in the HA Energy dashboard; a tip appears if there is no grid power sensor.
- **Doorbell (also in 0.17.5):** Doorbell camera detections, such as a vehicle, person, motion, animal, package or sound, no longer show "The doorbell was pressed" (#4). Aura now recognises a doorbell press by the `doorbell` device class or the `ring` event type from Home Assistant, for example in UniFi Protect, Ring, Nest, DoorBird and HomeKit. A name with "doorbell", "dzwonek" or "visitor" is only used if no entity in HA has the `doorbell` device class. This also stops one UniFi Protect press from showing twice.
- **Room temperature:** the card first uses the temperature and humidity sensors set for the area in Home Assistant, so a room may show a different sensor after the update. Without them, a door or window sensor is only used after normal room sensors. Your choice in *Customise* and `rooms` in YAML still come first. *Customise* now shows the sensors' entity IDs.
- **Appliance doors:** recognised washer, dryer, coffee maker and similar doors are no longer added to Security automatically or counted as open windows. They stay in their room. If the card is not sure, the sensor stays in Security. You can still add any door in `security_page`.
- **Energy:** gas and individual devices from the Home Assistant Energy dashboard now appear automatically with today's use. Devices also show power if it is set there. Your own gas sensors and `devices` list in `energy_page` come first. Use `devices: []` to turn off the device list.
- **Quick menu in rooms (optional):** a round menu for lights, temperature and blinds on room tiles. Tap a small icon or hold the bulb. Turn it on in **Settings → This screen** or with `room_menu: true`. Gates, doors, locks and unrecognised covers are never in this menu.
- **Reset this screen:** Settings → This screen → *Restore defaults* (theme, language, menu, animations, tabs on this device; tap twice), and an emergency `#reset` at the end of the dashboard URL when Settings can't be reached. Suggested in #2.
- **Use a switch as a light without YAML:** choose the Light category in *Customise* or *Settings → Devices in Aura*. When the card cannot tell where to show the device (your own `rooms`, or no area), it asks you to choose a room. Unfinished setups appear under To check. Choosing only a room no longer turns an ordinary switch (such as a kettle) into a light, the Other category always excludes a device from lights, and moved devices keep their configured type (fan, gate).
- **Pop-up lists in the Aura style:** choose the language and a device's room in a pop-up that matches the light and dark themes, instead of a browser list. Close it with the button, Esc or a tap outside, and use the arrow keys to move between options. Long lists scroll inside the pop-up.
- **German and complete Romanian:** the card now has a full German translation, and Romanian has no missing texts. If your HA profile is in German and no other card language is set, the card switches automatically. The "Fan only" air conditioner mode and "Fan speed" now have separate names. Both were shown as "Fan speed" in English.
- **Gates in Settings:** a gate, garage or door class from Home Assistant also takes priority over the category chosen in Aura. The device window then explains why it is still protected. Unrecognised devices in your own `rooms` are no longer included in commands for all blinds, and opening them or a car part needs two taps. A driver model such as "Roller Shutter" is no longer enough to recognise a blind.
- **Moving devices from `devices`:** the whole device card (such as an air purifier) moves to the new room without a duplicate. An entity set as a light or fan is removed from `devices`. The room light button controls only that room's lights.
- **Energy flow from the Home Assistant Energy dashboard:** home, grid (import/export), solar and home batteries (state of charge weighted by capacity, charging/discharging) now and today, for any inverter brand; tiles only for what you have, “—” instead of a fake zero, no guessed directions. Manual `energy_page` keys `grid_power`, `solar_power`, `battery_power`, `battery_soc`, `home_power`. An animated flow diagram shows the real direction and size of each flow (`energy_flow: false` turns it off). Electric cars and chargers (Easee, Wallbox, zappi, Ohme, go-e, Wall Connector, OCPP…) get a tile with battery, range and charging state, plus a home → car branch; manual `energy_page.ev`, off with `ev: false`.
- **Devices in Aura:** a *Customise* button in each room opens per-device settings (name, category, room, not-a-car, camera stream, hide, reset) and lets you pick the room's temperature and humidity sensor; *Settings → Devices in Aura* has search and Changed / Hidden / To check filters. Settings are saved on your Home Assistant user account (synced across your devices) with backup and restore; nothing is changed in Home Assistant.
- Faster updates on large installations: a state change no longer rebuilds the whole model (3,000 entities: Home screen 16.2 → 3.6 ms per update on desktop).
- Camera streams of one device (UniFi High / Medium / Low, Reolink Clear / Fluent, main / sub) show as a single camera with the best stream; other cameras of the same device (doorbell package camera) stay separate. `camera_streams: all` shows every stream.
- Cars are detected (tracker, odometer, car integrations) and kept out of rooms, blinds, security and home temperature. *Open / close all* only acts on real shades; gates without a device class are recognised by name and need a double tap. New per-cover `type` option.
- Room temperature and humidity come from a ranked sensor choice: room sensors over electronics, room names no longer exclude sensors, and a briefly unavailable sensor shows “—” instead of switching. The Home climate card uses `climate_entity`, then the heating source, never the first A/C or a car.

## 0.17.10 — ustawienia Kalendarza i pełna nazwa w powitaniu

**Kalendarz**
- Opcję **Ukryj szczegóły wydarzeń** znajdziesz teraz w **Ustawienia → Kalendarz**. Przeglądarka zachowuje poprzedni wybór. Po ukryciu szczegółów nadal widać nazwę wydarzenia, datę i godziny. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Dom**
- Powitanie pokazuje pełną nazwę z profilu Home Assistant, również gdy składa się z kilku słów. Ręczna nazwa w konfiguracji nadal ma pierwszeństwo.

**Calendar (EN)**
- **Hide event details** is now under **Settings → Calendar**. Your browser keeps your previous choice. With details hidden, the calendar shows the event name, date and time. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Home (EN)**
- The greeting shows the full Home Assistant profile name, including multi-part names. A manually configured name still takes precedence.

## 0.17.9 — ukrywanie szczegółów w Kalendarzu

**Kalendarz**

- W Kalendarzu można teraz włączyć **Ukryj szczegóły wydarzeń**. Na liście zostają nazwa wydarzenia, data i godziny. Aura ukrywa lokalizację oraz nazwę kalendarza, która w niektórych integracjach jest adresem e-mail.
- Przeglądarka zapamiętuje wybór. Domyślnie nadal widać pełne szczegóły. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Calendar (EN)**

- Turn on **Hide event details** in Calendar to show only the event name, date and time. Aura hides the location and calendar name, which some integrations display as an email address.
- Your browser remembers the choice. Full details are still shown by default. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

## 0.17.8 — wygodniejsze Ustawienia

**Ustawienia**

- W zakładce **Ustawienia** karta „Ten ekran” ma więcej miejsca. Na szerokim ekranie krótsze karty „Pulpit” i „Home Assistant” są jedna pod drugą, po jej prawej stronie.
- Skróty na górze prowadzą bezpośrednio do wyglądu ekranu, kart na Domu, zakładek w menu i gotowej konfiguracji.
- Ikona koła zębatego obok przełącznika motywu otwiera Ustawienia z każdej zakładki. Dotychczasowe preferencje pozostają zapisane.

**Settings (EN)**

- **Settings** gives the “This screen” card more room. On wider screens, the shorter “Dashboard” and “Home Assistant” cards stack next to it.
- Shortcuts at the top jump directly to screen preferences, Home screen cards, menu tabs, and the ready-made configuration.
- The gear next to the theme switch opens Settings from any tab. Your existing preferences are kept.

## 0.17.7 — poprawka nazw encji

**Poprawka**

- Aura domu używa indywidualnej nazwy encji z rejestru Home Assistant. Lampy wyświetlają się jako „Garage Light” i „Parking Light” bez fragmentu nazwy przełącznika.
- Nazwy ustawione w YAML mają pierwszeństwo. Poprawka działa automatycznie po aktualizacji.

**Fix (EN)**

- Aura domu uses the individual entity name from the Home Assistant registry. Lights appear as “Garage Light” and “Parking Light” without part of the switch name.
- Names set in YAML still take priority. The fix applies automatically after updating.

## 0.17.6 — opcjonalny kafelek Kosze na Domu

**Kosze na Domu**
- W **Ustawienia → Karty na Domu** włącz kafelek Kosze i ustaw jego pozycję w sekcji „Teraz”. Pokazuje najbliższy odbiór z istniejącego harmonogramu i otwiera zakładkę Kosze.

**Bins on Home (EN)**
- Go to **Settings → Home screen cards** to enable and reorder the Bins card in Now. It shows the next collection from your existing schedule and opens the Bins tab.

## 0.17.5 — poprawka: wykrycia kamery z dzwonkiem

**Poprawka**
- Wykrycia kamery z dzwonkiem, takie jak pojazd, osoba, ruch, zwierzę, paczka czy dźwięk, nie pokazują już komunikatu „Naciśnięto dzwonek” (#4). Dzwonek jest rozpoznawany po typie `doorbell` albo zdarzeniu `ring` z Home Assistant, np. w UniFi Protect, Ring, Nest, DoorBird i HomeKit. Nazwa z „doorbell”, „dzwonek” lub „visitor” wystarcza tylko wtedy, gdy w HA nie ma żadnej encji z typem `doorbell`. Dzięki temu w UniFi Protect jedno naciśnięcie nie pokazuje się już dwa razy.

**Po aktualizacji sprawdź:** jeśli Twój dzwonek nie ma typu `doorbell`, a inna encja w HA go ma, ustaw go w `event_entities`.

**Fix (EN)**
- Doorbell camera detections, such as a vehicle, person, motion, animal, package or sound, no longer show "The doorbell was pressed" (#4). Aura now recognises a doorbell press by the `doorbell` device class or the `ring` event type from Home Assistant, for example in UniFi Protect, Ring, Nest, DoorBird and HomeKit. A name with "doorbell", "dzwonek" or "visitor" is only used if no entity in HA has the `doorbell` device class. This also stops one UniFi Protect press from showing twice.

**Check after updating:** if your doorbell has no `doorbell` device class but another entity in HA does, add it to `event_entities`.

## 0.17.4 — ważna poprawka bezpieczeństwa: bramy, zamki, światła i alarmy

**Poprawki bezpieczeństwa**
- **Bramy:** brama, garaż lub drzwi bez klasy w Home Assistancie mogły zostać uznane za roletę, także w trybie automatycznym. Mogły wtedy ruszyć przez „Otwórz wszystkie” lub „50%” albo otworzyć się po jednym stuknięciu. Teraz każdy wiarygodny znak bramy ma pierwszeństwo: klasa w HA, lista `locks`, `type: gate`, `garage` lub `door` albo nazwa. Nazwa taka jak „Brama wjazdowa” chroni też wtedy, gdy integracja podaje klasę rolety. Otwarcie bramy wymaga drugiego stuknięcia, a polecenia dla wszystkich rolet i suwak jej nie obejmują. **Urządzenia, których karta nie jest pewna, są chronione tak samo.** Okna, markizy i przepustnice nie ruszają już razem z roletami.
- **Widoczne potwierdzenie:** podczas animacji strony napis „Stuknij ponownie” mógł pojawić się z opóźnieniem, choć karta już czekała na drugie stuknięcie. Dotyczyło to bram i zamków. Teraz pojawia się od razu.
- **Światła:** w trybie automatycznym przełączniki funkcji urządzeń, np. mikrofonu, dźwięku, wyświetlacza, dzwonka lub wykrywania ruchu, nie są już uznawane za światła tylko dlatego, że mają w nazwie „LED”, „light” lub „lampa”. Dotyczy to też przełączników należących np. do klimatyzacji, kamery lub telewizora.
- **Alarmy:** dym, czad, gaz i zalanie zawsze włączają stały alarm na Domu i w Ochronie, nawet jeśli czujnika nie ma w sekcji Ochrona. Nie dotyczy to encji ukrytych w Home Assistancie, chyba że sam dodasz je do Ochrony. Alarm pokazuje nazwę czujnika i przywraca ukrytą górną część Domu.

**Po aktualizacji sprawdź**
- **Rolety:** nierozpoznana roleta bez klasy może zniknąć z zakładki Rolety i poleceń dla wszystkich rolet. Zostanie w swoim pokoju, a jej otwarcie będzie wymagało dwóch stuknięć. Okna, markizy i przepustnice też znikną z tej zakładki, ale w pokoju nadal otworzysz je jednym stuknięciem. **Tylko jeśli to na pewno roleta**, otwórz jej ustawienia w Home Assistancie i w „Pokaż jako” wybierz typ rolety. Przy własnej liście `rooms` możesz zamiast tego dopisać `type: shade`. **Nie używaj tego dla bramy, garażu ani drzwi.**
- **Światła:** jeśli prawdziwa lampa zniknie ze świateł, dodaj ją do `light_switches`. Jeśli masz własną listę `rooms`, filtr jej nie zmienia, więc usuń z `lights` wszystko, co nie jest światłem. `exclude_lights` zawsze ma pierwszeństwo.

Żaden filtr nazw nie daje pełnej pewności. Upewnij się, że bramy, garaże i drzwi mają w Home Assistancie właściwą klasę albo są na liście `locks`.

**Inne**
- Język wybiera się w okienku dopasowanym do wyglądu Aury.
- Na niskich ekranach długie powitanie nie wypycha już kart „Teraz” poza ekran, jeśli mieszczą się w ciaśniejszym układzie.

**Safety fixes (EN)**
- **Gates:** a gate, garage or door without a device class in Home Assistant could be treated as a blind, even in automatic mode. It could then move with "Open all" or "50%", or open with a single tap. Any reliable sign of a gate now takes priority: its HA device class, the `locks` list, `type: gate`, `garage` or `door`, or its name. A name such as "Front gate" also protects it if the integration reports a blind class. Opening a gate needs a second tap, and the commands for all blinds and the position slider never include it. **Devices the card is unsure about are protected in the same way.** Windows, awnings and dampers no longer move with the blinds.
- **Visible confirmation:** during a page animation, "Tap again" could appear late even though the card was already waiting for a second tap. This affected gates and locks. It now appears immediately.
- **Lights:** in automatic mode, switches for device functions, such as a microphone, sound, display, doorbell or motion detection, are no longer treated as lights just because their name contains "LED", "light" or "lamp". This also applies to switches that belong to devices such as an air conditioner, camera or TV.
- **Alarms:** smoke, carbon monoxide, gas and water leaks always show a persistent alarm on Home and in Security, even if the sensor is not in your Security section. Entities hidden in Home Assistant are not included, unless you add them to your Security section. The alarm shows the sensor name and brings back a hidden top section on Home.

**Check after updating**
- **Blinds:** an unrecognised blind without a device class may disappear from the Blinds tab and the commands for all blinds. It stays in its room, and opening it needs two taps. Windows, awnings and dampers also leave this tab, but you can still open them from their room with one tap. **Only if you are sure it is a blind**, open its settings in Home Assistant and choose a blind type under "Show as". If you use your own `rooms`, you can add `type: shade` instead. **Do not do this for a gate, garage or door.**
- **Lights:** if a real lamp disappears from the lights, add it to `light_switches`. If you use your own `rooms`, the filter does not change them, so remove anything that is not a light from `lights`. `exclude_lights` always takes priority.

No name filter is fully reliable. Make sure your gates, garages and doors have the correct device class in Home Assistant or are in the `locks` list.

**Other**
- Choose the language in a pop-up that matches the Aura style.
- On low screens, a long greeting no longer pushes the *Now* cards off the screen if they fit in a tighter layout.

## 0.17.3 — bezpieczniejsze światła, Dom na tablecie i rumuński

**Poprawka bezpieczeństwa**
- W trybie automatycznym przełącznik z „LED”, „lampa” albo „sufit” w nazwie mógł zostać uznany za światło, nawet jeśli był to np. „Czajnik LED”, „Gniazdko LED” lub „Wentylator sufitowy”. „Zgaś wszystkie” mogło go wyłączyć, a przycisk świateł w pokoju wyłączyć **albo włączyć**. Karta nie uznaje już sama za światło przełącznika, który Home Assistant oznacza jako gniazdko (`device_class: outlet`) albo którego nazwa wskazuje inne urządzenie. Filtr nie rozpozna każdej mylącej nazwy, więc sprawdź listę świateł w pokojach i dodaj do `exclude_lights` wszystko, co nie jest światłem.
- **Po aktualizacji:** lampa podłączona do takiego gniazdka może zniknąć ze świateł. Dodaj ją do `light_switches`.
- **Jeśli masz własną listę `rooms`** (np. skopiowaną z „Gotowej konfiguracji”), filtr jej nie zmienia. Usuń z `lights` wszystko, co nie jest światłem.

**Nowości**
- **Dom na tablecie (#2):** na niskim, szerokim ekranie górna część (zegar i kula) zmniejsza się, żeby karty „Teraz” zmieściły się bez przewijania, jeśli jest na to miejsce. W **Ustawienia → Ten ekran** możesz wybrać dla niej: Dopasuj do ekranu, Duża, Mała albo Ukryta (ukryta wraca przy zdarzeniu lub alarmie). Możesz też zmienić wielkość wszystkiego od 80% do 120%. W **Karty na Domu** wybierzesz karty „Teraz” i ich kolejność. Każde urządzenie ma własne ustawienia. Nowe opcje YAML: `home_header` i `scale`.
- **Rumuński i kolejne języki (#2):** karta działa też po rumuńsku, a teksty bez tłumaczenia są po angielsku. Język wybiera się z jednej listy. Jeśli Twój profil HA jest po rumuńsku i nie ustawiono innego języka karty, przełączy się ona automatycznie. Każdy język to plik `i18n/<kod>.json`. Dla tłumaczy są `i18n/TEMPLATE.json` i przewodnik `i18n/README.md`. Plik z błędem zatrzymuje budowanie karty.

**Safety fix (EN)**
- In automatic mode, a switch with "LED", "lamp" or "ceiling" in its name could be treated as a light even if it was, for example, a "Kettle LED", "Socket LED" or "Ceiling fan". "Turn all off" could switch it off, and the room light button could switch it off **or on**. The card no longer treats a switch as a light on its own if Home Assistant marks it as an outlet (`device_class: outlet`) or its name points to another device. The filter cannot catch every misleading name, so check the lights in your rooms and add anything that is not a light to `exclude_lights`.
- **After updating:** a lamp connected to such an outlet may disappear from the lights. Add it to `light_switches`.
- **If you use your own `rooms`** (for example, copied from the ready-made configuration), the filter does not change them. Remove anything that is not a light from `lights`.

**New (EN)**
- **Home on a tablet (#2):** on a low, wide screen, the top section (clock and orb) shrinks so the *Now* cards fit without scrolling if there is enough room. In **Settings → This screen**, choose Fit to screen, Large, Compact or Hidden for the top section (when hidden, it still appears for an event or an alarm). You can also set the size of everything from 80% to 120%. Under **Home screen cards**, choose the *Now* cards and their order. Each device has its own settings. New YAML options: `home_header` and `scale`.
- **Romanian and more languages (#2):** the card is now also available in Romanian, with untranslated texts shown in English. Choose a language from a single list. If your HA profile is in Romanian and no other card language is set, the card switches automatically. Each language is an `i18n/<code>.json` file. Translators can use `i18n/TEMPLATE.json` and the guide in `i18n/README.md`. A file with errors stops the card build.

## 0.17.2 — przełączniki jako światła (`light_switches`)

**Poprawka**
- Opcja `light_switches` działa teraz w trybie automatycznym. Wcześniej była pomijana, gdy karta miała pokoje, więc przełącznik ścienny lub przekaźnik bez „światło / lampa / LED” w nazwie nie mógł być światłem. Przykład: `light_switches: [switch.sonoff_1]`. Przełącznik musi mieć przypisany obszar. Rozpoznawanie po nazwie działa jak dotąd. Przy własnej liście `rooms` dopisz przełącznik do `lights` w danym pokoju.

**Fix (EN)**
- The `light_switches` option now works in automatic mode. It was ignored whenever the card had rooms, so a wall switch or relay without "light / lamp / LED" in its name could not be used as a light. Example: `light_switches: [switch.sonoff_1]`. The switch must be assigned to an area. Detection by name works as before. With your own `rooms`, add the switch to that room's `lights` instead.

## 0.17.1 — poprawka: wyłączone animacje ukrywały zakładki

**Poprawka**
- Przy animacjach ustawionych na **Wyłączone** pulpit pokazywał tylko ekran Dom, a pozostałe zakładki były niewidoczne. Animacja wejścia zakładki zatrzymywała się na pierwszej, przezroczystej klatce. To samo działo się po 2 minutach bezczynności i przy systemowym „ogranicz ruch”, a dotyczyło też komunikatów i tekstu zdarzeń. Teraz w tym trybie te animacje są wyłączane, a nie wstrzymywane. Dziękuję za zgłoszenie (#2).

**Fix (EN)**
- With animations set to **Off**, only the Home view was visible: every other view's entry fade-in was frozen on its first, transparent frame. The same happened after the idle pause and with the system “reduce motion” setting, and also affected toasts and event text. These one-shot entry animations are now skipped instead of paused. Thanks for the report (#2).

## 0.17.0 — menu boczne i dolne, jakość powietrza

**Nowości**
- **Boczne menu** (tablet poziomo, komputer): wąski pasek po lewej z ikonami i podpisami zakładek, aktywna zakładka w „dołku”; mieści 12 zakładek od 720 px wysokości i nie przeskakuje przy zmianie zakładki. Na wąskim ekranie wraca górny pasek.
- **Dolne menu** (telefon): pływający pasek z 4 zakładkami (domyślnie Dom, Pokoje, Klimat, Ochrona, własne w `nav_bottom`) i przyciskiem **Więcej**, który rozwija siatkę ze wszystkimi zakładkami. Zakładka spoza czwórki pokazuje się w miejscu „Więcej”.
- Wybór menu na każdym urządzeniu: **Ustawienia → Ten ekran → Menu: Górne / Boczne / Dolne** (zapamiętany jak motyw) albo `nav: top | side | bottom` dla całego pulpitu.
- **Jakość powietrza** na zakładce Pogoda: ocena w skali indeksu GIOŚ (od bardzo dobrej do bardzo złej) i paski PM2.5, PM10, NO₂, O₃, SO₂. Karta sama rozpoznaje stacje z integracji GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, Syngeos, LookO2, WAQI, AirVisual, OpenWeatherMap i innych; pomija czujniki oczyszczaczy w domu. Na ekranie Dom w linii pogody: „jakość powietrza: dobra”. Ręcznie: `air_quality: {entities: [...]}`, wyłączenie: `air_quality: false`.

**Poprawki (z audytu)**
- Jakość powietrza: dane zawsze z jednej stacji (dwie lokalizacje Airly się nie mieszają), wybór stacji z działającymi czujnikami, ogólny indeks GIOŚ ma pierwszeństwo przed indeksami pojedynczych zanieczyszczeń.
- Ochrona: przycisk Wstecz / Dalej kasuje rozpoczęte potwierdzenie otwarcia bramy albo zamka.
- Dolne menu: stuknięcie obok otwartej siatki tylko ją zamyka (nie uruchamia przycisku pod spodem); Escape zamyka siatkę, fokus wraca na pasek; siatka mieści się na niskich ekranach.

**What's new (EN)**
- **Side menu** for landscape tablets and desktop, **bottom tab bar** with *More* for phones; choose per device in Settings → Menu or with `nav: top | side | bottom` (`nav_bottom` picks the four bottom tabs).
- **Air quality** on the Weather tab using the GIOŚ index scale, auto-detected from outdoor air-quality integrations (GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap…) or set with `air_quality`.
- Fixes: one station at a time and the overall GIOŚ index wins; Back/Forward resets gate and lock confirmations; tapping outside the open *More* grid only closes it; Escape and keyboard focus handling.

## 0.16.1 — poprawki z audytu 0.16

- Ochrona: otwarcie bramy i drzwi garażowych dopiero po drugim stuknięciu (jak zamek); potwierdzenie kasuje się przy zmianie zakładki; kafelek Ochrona na ekranie Dom pokazuje też otwartą bramę i zamek albo bramę bez odczytu.
- Rolety: „Otwórz / Zamknij wszystkie” wysyła polecenie tylko do rolet, które je obsługują; niedostępna roleta jest wyszarzona, a „otwarta” bez procentu rysowana jako pozycja nieznana.
- Klimatyzacja: włącznik używa `turn_on` / `turn_off` tylko wtedy, gdy encja je obsługuje; w przeciwnym razie przełącza tryb na „off” i z powrotem na ostatni tryb pracy.
- Kalendarz: zmiana `days` od razu pobiera wydarzenia od nowa.
- Demo ładuje plik karty z numerem wersji (bez starej kopii z pamięci przeglądarki).
- Gate/garage open needs a second tap; Home security card counts open gates and offline entrances; group blind commands respect supported features; unavailable/unknown-position blinds drawn honestly; AC power follows turn_on/turn_off support; calendar refetches when `days` changes; demo loads a versioned card file.

## 0.16.0 — zakładka Rolety i panel klimatyzacji

- **Rolety**: osobna zakładka z rysowanymi oknami (roleta opuszczona do prawdziwej pozycji), suwakiem pozycji i ▲ ■ ▼, pogrupowana po pokojach i piętrach; Otwórz wszystkie / 50% / Zamknij wszystkie (bez bram i drzwi garażowych).
- **Kafelek Rolety** na ekranie Dom; przy 5–6 kafelkach układ 3 w rzędzie. Nowa opcja `overview` wybiera kafelki i ich kolejność.
- **Klimatyzacja**: panel z trybami, nawiewem, kierunkiem góra–dół i lewo–prawo, presetami i włącznikiem — przyciski tylko dla tego, co urządzenie podaje w HA (długie listy jako ‹ wybór ›).
- Blinds tab with drawn windows, position slider and group actions; Blinds card on Home and the `overview` option; air-conditioner panel built from the entity's own modes, fan, swing, presets.

## 0.15.0 — rolety, zamki, domownicy, piętra

- **Rolety i bramy** (`covers` w pokoju): pozycja i ▲ ■ ▼ według możliwości encji; zakładka Pokoje z „Rolety · 49%” i przyciskami Otwórz / Zamknij wszystkie; chip na ekranie Dom.
- **Zamki** (`security_page.locks`, także bramy i drzwi garażowe): zamknięcie jednym stuknięciem, otwarcie dopiero po drugim; „Odryglowane: …” na kafelku Ochrona i w banerze.
- **Domownicy** (`people`, domyślnie wszystkie `person.*`): chip „W domu 3/4” na ekranie Dom i sekcja na zakładce Ochrona (zdjęcie z profilu HA albo inicjał, strefa).
- **Piętra**: zakładka Pokoje grupuje pokoje według pięter HA (albo `floor:` w pokoju) z liczbą świateł i zakresem temperatur.
- Tryb automatyczny dobiera rolety do pokoi, a zamki, bramy i drzwi garażowe do Ochrony.
- Blinds and gates with position controls, locks with two-tap unlock, household presence, and rooms grouped by HA floors — all picked up automatically in zero-config mode.

## 0.14.0 — spoczynek animacji i rysunek toru F1

- **Spoczynek animacji**: po 2 minutach bez dotyku animacje w pętli (kula, pogoda, kocioł, F1…) zatrzymują się — tablet na ścianie nie liczy klatek całą dobę. Dotyk, dzwonek, alarm albo inne zdarzenie budzi je od razu; ukryta karta nic nie animuje; systemowe „ogranicz ruch” jest respektowane. Opcja `idle_animations` (sekundy, `0`, `false`) i wybór na urządzeniu w **Ustawienia → Animacje**. Animacje wejścia na zakładkę zostają.
- **Tor F1**: zamiast rozciągniętego obrazka (ok. 120 px) karta odczytuje przebieg toru i rysuje go gładką linią w stylu pulpitu; w trakcie sesji na żywo po torze jeździ punkt. Gdy obrazka nie da się odczytać, zostaje dotychczasowy.
- Idle mode for looping animations (`idle_animations`, Settings → Animations; touch or events wake them) and a crisp vector drawing of the F1 track traced from the F1 outline image.

## 0.13.1 — kalendarz bez niedostępnych encji

- Tryb automatyczny zakładki Kalendarz pomija kalendarze niedostępne w HA (dla nich HA zwraca błąd, więc pojawiał się fałszywy „brak odczytu”). Kalendarze wpisane w `calendar.entities` dalej zgłaszają brak odczytu.
- Zero-config Calendar skips unavailable calendar entities instead of reporting them as "no reading".

## 0.13.0 — kalendarz i AGD

- **Kalendarz**: nowa zakładka z wydarzeniami z kalendarzy HA na 14 dni (`calendar: {entities, days}`), wydarzenia całodniowe i kilkudniowe, kolor kalendarza, znacznik „teraz”, stan „brak odczytu”; najbliższe dzisiejsze wydarzenie na ekranie Dom. Dni i godziny w strefie czasowej HA.
- **Robot sprzątający** (`type: vacuum`): stan, bateria, moc ssania, przyciski Sprzątaj / Wstrzymaj / Do stacji według możliwości encji.
- **Zmywarka** (`type: dishwasher`) ze stanem, czasem do końca i postępem; zdarzenie „Zmywanie zakończone”.
- Tryb automatyczny wykrywa w obszarach roboty sprzątające oraz pralki, suszarki i zmywarki z czujnikiem stanu.
- Termostat sprawdza swój stan tuż przed wysłaniem nastawy; pompa pokazuje „—”, gdy kocioł nie ma odczytu.
- `labels` z 0.12.4 obejmuje też nazwy kalendarzy i nowych urządzeń.
- Calendar tab (HA calendars, all-day and multi-day events, HA time zone, no-reading state), robot vacuum with buttons matching the entity's features, dishwasher, appliance auto-detection in zero-config mode.

## 0.12.4 — język, animacja i menu

- Opcjonalne `labels` tłumaczy własne etykiety pokoi, urządzeń i ogrzewania po zmianie języka karty.
- Odświeżenie encji podczas animacji wejścia nie uruchamia jej ponownie. Szybka zmiana zakładki kończy poprzednią animację.
- Pasek zakładek zachowuje ręczne przewinięcie przy aktualizacji danych.
- Optional `labels` localises custom room, device and heating labels. Live state updates no longer restart the entrance animation or move the tab bar.

## 0.12.3 — poprawki z drugiego audytu

- Kliknięcie w trakcie animacji nie może już nacisnąć wyszarzonego przycisku; „+/−” nic nie wysyła do wyłączonego albo niedostępnego termostatu.
- Ochrona: tytuł i podpis banera wynikają z jednego stanu (bez „Alarm!” nad „nie ma alarmów”); niedostępna centrala liczy się jako brak odczytu („Niepełne dane”).
- Ogrzewanie: podsumowanie kuli i jej nastrój reagują na główny termostat, nie na każdą głowicę („Pokoje proszą o ciepło”); niedostępna encja kotła pokazuje „Brak odczytu” zamiast „Czuwa”.
- F1: „1 dzień” w odliczaniu.
- Clicks during the enter animation can no longer hit disabled buttons; +/− never sends to an off or unavailable thermostat. Security banner title and subtitle come from one state; an unavailable alarm panel counts as no reading. Orb summary follows the main thermostat; an unavailable boiler shows "No reading".

## 0.12.2 — poprawki z audytu

- Ochrona: uruchomiony alarm centrali ma pierwszeństwo w głównym banerze; przy czujnikach bez odczytu baner pokazuje „Niepełne dane” (pomarańczowy), a nie „Wszystko w porządku”.
- Termostaty: każdy ma własne odliczanie wysyłki — szybka zmiana dwóch termostatów nie gubi już pierwszej nastawy.
- Dom: „grzeje” tylko wtedy, gdy grzeje termostat z kafelka; gdy ciepła chcą inne pokoje (głowice), napis „pokoje proszą o ciepło”.
- Ogrzewanie: wiersz „Pokoje proszą o ciepło”, informacja, z czego wynika stan kotła (bez encji `boiler`), nowa opcja `heating_page.pump` (encja pompy obiegowej).
- Kafelki są klikalne od razu po wejściu na zakładkę, także w trakcie animacji wyłaniania.
- Security: a triggered alarm panel now wins in the main banner; offline sensors show "Incomplete data". Thermostats: quick changes on two thermostats no longer drop the first one. Home: "heating" only when the main thermostat heats, otherwise "rooms calling for heat". Tiles are clickable during the enter animation.

## 0.12.1 — poprawka menu zakładek

- Naprawione „zawieszanie się” menu: bez kiosk-mode, po pierwszej zmianie zakładki karta przewijała się pod pasek Home Assistanta i nie dało się kliknąć kolejnej zakładki. Teraz karta zatrzymuje się pod paskiem HA.
- Fixed tabs getting "stuck": without kiosk-mode, switching tabs scrolled the card under the Home Assistant header, so the next tab could not be clicked.

## 0.12.0 — kamery w pokojach

- Kamery w pokojach: podgląd z kamery (odświeżany co 30 s), stuknięcie otwiera obraz na żywo w HA. W trybie automatycznym kamery z obszarów pojawiają się same, w pokoju i na zakładce Ochrona; we własnej konfiguracji lista `cameras` w pokoju albo `entity` w `security_page.cameras`.
- Cameras in rooms: live snapshot tiles (refreshed every 30 s), tap for the live view. In zero-config mode cameras from your areas show up automatically in their room and on Security; in your own config use `cameras` in a room or `entity` in `security_page.cameras`.
- Demo: dwie przykładowe kamery.

## 0.11.0 — kosze bez integracji

- Własny harmonogram odbioru odpadów: `bins.schedule` z kolorem, rodzajem, pierwszym odbiorem i co ile dni (`every` / `weeks`) albo listą dat. Działa bez Waste Collection Schedule i bez API gminy; można łączyć z integracją. Przykład: `examples/bins.yaml`.
- Own bin schedule without any integration or council API: `bins.schedule` with colour, type, first date and `every` N days / `weeks`, or one-off `dates`.
- Kolory koszy także po polsku (czarny, żółty, niebieski…) i nowy kolor żółty (metale i tworzywa).

## 0.10.1 — przełącznik języka

- **Ustawienia → Język**: jak w Home Assistant, polski albo angielski. Wybór zapamiętuje urządzenie (jak motyw) i ma pierwszeństwo przed `language` z konfiguracji.
- **Settings → Language**: same as Home Assistant, Polski or English, remembered per device like the theme.
- Demo w całości po angielsku: wymyślony dom (pokoje, urządzenia, sceny, ochrona) zmienia język razem z kartą.

## 0.10.0 — English / po angielsku

- Interfejs po angielsku i po polsku. Karta bierze język z profilu użytkownika Home Assistanta (polski → polski, każdy inny → angielski); opcja `language: en` albo `pl` wymusza język. Daty, godziny i liczby w formacie wybranego języka.
- The card is now available in English. It follows the language of your Home Assistant profile (Polish → Polish, anything else → English); set `language: en` or `pl` to force one.
- Demo: `?lang=en` albo `?lang=pl` w adresie.
- Poprawne liczby mnogie („1 słaba bateria”, „22 światła”).

## 0.9.3 — poprawki z przeglądu HACS

- Karta nie zapisuje już konfiguracji pulpitu: zniknął przycisk „Zapisz w pulpicie”. Gotową konfigurację kopiujesz przyciskiem **Kopiuj** i wklejasz w edytorze pulpitu.
- Widoczność zakładek zapamiętuje przeglądarka na danym urządzeniu (jak motyw), dla każdego użytkownika. `hidden_tabs` w konfiguracji karty ustawia domyślne ukrycie dla wszystkich urządzeń.
- Jednostki i wartości z encji są zawsze bezpiecznie wstawiane do HTML (moc, temperatura podłogi, opady).

## 0.9.2 — dokumentacja i demo

- README po polsku i angielsku ze zrzutami każdej zakładki, opisem wszystkich opcji i FAQ.
- Demo w przeglądarce: https://krystianokris.github.io/aura-domu/demo/
- Nowe przykłady: `minimal.yaml`, `rooms-and-devices.yaml`, `tabs.yaml`.
- Walidacja HACS i sprawdzanie karty w GitHub Actions.

## 0.9.1 — start bez konfiguracji

- Tryb automatyczny: bez listy `rooms` karta buduje pokoje z obszarów HA (światła, wentylatory, termostaty, multimedia, okna, wycieki, ruch, czad, oczyszczacze, temperatura i wilgotność z czujnika pokojowego); pomija encje diagnostyczne i ukryte.
- Automatyczna Ochrona (z bateriami czujników) i Ogrzewanie (termostaty grzewcze bez klimatyzatorów, jeden obieg na pokój, podłogówka osobno, główny termostat rozpoznany po integracji).
- Ustawienia → Gotowa konfiguracja: podgląd YAML, Kopiuj, Zapisz w pulpicie (administrator, potwierdzenie drugim stuknięciem).
- Temperatura pokoju nie jest brana z czujników drukarek, lodówek, podłogówek itp.

## 0.9.0 — pierwsze publiczne wydanie (beta)

- Zakładki: Dom, Pokoje, Klimat, Ogrzewanie, Pogoda, Energia, Ochrona, Kosze, F1, Ustawienia.
- Pokoje tylko z encji wpisanych w konfiguracji (`rooms`), z sekcjami Światła, Klimat, Multimedia, Czujniki, Urządzenia; tryb zapasowy z obszarów HA.
- Ogrzewanie: kocioł, obiegi, podłogówka, tryby Auto / Komfort / Eco / Boost z potwierdzeniem, czas pracy kotła z historii.
- Pogoda: animowana rysowana scena, prognoza godzinowa i dzienna; opady z prognozy na bieżącą godzinę, gdy stan główny ich nie pokazuje.
- Kosze: Waste Collection Schedule, kolory koszy, przypomnienie dzień przed odbiorem.
- F1: F1 Sensor, odliczanie, plan weekendu, podium, klasyfikacje, tor, pogoda, tryb na żywo, tryb bez spoilerów.
- Ustawienia: motyw, włączanie i wyłączanie zakładek (`hidden_tabs`), wyjście do ustawień HA (działa z kiosk-mode).
- Efekt wejścia: kafelki wyłaniają się z wklęsłych dołków; wyłączony przy „ogranicz animacje” w systemie.
- Pasek zakładek przewija się na wąskich ekranach.
