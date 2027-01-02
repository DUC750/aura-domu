# YAML configuration and all options

[← Back to the README](../README.md)

You do not need this page for everyday use. It is for people who want to choose every entity themselves.

## What Aura finds by itself

`type: custom:aura-domu` alone shows the whole dashboard. The card builds it from your Home Assistant **areas**:

| What | From |
|---|---|
| **Rooms** | Each area: lights (and switches with "light / lamp / LED" in the name, except outlets and names that point to another device, such as a kettle or a fan), fans, thermostats, media players, **cameras** (with a live snapshot), window and door sensors, leak, motion and CO sensors, air purifiers; room temperature and humidity from a room sensor. Diagnostic and hidden entities are skipped.; robot vacuums, and washers, dryers, dishwashers, coffee machines and ovens that report a status sensor. Detection works in any language: Home Connect, Miele & Co. are recognised by the sensor's translation key or its cycle states (`run`, `finished`…), Polish, English and German device names are understood, and Bosch/Siemens models without a telling name are recognised by their model code. Status text comes translated from Home Assistant, and the end of a programme shows an event (*Dishwasher finished*, *Coffee is ready*…). Appliance cards show door, start time, duration, end time, progress, a programme picker with Start (only when remote start is allowed on the appliance) and Stop/Pause while running; values that are unavailable while idle are hidden. Tested on real hardware with a Siemens dishwasher (Home Connect); washers, dryers, coffee machines, ovens and the Miele, SmartThings and LG ThinQ integrations are covered by tests with realistic entity sets, feedback from real devices is welcome. |
| **Security** | Windows, leaks, CO, motion, cameras and alarm from all areas, plus the batteries of those sensors.; locks, gates and garage doors; household members (`person`). |
| **Heating** | Heating thermostats (air conditioners excluded), one circuit per room, floor heating separately; the main thermostat is recognised by integration (Nest, Ecobee, Tado…). When HA has no heat source (no boiler or heat pump integration, no boiler-controlling thermostat such as Nest or Ecobee, no gas in `energy_page`, no entity named like a boiler or burner), the tab is built without the boiler card (`system: rooms`) whatever the thermostat model, and is hidden by default, because Climate already shows every thermostat; turn it on in Settings → Menu and appearance → Menu tabs. **Settings → Home type** (Automatic / House with boiler / Flat without boiler) overrides the detection. |
| **Weather, Calendar, Bins, F1** | When you have a weather entity, a calendar, Waste Collection Schedule (or your own `bins.schedule`) or F1 Sensor. |

> Assign your devices to areas (**Settings → Areas**) and the rooms build themselves.

**Settings → Ready-made configuration** shows everything the card picked as YAML: **Copy** it and paste it into the dashboard editor (**Edit dashboard → ⋮ → Raw configuration editor**). Then just rename things, add devices (washer, printer, litter box…) and remove what you don't need.

## Your own rooms in YAML

Once you list your own `rooms`, the card shows **only those entities**.

```yaml
type: custom:aura-domu
weather_entity: weather.home
climate_entity: climate.living_room
power_entity: sensor.house_power
scenes: [scene.evening, scene.movie, scene.good_night]
rooms:
  - id: living
    name: Living room
    temperature: sensor.living_temperature
    humidity: sensor.living_humidity
    lights:
      - {entity: light.living_ceiling, name: Ceiling}
      - {entity: switch.living_lamp, name: Lamp}
    climate:
      - {entity: climate.living_room, name: Thermostat}
    media:
      - {entity: media_player.living_tv, name: TV}
    sensors:
      - {entity: binary_sensor.living_window, name: Window, type: window}
```

| Example | Contents |
|---|---|
| [`examples/minimal.yaml`](../examples/minimal.yaml) | Zero-config start |
| [`examples/aura-domu.yaml`](../examples/aura-domu.yaml) | Full dashboard with every tab |
| [`examples/rooms-and-devices.yaml`](../examples/rooms-and-devices.yaml) | Rooms and devices: washer, dryer, 3D printer, litter box, feeder, purifier |
| [`examples/tabs.yaml`](../examples/tabs.yaml) | Heating, Energy, Security, Bins, F1, hidden tabs |
| [`examples/bins.yaml`](../examples/bins.yaml) | Bin collection without an integration (colour, start date, every N days) |
| [`examples/bins-kinds.yaml`](../examples/bins-kinds.yaml) | Own name, colour and icon per waste type |
| [`examples/calendar.yaml`](../examples/calendar.yaml) | Calendar tab: which calendars, names, colours, how many days |

