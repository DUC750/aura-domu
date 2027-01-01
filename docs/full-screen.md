# Full screen and wall tablets

[← Back to the README](../README.md)

Hide the Home Assistant menu and use a screensaver.

No HA header or sidebar, as in the screenshots. The simplest way: **Settings → Full screen → On** on the tablet (remembered on that device) or `kiosk: true` in the card configuration (for every screen). No add-on needed. The header and sidebar are hidden only on the Aura dashboard; they stay visible in dashboard edit mode and with `?disable_km` in the address. **Show HA menu** in Settings brings the menu back.

For a wall tablet there is also a **screensaver** (Settings → Menu and appearance → Screen saver and animations or `screensaver: 300`). Choose from five styles: **Orb and rings**, **Station and weather**, **Horizon**, **Minimal** (OLED black) and **Black screen**. It starts after the chosen time without touch. A tap closes it without switching anything underneath; the doorbell and alarms close it too. The text moves slightly every minute to avoid screen burn-in.

**Home camera streams on wall tablets.** Aura stops live streams on Home when its own screensaver starts or when the browser reports that the page is hidden. If Fully Kiosk Browser only dims the screen and the page stays visible, the streams keep running. For an inactivity timeout on that tablet, set a delay in Aura's screensaver settings and choose **Black screen** if you prefer a plain display. Aura has no separate inactivity timeout just for camera streams.

You can still use the [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) add-on instead — then add at the top of the dashboard YAML:
```yaml
kiosk_mode:
  kiosk: true
```
HA settings are then reached from the card's **Settings** tab. To edit the dashboard, add `?disable_km&edit=1` to the URL or use the **Edit dashboard** button in Settings. **Show HA menu** brings back the HA sidebar.
