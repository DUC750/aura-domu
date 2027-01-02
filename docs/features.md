# What each tab does

[← Back to the README](../README.md)

Every tab in detail. Tabs without data stay hidden.

## Home

Clock, greeting and a **home mood orb**: its colour follows room temperatures, its pulse follows power draw, red means an alarm. Below: scenes, *Now* tiles — lights with "turn all off", thermostat, energy with a chart, security — and rooms. Events such as the doorbell, a leak, CO or finished laundry appear on the orb, and reminders show up when the bins go out tomorrow or an F1 weekend is on. A **Notices** bar above *Now* shows only what needs attention: Home Assistant notifications (× dismisses them in HA), windows and doors left open for more than 5 minutes, a finished appliance, and your own sensors or helpers (for example "mail in the box"). It disappears when there is nothing to show; each source can be switched off in **Settings → Notices on Home**. To keep Home for the cards only, choose **Do not show** in **Settings → Home → Home and household → Rooms on Home**; the Rooms tab still shows every room.

## Rooms

Enable **Settings → Rooms and floors → Show room presence** to display a person icon on room cards on Home and Rooms when a presence or occupancy sensor in the room reports presence (motion sensors can optionally be included too). The option is off by default.
Room tiles with temperature and light count (the bulb switches the whole room). Inside a room: **Lights** (with brightness slider), **Climate**, **Media**, **Sensors** and **Devices** — washer, dryer, 3D printer, litter box, pet feeder, air purifier… plus a room switcher at the bottom. Rooms are grouped by **floor** (Ground floor, First floor…) with the lights on and the temperature range, and the Rooms tab shows all **blinds** with Open all / Close all. A room also has **Blinds and gates** with ▲ ■ ▼.

**Appliance details.** In a room, choose **Details** on a washer, dryer, dishwasher, coffee machine or oven. The dialog shows available readings and supported controls. Start and stop require a second tap. **Maintenance** shows problem sensors for the device or the warning entities listed under `problems` in a manual device configuration. With `popups: false`, Details opens Home Assistant directly.

**What an appliance tile shows.** In **Details**, tap **Customise tile**. Switch each reading, the programme and the buttons on or off, and use **Add chip** for another sensor, such as power. The full list always stays in **Details**. The same window is in **Settings → Devices in Aura**, under the status sensor of the appliance.

**Hot water.** A tank from Home Assistant (`water_heater`) shows up in its room, under **Devices**: the temperature, the target with − and +, and the modes the device offers. You can also put it on any tab with **Add tile**.

**Garden watering.** One tile in the room shows what is running and since when, the rain sensor and the next start. Every zone is a row with a tick and its own minutes. Tick the zones and tap **Start**: they run one after another, from top to bottom. Home Assistant switches them with a small script saved by Aura, so this goes on when Aura is closed. The first start of several zones must be done by an administrator. If Home Assistant restarts, the zones that still wait do not start. A zone started in Aura counts down on that device; after any other start the tile shows how long it has been running, or the time left if the integration tells it. Next to the zones, programs have their own buttons, and **Stop watering** closes every zone that runs. Aura finds Rain Bird, Hydrawise, Rachio, RainMachine, OpenSprinkler, B-hyve, Gardena and Irrigation Unlimited by itself. In **Settings → Devices → Garden watering** you can add any other valves and switches, and choose the zones, programs, rain sensor, room, names and order. The controller counts the time, so the water stops even when Aura is closed. A plain valve or switch has no such timer: its button says **Turn on** and the water runs until you stop it. If you want a time there, make a Home Assistant script that closes the valve and add it as a program. Hydrawise has no command that stops everything, so its own plan may go on to the next zone.

| Rooms | Room | Room on a phone |
|---|---|---|
| ![](screenshots/rooms.webp) | ![](screenshots/room.webp) | ![](screenshots/mobile-room.webp) |

## Climate & Heating

When a home has both, they share **one Climate tab**: rooms with their thermostats, air conditioning, fans, ventilation unit, then the boiler, heating mode and plan. The header shows the average temperature and which rooms are heating or cooling. On a phone each room is one row with − and +; tap its name for the full card. Prefer two tabs? **Settings → Heating → Where to show heating → Own tab**. If you hid one of the two tabs, nothing changes.