## Card options

| Option | Description |
|---|---|
| `title` | Name in the top-left corner (default "Aura domu"). |
| `name` | Name in the greeting (default: your HA user). |
| `greeting_entity` | A sensor whose state is the whole greeting, for example a template "Good morning, Anna and Ben" for a wall tablet with a technical account. Also in Settings → Home and household. |
| `weather_entity` | Weather entity (default: the first one found). |
| `climate_entity` | Thermostat on the *Climate* tile of the home screen. |
| `power_entity` | House power draw (W or kW). |
| `price_entity`, `price_cheap`, `price_expensive` | Electricity price and the colour thresholds. |
| `scenes` | Scenes under the orb: `scene.x` or `{entity, name, icon}`. |
| `rooms` | Room list (below). Without it: rooms from HA areas. |
| `climate` | Extra thermostats on the Climate tab: `[{entity, name}]`. |
| `heating_page`, `energy_page`, `security_page` | Heating, Energy, Security tabs — see [`examples/tabs.yaml`](../examples/tabs.yaml). |
| `football` | Football tab (Team Tracker, from Marketplace, formerly HACS). `{team: sensor.x, standings: sensor.y, fixtures: sensor.z}`: favourite team, and entities with a league table (`standings` list) and fixtures (`fixtures` list). Without it, Aura finds them by itself. Choose the sport, team, spoilers and badges in **Settings → Sport**. |
| `sport` | Other sports and integrations. `teams`: extra team sensors. `sources`: a sensor from another integration, with `entity`, `sport` (e.g. `hockey`), `attributes` (Aura field: sensor attribute, e.g. `team_name: home`, `opponent_name: guest`, `team_score: home_goals`, `opponent_score: guest_goals`, `date: start`) and `states` (`PRE`/`IN`/`POST`: the sensor's states, e.g. `IN: running`). `profiles`: add or change a sport without new code, e.g. `handball: {name: Handball, live: [{attribute: suspensions, label: Suspensions, format: pair}]}` (`format`: `text`, `pair` = team_X – opponent_X, `side`, `bases`, `pct`). |
| `energy_page.devices` | Your own device list for the Energy tab. Without it, the card shows the devices from the Home Assistant Energy dashboard. Use `[]` to hide them. Gas from the Energy dashboard is used unless you set `gas_today_kwh` or `gas_today_m3`. Each item: `{name, today, power, extra}`; `extra` (an entity or a list of up to 3) adds small readings under the tile, for example the water temperature. Without YAML, tap a device tile and add chips. |
| `energy_page.flow_diagram` | `true` shows the energy flow diagram below the header of the Energy tab, `false` hides it. By default it shows only when the header is small or hidden, because the large header has the same numbers. Without YAML: **Settings → Energy sensors → Energy flow diagram**. |
| `energy_page.flow_devices` | Your own consumers in the energy flow diagram, as separate branches of the home: `[{name: Ohmpilot, power: sensor.ohmpilot_power, icon: mdi:water-boiler}]`. Up to 4 fit in the diagram, more are shown as tiles. Without YAML: **Settings → Energy sensors → Consumers in the diagram**. |
| `energy_page.costs` | Optional `energy_page.costs` object with `price`, `currency`, `grid`, `home`, `cost` and `devices`. Use `costs: false` to disable this section. Grid and home are energy statistic IDs. The cost and device mappings point to cumulative currency statistics, not live prices or power. |
| `energy_page.invert` | Power sensors that count the other way (for example a battery that shows plus while charging). The same as the ⇅ button in **Settings → Energy sensors**, where you can also pick power sensors with no YAML. |
| `energy_page.grid_import_power`, `grid_export_power`, `battery_charge_power`, `battery_discharge_power` | For inverters (for example Growatt) that report grid import and export, or battery charge and discharge, as two positive sensors. Aura works out the difference itself, so no net helper sensors are needed. Lists pair up by position for several grids or batteries. `grid_power` / `battery_power` win when both are set. Also in **Settings → Energy sensors → Separate sensors**, and found by themselves when one inverter has both. If the HA Energy dashboard already has two power sensors for the grid or battery, Aura uses them without any setting. |
| `energy_page.solar_zero_at_night` | Optional list of existing PV power sensor IDs, e.g. `[sensor.inverter_solar_power]`, for inverters that shut down when they stop producing after sunset. While Home Assistant reports `sun.sun` as `below_horizon`, Aura counts a listed sensor in state `unavailable` as 0 W only in the live household power calculation. The grid and any other configured sources must still report their power. The solar reading remains unavailable and daily energy totals are unaffected. |
| `energy_page.forecast` | Solar forecast tile on the Energy tab: today, rest of today, tomorrow and the day after, next to what the panels made so far (from the HA Energy dashboard). Found by itself for **Forecast.Solar**, **Solcast** and **Open-Meteo Solar Forecast** (several Forecast.Solar planes are added up). Your own sensors: `{today, remaining, tomorrow, day_3, power_now, next_hour}` (kWh or W). `forecast: false` hides the tile; each user can also turn it off in **Settings → Solar forecast**. |
| `energy_page.ev` | Cars: `[{name, soc, power, range, charging}]`. Teslas and other cars in HA are found by themselves. Add any of `subtitle, charge_limit, time_to_full, energy_added, plugged_in, state, shift_state, speed, location, locked, sentry, openings {label: entity}, inside_temp, outside_temp, climate_on, tyres {fl, fr, rl, rr}, tyre_unit (bar, psi, kpa), tyre_warnings, odometer, software, update, charger_status, image` and the Energy tab shows a full car card with a picture, charging and driving animations. Your own car picture: **Settings → Energy → Car picture** (a file from the `www` folder, for example `/local/car.png`), or `image` in YAML. Charging statistics (optional, from existing HA sensors; you can also pick them in **Settings → Energy**, which wins over YAML): `charge_energy`, `charge_cost`, `charge_sessions`, `charge_solar`, `charge_grid` and `charge_period` (`daily`, `weekly`, `monthly`, `yearly` or your own label, e.g. `last month`); average cost per kWh is shown only when cost and energy come from the same period. An entry without `soc` (e.g. a shared wallbox) shows only these statistics, labelled as a charger. `card: false` keeps only the small tile; `ev: false` hides cars. |
| `heating_page.boiler_on_power` | With a power sensor as `boiler:` (for example a Shelly 1PM), the boiler counts as heating only above this many watts. Default: 30. `pump_name` gives the `pump:` row your own name. With a `pump:` set, active circuits follow the pump, so an on/off burner does not make them blink. The "Gas today" tile shows only when there is gas (`gas_kwh`, `energy_page.gas_today_kwh`, `energy_page.gas_today_m3` or gas in the HA Energy dashboard). `comfort` / `eco` (default 22/21 and 18/18 °C) are applied to all thermostats on the second tap, so set them to match your existing thermostat presets. |
| `heating_page.pumps`, `rooms[].pump` | Optional. List two distinct pump entities in `pumps` (each with `entity` and an optional `name`) and set `pump` on each room that should follow one of them. A mapped room requires its own pump to be running to show active flow. A missing or unavailable pump does not report flow. Unmapped rooms keep their existing behavior, including the fallback to the burner if the existing top-level `pump` is absent or unavailable in boiler mode. |
| `heating_page.heat_pump` | Optional, off by default. Turns on a heat pump tile on the Heating tab (Settings → Heat pump does the same without YAML). Each key is one row: `status`, `power`, `modulation`, `flow_temp`, `return_temp`, `flow_target`, `hot_water` (`water_heater` or a temperature sensor), `energy_today`, `heat_today`, `cop`, `defrost`, `aux_heater`, `fault`. Two more keys give the state instead of a row: `compressor` (heating or standby) and `dhw_valve` (hot water or home heating). Rows you leave out are filled in only when exactly one sensor of the heat pump fits (by name in several languages, e.g. flow / Vorlauf, return / Rücklauf, defrost / Abtauung, fault / Störung, or the same HA device); otherwise they stay hidden until you pick one in Settings. Without `cop`, Aura shows today's COP from `heat_today` / `energy_today`. Without `boiler:`, the heat pump `power` decides heating / standby (above 50 W, or `boiler_on_power`). With a boiler as well, choose Settings → Heating → Heat pump → **Boiler and heat pump side by side**: each source gets its own card, thermostat and sensors. **Running from** sets the power (W) from which the heat pump counts as running. |
| `heating_page.system` | `boiler` (default for your own `heating_page`): boiler card, circuits and boiler run time. `rooms`: room thermostats only, for a flat or district heating without a boiler in HA. `auto`: decide like the automatic setup. Set here, it wins over Settings → Home type. |
| `heating_page.own_tab` | `true` keeps Heating as a separate tab. By default it is part of the Climate tab when both can be shown. **Settings → Heating** does the same without YAML and wins over this key. |
| `heating_page.hide_tiles` | Tiles to leave out of the Heating tab: any of `modes` (Heating mode), `runtime` (Boiler runtime today), `plan` (Heating plan). Default: all shown. **Settings → Tiles on the Heating tab** hides more tiles per HA account, or shows a tile hidden here again. |
| `heating_page.boiler_control` | `true` adds an on/off button to the boiler tile when `heating_page.boiler` is a `switch` or `input_boolean` (e.g. a relay that drives the boiler). Two taps: the first one arms, the second one switches. Default: `false` (tile stays read-only). **Settings → Tiles on the Heating tab** does the same per HA account and wins over this. |
| `bins` | `{calendar, sensor, types, kinds, schedule, today_until}` — Waste Collection Schedule is detected automatically. `kinds`: own name, colour and icon per waste type (also under **Settings → Waste types**), see [`examples/bins-kinds.yaml`](../examples/bins-kinds.yaml). `today_until: "12:00"`: from that time on, today's collection is done and the next one is shown (default: all day; also under **Settings → Today's collection**). `calendar` can be one calendar or a list (e.g. one calendar per bin colour); also under **Settings → Bin calendars**. **No integration?** Use `schedule`: a list of bins with `color`, `type`, `start` (first collection) and `every` (days) or `weeks`, or one-off `dates` — see [`examples/bins.yaml`](../examples/bins.yaml). Without YAML: a reminder on Home at a time you choose (**Settings → Home → Notices on Home → Bins to put out**) and whether bins or events come first in Calendar (**Settings → Home → Bins**). |
| `f1` | Override F1 Sensor entities, e.g. `{led: automation.f1_flags}`. |
| `calendar` | `{entities, days}` — calendars for the Calendar tab (`entity`, `name`, `color`), default: every `calendar.*` except the bin schedule; `days` 1–60 (default 14); `calendar: false` turns the tab off. **Add event** in this tab adds to any shown calendar that Home Assistant can write to; choose the usual one in **Settings → Home → Calendars → Calendar for new events**. |
| `light_switches` | Switches that control lights but are not recognised automatically (no "light / lamp / LED" in the name, or a lamp on a smart plug), e.g. `[switch.sonoff_1, switch.wall_kitchen]`. They are shown as lights in their area, next to the ones found by name. Each switch must be assigned to an area. With your own `rooms`, add the switch to that room's `lights` instead. |
| `security_page` | Your own Security section (`windows`, `motion`, `leaks`, `co`, `locks`, `cameras`, `alarm`…). Smoke, carbon monoxide, gas and water leaks always show a persistent alarm, even if the sensor is not listed here. Sensors hidden in Home Assistant are not included, unless you list them here. `safety` and `tamper` sensors only show a persistent alarm if you list them here. |
| `security_page.alarm` | One `alarm_control_panel` or a list, for example the sections of a Jablotron (`[alarm_control_panel.house, {entity: alarm_control_panel.garage, name: Garage}]`). With several, the Security tab shows one chip per section, the big text shows the shared state ("Armed 2/3" when they differ) and a triggered section raises the alarm. Without YAML all alarm panels are found. |
| `exclude_lights` | Entities that must never be treated as lights or controlled together with them, e.g. `[switch.kettle_led]`. Takes priority over `light_switches` and room `lights`. |
| `overview` | Which *Now* cards the Home screen shows and in what order, e.g. `[lights, climate, covers, security]`; default `[lights, climate, energy, security, covers]` (cards without data hide themselves). |
| `task_lists` | To-do lists for the **Tasks** card on Home, e.g. `[todo.chores, todo.family]`. Without it (and without a choice in **Settings**) the card is hidden. A choice in Settings wins on that HA account. Add `tasks` to `overview` if you set your own card list. |
| `home_header` | Default for the top of Home: `auto` (default, fits low, wide screens), `full`, `compact` or `hidden`. A choice made in **Settings → Menu and appearance → Menu and Home screen** wins on that device. |
| `scale` | Default size of the whole card in percent: `80`, `90`, `100` (default), `110` or `120`. A choice made in **Settings → Menu and appearance → Menu and Home screen** wins on that device. |
| `covers_bar` | Set to `false` to hide "Open all / 50% / Close all" on the Blinds tab for everyone (on by default). Each person can also hide it with **Buttons for all blinds** in **Customise** on that tab. |
| `room_menu` | Set to `true` to show the quick menu on room tiles (off by default). Tap a small icon, or hold the bulb, to open a round menu for lights, temperature or blinds. For blinds it also opens and closes the slats of a venetian blind and shows the first `switches` entry of a blind (see `covers`), if the room has one such blind. Gates, doors, locks and unrecognised covers are never in this menu. A choice made in **Settings → Menu and appearance → Menu and Home screen** wins on that device. |
| `hidden_tabs` | Hidden tabs: `rooms`, `climate`, `heating`, `covers`, `media`, `weather`, `calendar`, `energy`, `security`, `persons`, `bins`, `f1`, `football`. |
| `confirm_toggles` | Ask before switching (tap again within 5 s): `true` for all lights and switches, or a list of entities, e.g. `[light.hall, switch.heater]`. You can also turn it on for one device in the card: **Customise** → tap the device → **Confirm before switching**. Off by default. For a quick action under the orb, use the lock button in **Settings → Home → Home and household → Quick actions**. |
| `brightness_presets` | Default quick brightness levels for dimmable lights (1–100%, up to 12): a list for every dimmable light, e.g. `[10, 50, 100]`, or levels per light, e.g. `{light.bedroom: [1, 3, 10]}`. Off by default. Levels set in **Customise** win on that HA account; removing all of them there hides the buttons. |
| `media_pins` | Media players pinned to Home by default, for example `[media_player.kitchen_radio]` (up to 3). A choice made on the Media tab wins on that device. |
| `tab_order` | Default order of the tabs, for example `[energy, rooms, climate]`. Tabs you don't list follow in the usual order. Home is always first and Settings last. A choice made in **Settings → Menu tabs** wins on that device. |
| `managed` | Layout set in the card YAML, for example to edit it from a script or a tool: `entities`, `rooms`, `home`, `navigation`, `customTabs`, `security`, `people`, in the same shape as the shared dashboard layout. A section given here wins over the shared layout and what is saved on the device, and cannot be changed in Aura. A section replaces the whole section of every user: if `entities` names one lamp, all names, rooms and hidden devices that users set in Aura are not used while it is there. Nothing is deleted, and they come back when you remove the section. An invalid section is ignored with a warning in the browser console. You do not need this option: everything here can also be set in Aura. Example: `managed: {customTabs: {own1: {name: Car, icon: 'mdi:car', tiles: {add: [lock.car]}}}}`. |
| `notices` | Notices bar on Home. `false` turns it off; `{ha: false, open: false, done: false}` turns off single sources; `open_minutes: 5` sets when an open window or door shows; `updates: true` adds available Home Assistant updates (administrators only, off by default); `done_keep: true` keeps a finished appliance until you dismiss it (otherwise 12 h, also when the sensor shows "finished" only for a few minutes); `entities: [binary_sensor.mailbox, {entity: input_boolean.guests, text: "Guests are here"}]` adds your own; `notices: [sensor.my_notices]` is the short form for own sources only (see [Own notices](#own-notices)). Choices in Settings win. |
| `event_entities` | Custom orb events: `{sensor.x: {to: "done", title: "…", text: "…"}}`. |
| `nav` | Menu layout: `top` (default), `side` (icon rail on the left, from 760 px wide) or `bottom` (tab bar for phones with *More*). Each device can override it in **Settings → Menu**. Without a choice, a phone that opens Aura for the first time gets the bottom bar; other devices get the menu at the top. |
| `nav_bottom` | The four tabs of the bottom bar, e.g. `[home, rooms, heating, energy]`; the rest are under *More*. |
| `air_quality` | `{entities: [...]}` — outdoor air-quality sensors for the Weather tab (see [Air quality](#air-quality)); an item is an entity ID or `{entity, type, name}`, `type`: `aqi`, `pm25`, `pm10`, `pm1`, `nitrogen_dioxide`, `ozone`, `sulphur_dioxide`, `carbon_monoxide`; default: detected from GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap, InPost Air…; `false` turns it off. |
| `kiosk` | `true` = full screen: no Home Assistant header or sidebar while the Aura dashboard is open (off by default). Can be overridden per device in **Settings → Full screen**. `?disable_km` in the address shows the menu. |
| `screensaver` | Seconds without touch before the screensaver starts (10–86400, off by default). Per device: **Settings → Screensaver**. **Return to the start tab** in the same place brings Aura back to that tab after 1, 2, 5 or 10 minutes without a touch (off by default). Which tab that is, and which tab Aura opens with, is **Start page** in **Settings → Menu and Home screen** (Home by default). |
| `screensaver_style` | `clock` (orb and rings, default), `station` (station and weather), `horizon` (horizon), `oled` (minimal OLED black) or `black` (black screen). |
| `home_columns` | Number of columns on the Home screen on wide displays (`auto`, `3`, `4` or `5`; default `auto`). Can be overridden per device in **Settings → Menu and appearance → Menu and Home screen → Home screen columns**. Phones always keep 2 columns. |
| `pollen` | `{entities: [...]}` — pollen for the Weather tab; default: detected from pollen integrations in Home Assistant (DWD Pollenflug, Google Pollen, AccuWeather, Tomorrow.io, Polleninformation.at…). Without them, Settings → Home → Weather → Pollen from the internet (or `{web: true}`) fetches pollen from Open-Meteo for the home location (Europe only, sends the rounded location to Open-Meteo, off by default); `false` turns it off. |
| `idle_animations` | Seconds without touch after which looping animations stop (default `120`; `0` = always animate; `false` = no looping animations). A tap, a doorbell or an alarm wakes them up. Can be overridden per device in **Settings → Animations**. |
| `persons` | The **People** tab: a list of `{entity, name, battery, battery_state, location, health}` (see [People](features.md#people)); every field except `entity` is optional and detected from the Companion app; `false` turns the tab off. Default: the `people` list or every `person.*`. |
| `persons_header` | Top of the People tab: `auto` (default: *At home 2/6* with *At home: …* and a dimmed *Away: …* chip, shortened like *Anna, Ben +4*), `summary` (only the count) or `none` (no picture on top). The gear beside the title still wins on each screen. |
| `persons_address` | `true` shows the street and town on the People cards. Off by default; also in Settings → Home → People. |
| `persons_since` | `true` adds since when a person is in their zone to the People cards (*Away since 08:25*). Off by default. |
| `people` | Household members for the Home chip (*At home 3/4*) and the Security tab; default: every `person.*`; `people: false` hides them. |
| `language` | `en`, `pl`, `de`, `ro`, `nl`, `fr`, `cs`, `sv`, `it`, `el`, `da`, `th`, `sk`, `ru`, `pt`, `es` or `hu`. Default: the language of your HA profile, or `en` if it is not available. A choice made in **Settings → Language** on a device wins over this. |
| `labels` | Optional translations for your own names and descriptions. For example, `labels: {en: {Salon: Living room}}`. Use the exact original text as the key. Missing labels keep the original name. |
| `load_font` | `false` disables the bundled Inter Tight font; Aura then uses the system font. The font is loaded from your Home Assistant, never from Google. |

## Room (`rooms[]`)

| Option | Description |
|---|---|
| `id`, `name`, `subtitle` | Id (URL `#pokoje/id`), name and subtitle. |
| `temperature`, `humidity` | A sensor, a `climate.*` entity (uses `current_temperature`) or `entity#attribute`. |
| `lights` | `{entity, name, type}` — `type: fan` is shown but not counted as a light. The window of a light that is on also has its effects (`effect_list`), if Home Assistant reports any. |
| `sockets` | `{entity, name, power}` — smart plugs: on / off and power use (`power`, or a power sensor of the same device). Without it, Aura adds plugs it finds in the HA area with the same id or name (not ones already listed in `rooms`); `sockets: []` turns this off. |
| `climate` | `{entity, name, note}` — thermostats and air conditioners. |
| `media` | `{entity, name, volume_entity, speaker}` — play / pause and volume. |
| `covers` | `{entity, name, type}` — position and ▲ ■ ▼ as the cover supports them. For a blind, optional `status` (an entity whose state is shown on the tile) and `switches` (`[{entity, name}]`: `switch`, `input_boolean` or `button`, shown in the popup), e.g. for its automatic sun protection. The first `switch` or `input_boolean` is also in the round menu of the room, if only one blind there has these options. Without YAML: **Customise → the blind → Extra status** and **Extra buttons** (up to 4). For the slats of a venetian blind the card uses what Home Assistant reports (`open_tilt_position`, `closed_tilt_positions` and the tilt angles). If your blind is closed at 0 **and** at 100 and horizontal at 50 but reports something else, choose **50%** in **Customise → the blind → The slats are open (level) at**, or add `tilt_range: 180`. Use `type: gate`, `garage` or `door` for an entrance. Use `type: shade` **only** for a blind that the card does not recognise. It never overrides a gate, garage or door class from Home Assistant, or the `locks` list. |
| `floor` | Floor name for grouping on the Rooms tab (zero-config: taken from the HA area's floor). |
| `cameras` | `{entity, name, refresh}` — camera snapshot (refreshed every 30 s by default, or every `refresh` seconds, 5–300; global default in **Settings → Rooms and floors** or `camera_refresh: 10`); tap for the live view. Also in `security_page.cameras` as `entity`. |
| `sensors` | `{entity, name, type, icon}` — `type`: `window`, `leak`, `motion`, `co`, `battery`, `pm`, `aq`. `icon` is any `mdi:` icon, e.g. `mdi:truck-delivery`. Without YAML: **Customise → the device → Icon**. |
| `devices` | `{type, name, status, …}` — `type`: `washer`, `dryer`, `dishwasher`, `coffee`, `oven`, `vacuum`, `mower`, `printer`, `purifier`, `water_heater`, `irrigation`, `pet_feeder`, `litter_box` (`vacuum` takes the `vacuum.*` entity and shows Clean / Pause / Dock as the robot supports them; tapping the name opens a window that also has the suction level and Find robot, if the robot supports them. If the robot can clean by area and its rooms are assigned to areas in Home Assistant (settings of the vacuum entity), the window also has the rooms of the selected map as buttons; they can be hidden under Customise. Optional `bin_full: binary_sensor.…` shows a full-dustbin warning on the card when the sensor is `on`; `mower` takes the `lawn_mower.*` entity and shows Mow / Pause / Dock in the same way); any other entity fields (`remaining`, `progress`, `filter`…) are shown as rows; `switches`, `problems` and buttons (`pause`, `resume`, `stop`, `feed`, `clean`, `power`, `light`). `switches` (`[{entity, name}]`) and the buttons take a `switch`, `light`, `fan`, `input_boolean`, `button`, `input_button`, `scene` or `script`. |

Use `rows` on a device to add readings with an optional `label`. With no label, Aura uses the entity's name. Existing entity fields like `remaining` still work. Enum sensor states use the Home Assistant translation when available and keep their usual display otherwise. A `select` or `input_select` row gets a picker, and a `number` or `input_number` row gets − / + buttons that follow the entity's `min`, `max` and `step`; tap the value to open it in Home Assistant. Devices set to view only show the text.

```yaml
devices:
  - type: washer
    status: sensor.washer
    rows:
      - {entity: sensor.washer_program_phase, label: Program}
      - {entity: sensor.washer_temperature}
```

Known built-in device fields (shown with a translated label or as action buttons):

| Group | Fields |
|---|---|
| Appliances (`washer`, `dryer`, `dishwasher`, `coffee`, `oven`) | `remaining`, `progress`, `end_time`, `start_time`, `duration`, `stage`, `program`, `temperature`, `door`, `water_full` |
| Vacuum, mower & purifier (`vacuum`, `mower`, `purifier`) | `battery`, `bin_full`, `water_full`, `pm25`, `filter` |
| 3D printer (`printer`) | `progress`, `remaining`, `layer`, `total_layers`, `task`, `nozzle`, `nozzle_target`, `bed`, `bed_target` |
| Pets (`pet_feeder`, `litter_box`) | `portions`, `last`, `visits`, `weight`, `uses`, `battery`, `bin_full` |
| Action buttons & lists | `pause`, `resume`, `stop`, `clean`, `feed`, `power`, `light`, `switches`, `problems`, `rows` (`[{entity, label}]`) |

## Own notices

Anything you can put in a template can show up in the notices bar, for example weather warnings or "gate open". Add the sensor with `notices: [sensor.my_notices]` (short form) or in `notices.entities`, or pick it in **Settings → Notices on Home**.

- An `on`/`off` entity (binary sensor, `input_boolean`, switch) shows while it is on.
- A sensor with text shows its state, unless the state is empty, `off`, `none`, `ok` or `0`.
- A sensor with a **list** shows one notice per item. The list is read from the attribute `notices` (also `messages`, `warnings`, `alerts`, `items`), from the attribute you name with `attribute:`, or from a JSON list in the state. An item is a text or `{title, text, severity, icon}`; an item with only `text` is fine too, and `message`/`description` work for the text, `level` for the severity.
- `severity: warning` colours the icon orange, `severity: alert` red and puts the notice first. `icon` is an `mdi:` icon or one of Aura's icons. Both can also be set per entity in YAML.
- The bar sorts itself in three steps, no setup needed: alerts first, then warnings (for example a window left open), then everything else. Binary sensors get their level from their type: smoke, gas, CO, leak are alerts; problem, door, window are warnings.
- × hides a notice on this account until its content changes.

```yaml
template:
  - triggers:
      - trigger: state
        entity_id: [cover.gate, binary_sensor.storm_warning]
      - trigger: homeassistant
        event: start
    variables:
      notices: >
        {% set n = [] %}
        {% if is_state('cover.gate', 'open') %}
          {% set n = n + [{'title': 'Gate open', 'icon': 'mdi:gate-open', 'severity': 'warning'}] %}
        {% endif %}
        {% if is_state('binary_sensor.storm_warning', 'on') %}
          {% set n = n + [{'title': 'Storm warning', 'text': state_attr('binary_sensor.storm_warning', 'headline'), 'severity': 'alert'}] %}
        {% endif %}
        {{ n }}
    sensor:
      - name: My notices
        unique_id: my_notices
        state: "{{ notices | count }}"
        attributes:
          notices: "{{ notices }}"
```

The list is built once in `variables`, so the state (number of notices) and the attribute always match. List the entities your notices depend on under `entity_id`.

```yaml
notices:
  entities:
    - sensor.my_notices
    - {entity: sensor.dwd_warnings, attribute: warnings, severity: warning, icon: mdi:weather-lightning}
```

## Power peak

In **Settings → Energy → Power peak**, select at least one Home Assistant sensor for the average power so far in this interval (`current`) or the projected average at its end (`forecast`). The tile appears under **Energy → Meters**. The forecast takes precedence. If it is unavailable, Aura labels the current average instead. Optionally add the previous interval average (`last`) and the highest interval average this month (`month_max`). HA supplies these calculations. Instantaneous power and cumulative energy are different measurements.

Use W, kW or MW on a `sensor`, `number` or `input_number` entity. Set a positive fixed limit in kW or choose a limit entity, which takes precedence. The warning starts at the selected percentage (5–100%, default 80%). Red means the limit has been exceeded. Missing, unitless or invalid readings show **—**. Negative values retain their sign and have no limit bar. Aura does not calculate tariffs or switch devices.

Set the interval to 1–1440 whole minutes (default 15). The countdown uses the HA clock from midnight, restarting each day (UTC if HA supplies no zone). For shifted intervals, continuous cycles across midnight or clock changes, select a timestamp sensor for **Interval end**. Supply the actual next end in ISO 8601 with an offset or Z. An expired, unavailable or more distant end than one interval shows **—**. The display rounds up to minutes and refreshes on the existing ten-second clock while active.

Optional YAML example (omit unused entries). A numeric `limit` such as `10` means kW. `warn_at` is a fraction. Each saved setting overrides its YAML counterpart. Clear it to restore the default. `peak: false` disables the tile even with saved settings.

```yaml
energy_page:
  peak:
    current: sensor.interval_average
    forecast: sensor.interval_forecast
    last: sensor.previous_average
    month_max: sensor.monthly_peak
    limit: input_number.power_limit
    warn_at: 0.8
    interval: 15
    interval_end: sensor.interval_end
```

## Energy costs

**Daily meters (no YAML).** In **Settings → Energy → Daily meters** pick the sensors for the *Electricity today* and *Gas today* tiles on the Energy tab: electricity used today, its cost and standing charge, gas used today (kWh or m³), its cost, rate and standing charge (for example from Octopus Energy). This works without the HA Energy dashboard. The same keys in YAML `energy_page` (`el_today`, `el_cost`, `el_standing`, `gas_today_kwh`, `gas_today_m3`, `gas_cost`, `gas_rate`, `gas_standing`) still work; a choice in Settings wins on that HA account.

Open **Energy → Energy cost settings** to enter a fixed price per kWh, choose the currency and optionally provide IDs for grid import, total home consumption or cumulative electricity cost. Existing HA Energy grid sources are used automatically. Supported HA-generated cost statistics and explicit cost statistics take precedence over estimates. The current price of a dynamic tariff, such as Octopus Agile, is displayed where available without being applied to historical usage.

The section shows today's and month-to-date readings. The average divides the month's recorded or estimated import cost by elapsed calendar days including today. This is an import-cost summary, excluding export credits and separately recorded standing charges. A fixed estimate assumes the selected price was valid throughout the period. Device costs appear separately when a cumulative monetary statistic is available. Missing readings and incompatible currencies show a dash.

## Air quality

The Weather tab finds an air-quality station by itself: GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap, InPost Air and others. With several stations it takes the one with the most working sensors. The overall index can be a number (AQI, CAQI) or text — the Polish or the European index, in any letter case.
