<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <img src="docs/logo-light.png" alt="Aura domu logo" width="120" height="120">
  </picture>
</p>

<h1 align="center">Aura domu</h1>

<h3 align="center">Your smart home. Beautifully connected.</h3>

<p align="center">A ready-to-use, full-screen dashboard for Home Assistant.<br>It finds your rooms and devices by itself. You change the rest with a few taps.</p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="https://img.shields.io/badge/Explore_the_live_demo-176B87?style=for-the-badge" alt="Explore the live demo"></a>
  <a href="#installation"><img src="https://img.shields.io/badge/Get_started-41BDF5?style=for-the-badge" alt="Get started"></a>
</p>

<p align="center">
  <a href="https://github.com/krystianokris/aura-domu/releases"><img alt="Release" src="https://img.shields.io/github/v/release/krystianokris/aura-domu?style=flat-square"></a>
  <a href="https://www.home-assistant.io/integrations/marketplace/"><img alt="Marketplace (formerly HACS)" src="https://img.shields.io/badge/Marketplace%20(formerly%20HACS)-Default-41BDF5?style=flat-square"></a>
  <img alt="License" src="https://img.shields.io/github/license/krystianokris/aura-domu?style=flat-square">
  <a href="https://buymeacoffee.com/krystianokris"><img alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-support-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=black"></a>
</p>

<p align="center"><b>English</b> · <a href="README.pl.md">Polski</a> · <a href="https://krystianokris.github.io/aura-domu/demo/">Live demo</a></p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="docs/screenshots/home.webp" alt="Aura domu home dashboard with room controls, weather and energy overview" width="100%"></a>
</p>

<p align="center"><em>Explore the interactive demo — no installation or Home Assistant connection required.</em></p>

## Installation

**You need:** Home Assistant and an administrator account. It takes about 5 minutes.

### 1. Install Aura

- **Home Assistant 2026.11 or newer:** open **Settings → Marketplace**, search for **Aura domu**, open it and tap **Install**.
- **Older Home Assistant:** open **HACS**, search for **Aura domu**, open it and tap **Download**.

Marketplace is the new name of HACS. No HACS and an older Home Assistant? See [manual installation](https://krystianokris.github.io/aura-domu/help/?p=installation#manual-installation).

### 2. Refresh the browser

Press **Ctrl + Shift + R** (on a Mac: **Cmd + Shift + R**).

### 3. Add the dashboard

Aura needs its own dashboard. You do this only once.

1. Open **Settings → Dashboards → Add dashboard → New dashboard from scratch**. Type a title, for example *Aura*, and tap **Create**.
2. Open the new dashboard from the sidebar and tap **Edit dashboard** (the pencil in the top right corner).
3. Tap **⋮** in the top right corner, then **Raw configuration editor**.
4. Delete everything there, paste this and tap **Save**:

```yaml
views:
  - title: Home
    path: dom
    type: panel
    cards:
      - type: custom:aura-domu
```

5. Close the editor and tap **Done**. Aura is on the screen.

This is the only code you need to paste.

### 4. Put your devices in rooms

Aura takes rooms from Home Assistant **areas**. If a room or a device is missing, open **Settings → Areas** in Home Assistant and add the device to its room.

That's all. Tap the gear in Aura to choose the look, tabs and devices.

## Something is not working?

| Problem | What to do |
|---|---|
| **"Custom element doesn't exist: aura-domu"** | The browser still has an old copy. Press **Ctrl + Shift + R**. |
| **It works in the browser, but not in the phone app** | Clear the app's copy. **Android:** Settings → Companion app → Troubleshooting → **Reset frontend cache**. **iPhone/iPad:** App configuration → Debugging → **Reset frontend cache**. Then close the app completely and open it again. |
| **A room or device is missing** | Add the device to an area in Home Assistant: **Settings → Areas**. |
| **A device is in the wrong place** | In Aura open **Settings → Devices in Aura** and change its name, type or room, or hide it. |
| **A tab is missing** | Tabs without data hide themselves. Also check **Settings → Menu tabs** in Aura. |

Still stuck? [Ask or report a problem](../../issues/new/choose). Please add your Aura and Home Assistant versions, and never post passwords or tokens.

## What you get

| Dark mode | Phone |
|:---:|:---:|
| <img src="docs/screenshots/home-dark.webp" alt="Dark theme dashboard" width="100%"> | <img src="docs/screenshots/mobile.webp" alt="Dashboard on a phone" width="230"> |

- **Home:** clock, weather, important notices, lights, heating, energy and rooms on one screen.
- **Rooms:** lights, climate, media, blinds, sensors and appliances of each room.
- **Climate and heating:** thermostats, air conditioners, boiler, heat pump and radiators.
- **Energy:** live power, solar, battery, grid, EV and costs.
- **Security:** alarm, cameras, doors, windows, leaks and locks. Opening a gate, a door or a lock needs a second tap.
- **Everyday life:** calendar, tasks, shopping, bins, people, pets, media, Formula 1 and football.
- **Your own tabs:** up to five, with your own tiles, icons and pictures.
- **Every screen:** phone, computer and wall tablet, light and dark theme, full screen and a screensaver.
- **19 languages.** Aura follows the language of your Home Assistant profile.

| Rooms | Energy | Weather |
|---|---|---|
| ![Rooms tab](docs/screenshots/rooms.webp) | ![Energy tab](docs/screenshots/energy.webp) | ![Weather tab](docs/screenshots/weather.webp) |

Aura only controls what you tap. It never edits your dashboard configuration. It is a **beta**, so new features arrive often.

## More help

| Page | What is inside |
|---|---|
| Illustrated guides ([English](docs/GUIDES.md) · [Deutsch](docs/GUIDES.de.md)) | Edit a page and open a camera in full screen |
| [Screenshots](https://krystianokris.github.io/aura-domu/help/?p=gallery) | Every tab in pictures |
| [What each tab does](https://krystianokris.github.io/aura-domu/help/?p=features) | Every tab in detail |
| [Change Aura without YAML](https://krystianokris.github.io/aura-domu/help/?p=customise) | Move, rename and hide devices, own tabs, virtual devices |
| [Full screen and wall tablets](https://krystianokris.github.io/aura-domu/help/?p=full-screen) | Hide the Home Assistant menu, screensaver |
| [Installation details](https://krystianokris.github.io/aura-domu/help/?p=installation) | Manual installation, languages, updates |
| [YAML and all options](https://krystianokris.github.io/aura-domu/help/?p=configuration) | For advanced users |

If you like Aura, [give the project a star](https://github.com/krystianokris/aura-domu). It helps others find it.

## 💛 Special thanks
A big thank you to the people who help make Aura domu better:

- **Sebastian Plesch** ([@phx2k5](https://github.com/phx2k5)): co-developer of Aura domu. He builds new features and fixes through pull requests on GitHub, completes the translations, and turns ideas and feedback from users into real improvements.
- **[@deku-m](https://github.com/deku-m)**: for finding bugs, proposing improvements, and contributing fixes and new features through pull requests on GitHub.
- **Michael Dias**: for testing Aura domu, finding bugs, and sharing detailed feedback and great ideas.
- **Leszek Koźmiński**: for suggestions, tips and ideas that made Aura domu better.

## Support the project

<p align="center"><a href="https://buymeacoffee.com/krystianokris"><img alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" height="40"></a><br><sub>Aura domu is free, and all features are available to everyone. If you enjoy it, you can buy me a coffee. It's completely optional. Ideas, bug reports and translations help just as much. Thank you!</sub></p>

## License
[MIT](LICENSE)