A **ventilation unit** that is a device in Home Assistant is found automatically. Add another one, for example made of Modbus or template entities, in **Settings → Heating → Ventilation units**: choose its fan and tap **Match sensors by name**.

Temperature and humidity of every room and all thermostats. **Air conditioners** get their own panel built from what the unit reports in HA: modes (Heat, Cool, Dry, Fan, Auto…), fan speed, vertical and horizontal swing, presets (Eco, Boost, Sleep…) and power. **Heating** shows the boiler (flame and flowing pipes while it heats), radiator circuits with valves and floor heating, **Auto / Comfort / Eco / Boost** modes (applied at once), gas used today and boiler run time from history. In a **flat without its own boiler** (radiator valves only) the tab shows just the rooms: an overview with the average temperature, rooms calling for heat and the coldest room, valve opening per room and the same modes for every room.

**Heating plan → Presets instead of temperatures** (off by default): thermostats with both presets `comfort` and `eco`, e.g. Versatile Thermostat, get Comfort in the Warm hours and Eco outside them, and the temperatures stay in the thermostat. Thermostats without these presets still get the Warm and Save temperatures. The option appears when at least one thermostat has both presets.

| Climate | Heating |
|---|---|
| ![](screenshots/climate.webp) | ![](screenshots/heating.webp) |

| Heating in a flat (thermostats only, no boiler) |
|---|
| ![](screenshots/heating-flat.webp) |

An optional **heat pump** tile shows the outdoor unit, operating status and available readings such as power, modulation, flow and return temperatures, hot water, electricity and heat today, COP, defrost and faults. Enable it in **Settings → Heat pump** and select the relevant sensors. With a boiler as well, both can stand side by side, each with its own state, target temperature and use today. In a home where the only thermostat is the heat pump itself, the Heating tab shows it at once: what it does now, its heating and hot water, without radiators and rooms. Panasonic Aquarea (Panasonic Comfort Cloud) readings are found by themselves.

## Blinds

A tab of its own (shown when the house has blinds): every blind as a drawn window with the blind lowered to its real position, a position slider and ▲ ■ ▼ (venetian blinds also get a slider for the slats, or Open and Close when the cover does not accept a slat position; the drawn slats turn with them), grouped by room and floor, plus **Open all / 50% / Close all**. Tap the drawing or the name for the popup. Gates and garage doors stay on Security, so *Close all* never moves them. The Home screen gets a **Blinds** card next to Lights, Climate, Energy and Security.

**Gates are never controlled with the blinds, and opening one needs two taps.** The card checks the device class in Home Assistant, the `locks` list, `type` and the name. A cover it is unsure about is protected like a gate. If a blind is missing here, open its settings in Home Assistant and choose a blind type under "Show as". With your own `rooms`, you can use `type: shade` instead. Never do this for a gate, garage or door. Windows, awnings and dampers are controlled from their room, not with the blinds. No name check is fully reliable, so give every gate the correct device class or add it to `locks`.

## Weather

An animated drawn scene — sun, moon and stars, clouds, rain, snow, hail, fog, wind and storms; the house window lights up at night and the chimney smokes on cold days. Wind with a compass, humidity, pressure, sunrise and sunset, an hourly forecast with a temperature curve and a daily forecast.

| Light | Dark |
|---|---|
| ![](screenshots/weather.webp) | ![](screenshots/weather-dark.webp) |

## Tasks

A **Tasks** card on Home for your Home Assistant to-do lists (Local To-do, Google Tasks, Todoist, CalDAV…). It shows only the lists you choose: open **Settings → Home screen cards** and tap **Choose lists** next to *Tasks* (or **Settings → Home and household → Task lists**). Without a chosen list the card stays hidden. The card counts open tasks and names the ones that are overdue or due today. Tap it to add, tick off and clear tasks. Tasks with a due date come first, sorted by date, with *Today*, *Tomorrow* or the date next to them, and overdue ones in red. Shopping lists keep their own **Shopping** card.

## Calendar

Upcoming events from your Home Assistant calendars (Google, CalDAV, local…) for the next 14 days, grouped by day: all-day and multi-day events, time and place, a colour per calendar and a *now* marker. Today's next event also appears on the Home screen. **Coming days below the month** in the calendar settings adds a list of events for the next 3, 7 or 14 days under the month view, each with the number of days left. For a list of the next events on Home, turn on **Calendar** under **Settings → Home screen cards** (or add `calendar` to the YAML `overview` list); it uses the same calendars as the tab (**Settings → Home → Calendars → Choose calendars**). Every `calendar.*` entity is used automatically (except the bin schedule) — or pick them with `calendar`.

**Kids and stars (beta).** An optional third view with today's tasks, stars and rewards for each child. Install the free [TaskMate](https://github.com/tempus2016/taskmate) integration from HACS and add kids, tasks and rewards there, then turn the view on in **Settings → Calendars → Kids and stars**. A child taps **Done**, a parent taps **Approve**. Sign a shared tablet in to a regular account, because administrators can approve.

## Energy, Security, Bins

**Security actions.** Open **Security → Customise → Add action** to select a Home Assistant `input_button` or `button`. If Security is unavailable, start with **Settings → Devices → Security**. In Customise, use **Edit** to set a display name, choose an icon, or require a second press. Use the tile arrows to reorder actions. **Start** sends a single press request to Home Assistant. The tile does not report the resulting device state.

**Energy** — power now, electricity, gas and water, price, per-device usage, and an energy flow diagram with solar generation, grid, battery and EV when the relevant data is available. The **Self-sufficiency today** tile shows how much of today's electricity did not come from the grid. **Security** — alarm mode, windows, leaks, CO, motion, cameras and sensor batteries (low ones in red). **Bins** — collections from [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule) with drawn bins in their colours, what goes out next and when.

**How Aura works out the Energy tab.** Live power comes from the power sensors of the Home Assistant Energy dashboard. Sensors you choose in **Settings → Energy sensors** come first.
- **Home = grid + solar + battery**, unless you choose your own home usage sensor. If one of these readings is missing, Aura shows “—” instead of guessing.
- **Grid:** plus is import, minus is export. **Battery:** plus is discharging, minus is charging. If your sensor counts the other way, tap **⇅** next to it.
- **Two separate sensors** (import and export, or charging and discharging): use **Separate sensors: import and export**. Aura works out the difference.
- **The same battery, solar or grid shows twice:** tap **Don’t count** next to the sensor from the Energy dashboard.
- Below 5 W the drawing stops moving, but the number stays.

| Energy | Security | Bins |
|---|---|---|
| ![](screenshots/energy.webp) | ![](screenshots/security.webp) | ![](screenshots/bins.webp) |

## Formula 1

From [F1 Sensor](https://github.com/Nicxe/f1_sensor): race countdown, the weekend schedule in your time zone, last race podium, driver and constructor standings, circuit facts with a crisp line drawing of the track, and race weather. During a session there is a **live mode**: track status in the flag colour, laps, positions and race control messages. No-spoiler mode is respected.

![Formula 1](screenshots/f1.webp)

## Football

Data from **[Team Tracker](https://github.com/vasqued2/ha-teamtracker)** (ESPN), **[Soccer Live](https://github.com/rononline/soccerlive)** (ESPN / API-Football) or **[Football Hub](https://github.com/Adya84/ha-football-hub)** (FotMob / API-Football), all free in Marketplace (formerly HACS): the next match with a countdown and a stadium drawing, the **live score** with the minute, the last result and **form** (W/D/L), plus the **league table** around your favourite team and upcoming **fixtures** (automatically from Soccer Live, Football Hub, or any entity set in `football`). Teams get Aura shields with initials and colours; logos from the integration are optional.

How to start: install **Team Tracker** and add your team in **Settings → Sport → Add team** in Aura (HA administrator; Aura runs the Team Tracker setup for you) — or install **Soccer Live** or **Football Hub** (also great for domestic leagues not on ESPN, such as the Polish Ekstraklasa) and add your favourite club in Home Assistant; the **Football** tab appears automatically with zero YAML and without duplicating teams tracked in more than one integration. In **Settings → Sport** you choose F1, football, both or none, your favourite team, **spoiler-free mode** and badges. An optional match tile can show in "Now" on Home.

**Other sports.** Team Tracker also covers American football (NFL), basketball (NBA), ice hockey (NHL), baseball (MLB), volleyball, tennis, golf, MMA and more. Every sport shows the game, the live score, form and record; live details follow the sport (NFL: down and possession, MLB: outs, balls and strikes, bases). With several teams the tab shows them all at the top, live games first, and the Home tile follows the next game. In **Settings → Sport** each sport can be switched off on a device. Sensors with the same fields as Team Tracker (for example the NFL integration) are found by themselves; other integrations can be mapped in `sport`.

![Football](screenshots/football.webp)

## People

The header shows *At home 2/6* with an *At home: …* chip (only when someone is home) and a dimmed *Away: …* chip; long lists are shortened (*Anna, Ben +4*). One card per person: name, profile picture, zone badge, the **phone battery** (with a charging hint, red when low) and right below it **where the person is**: the HA zone name (Home, Work, School…) with the address underneath, or outside zones the postcode and town with the street underneath. Tapping it opens the person with the map. All data comes from the Home Assistant Companion app. Optional **health readings** per person, such as heart rate, SpO₂ or steps, appear only when you list them. Everything is detected automatically: Aura follows the `device_trackers` of each `person.*`, finds the phone in the device registry and uses its `battery_level`, `battery_state` and `geocoded_location` sensors (without the registry it tries `sensor.<tracker>_battery_level` etc., and falls back to the tracker's `battery_level` attribute). The tab only appears when Home Assistant has people or pets. Hide it with `hidden_tabs: [persons]` or `persons: false`.

**The address is off by default**, because guests can see a wall tablet. Turn it on in Settings → Home → People → *Address on the People tab*, or with `persons_address: true`. A person listed in YAML with its own `location` always shows it.

In the Companion app, enable the **Battery level**, **Battery state** and **Geocoded location** sensors (App settings → Companion app → Manage sensors).

```yaml
persons:                       # optional, the default is every person.* (or the `people` list)
  - entity: person.anna
    name: Mum                  # optional, default: name from HA
    battery: sensor.pixel_8_battery_level         # optional; false hides the row
    battery_state: sensor.pixel_8_battery_state   # optional, for the charging hint
    location: sensor.pixel_8_geocoded_location    # optional; false hides the row
    health:                    # optional, shown only when listed
      - entity: sensor.pixel_8_heart_rate
        name: Heart rate
      - entity: sensor.pixel_8_oxygen_saturation
        name: SpO₂
        icon: mdi:water-percent   # an Aura glyph (heart, steps, water, moon, fire…) or any mdi: icon
      - entity: sensor.pixel_8_daily_steps
        name: Steps
        unit: steps               # optional, overrides the sensor's unit
  - person.ben                  # short form: everything detected
```

**Pets** appear below the people, in their own *Pets* section, when Home Assistant has a pet tracker: a GPS collar tracker (Tractive, Weenect) or a pet flap (Sure Petcare). Each pet card shows where the pet is and since when (*Away since 14:20*, *Outside since 14:20* with a flap), the tracker battery (red with a reminder to charge or change it from 20 %) and *Show on map*, which opens the tracker with the map. Without a pet tracker nothing changes. Any other tracker, a `person.*` created for the pet, or a presence sensor can be chosen in Settings → Home → People → *Pets*; there you can also hide the section. A person chosen as a pet does not count as a household member.

```yaml
pets:                          # optional; default: pet trackers found in HA. pets: false turns it off
  - entity: device_tracker.minka_tracker
    name: Minka                # optional, default: name from HA without "Tracker"
    picture: /local/minka.jpg  # optional
    battery: false             # optional: a battery sensor, or false to hide the row
  - binary_sensor.felix        # short form, e.g. a pet flap
```

![People](screenshots/persons.webp)

## Media

A dedicated Media tab with a player dialog for supported speakers, soundbars, radios and receivers. See artwork and playback progress, seek, adjust volume or mute, and control shuffle and repeat when supported by the player. Controls adapt to the capabilities reported by Home Assistant. In a room, tapping the name of a player opens the same window.

**Browse and play.** Open a device on **Media** and select **Media library**. Use **Player** to switch devices while browsing. Aura discovers compatible players from Home Assistant. If available, open a folder, search for a title, artist, album, playlist, station or podcast, and choose **Play**. Search results of several kinds are listed under headings such as **Albums** and **Tracks**. The media source and player determine the categories, search results and formats. A player with queue support also offers **Play next** and **Add to queue**. A player without library support can still use its usual controls. Covers and logos are shown when Home Assistant supplies them. A symbol stays in place of a picture the page cannot load safely, for example an `http` address while Home Assistant is open over `https`, and for logos from the public radio directory. Choose their size, or hide them, in **Settings → This screen → Media covers**. The choice also applies to the picture in the player; each device remembers its own choice.

**Music Assistant.** With the official Home Assistant integration, the matching speaker can also expose **Favourites** and **Queue**. Favourites come from that speaker's Music Assistant library. To see the favourites of your own Music Assistant account, enter its username in **Settings → Devices → Music Assistant account** (saved to your Home Assistant account; the field is shown when the integration supports it). Where the integration exposes the favourite button, you can add the currently playing track. The queue shows the current item and the entries supplied by Home Assistant. Some versions supply only the current and next items. Use **Refresh** to pick up changes from another controller. If **Play** appears beside a queue entry, it jumps to that entry in the existing queue.

Set up and authenticate media sources or Music Assistant in Home Assistant. Aura uses the signed-in Home Assistant account and its permissions. A player marked read-only in Aura can show media data where Home Assistant permits it, with playback and other write controls hidden. The list can be empty, or a request can fail if a source is unavailable. Setup in Aura needs no YAML, scripts or separate credentials. Library contents, search terms and the selected player are kept only while the dialog is open.

## Custom tabs

Create up to five personal tabs in **Settings → Menu tabs → Add tab**. Choose a name, icon and optional header picture, then add and arrange entity tiles through Customise. Use them for a garden, workshop, favourite devices or any other collection of entities. Custom tabs are saved to your Home Assistant account. See [Change devices without YAML](customise.md) for details.

**Duplicate a tab.** In **Settings → Menu tabs**, choose the two overlapping squares beside Edit, enter a name and save. The copy opens in Customise. It has an independent layout and points to the same devices, so a command from either tab affects the same device. You need one free tab slot.

**Upcoming events and Tasks.** On a custom tab, choose **Customise → Add tile**, select either tile and pick up to ten calendars or task lists. Each tile has its own selection. The events tile shows the next four events. Opening Tasks limits changes to the chosen lists. Removing a tile leaves the source data in Home Assistant intact.

**History and statistics.** Open **Customise → Add tile → History and statistics**. Pick a numeric entity, optionally give it a title and select 1, 3, 6, 12 or 24 hours, 7 days or 30 days. Measurements appear as a line of mean values. For sensors with the Home Assistant state class `total` or `total_increasing`, bars show the change recorded by Home Assistant. Each point covers one completed hour or, for longer ranges, a 24-hour interval. Tap a point or bar, rest the mouse on it, or use the arrow keys to see its value and exact period. Missing intervals leave gaps. On 7 and 30 days a mean uses the hours that exist, and a bar with missing hours is paler and says **Incomplete day**. Measurements can use Recorder history when statistics are unavailable. Bars require Recorder statistics.

**Live charts.** For 1 to 24 hours choose **A reading every** 5, 15, 30 or 60 minutes. It is good for following a roast, solar power or car charging. **Current, incomplete interval** also shows what is happening now: it is lighter and refreshes every minute. The data comes from the Home Assistant Recorder, and a new measurement shows a line after a few minutes.

## Settings

Theme (light, dark, automatic — light from sunrise, dark after sunset), **language** (one list: same as Home Assistant, Polski, English, Deutsch, Română, Nederlands, Français, Čeština, Svenska, Italiano, Ελληνικά, Dansk, ไทย, Slovenčina, Русский, Português, Español, Magyar, Українська), **animations** (always, stop after 2 min without touch, off), **show / hide tabs** (remembered on each device, like the theme; set `hidden_tabs` for a default everywhere), a **ready-made configuration** to copy, a **settings backup** (copy to clipboard or save as a `.json` file, restore from text or file; Home Assistant backups include these settings too), and a link to Home Assistant settings.

![Settings](screenshots/settings.webp)
