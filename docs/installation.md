# Installation details

[← Back to the README](../README.md)

The short steps are in the [README](../README.md#installation). This page has the rest: manual installation, languages and updates.

## Marketplace and HACS

Marketplace and HACS add the dashboard resource for you and tell you about new versions. If you manage dashboard resources in YAML, add the resource line the install window shows. Installed Aura with HACS before? After you update Home Assistant to 2026.11, Marketplace takes it over with its resource, so there is nothing to reinstall. Added it earlier as a custom repository? You can remove that entry, because Aura domu is in the default list. More: [Marketplace in the Home Assistant docs](https://www.home-assistant.io/integrations/marketplace/).

Marketplace and HACS install the header illustrations alongside the module. Aura loads them when the relevant tab is visible. The Inter Tight font comes with the release too, so Aura does not contact Google Fonts.

## Manual installation

1. Download `aura-domu.js` from the [latest release](https://github.com/krystianokris/aura-domu/releases/latest) to `/config/www/aura-domu.js`.
2. **Settings → Dashboards → ⋮ → Resources → Add resource**: `/local/aura-domu.js?v=0.45.0`, type **JavaScript module**.
3. For the built-in header illustrations, download all `header-*.webp` assets from the same release into `/config/www/img/`. The module also works on its own and shows a placeholder in place of each missing header illustration.
4. For the Inter Tight font, download all `font-*` assets from the same release into `/config/www/fonts/`. Without them Aura uses your device’s system font.
5. Change `?v=` after every update — browsers cache `/local` files for up to 31 days.

Then [add the dashboard](../README.md#installation).

## Languages

Open **Settings → Menu and appearance → Language** to choose an installed language. Automatic mode follows your Home Assistant language. The selected language is saved with your Aura account settings. Open **Manage more languages** to install a language for offline use or remove it from this browser. Removing the active language switches to Automatic if its language is still installed, or to English otherwise.

Marketplace and HACS install the language files from the release alongside `aura-domu.js`. For a manual installation, the JavaScript file alone includes English and Polish. To use other languages, copy the matching release’s `dist/i18n/` directory and `dist/languages.json` next to the module. If Aura cannot load the selected language, it shows English and a notice under **Settings → Menu and appearance → Language**.

## Updates

**Your settings survive updates.** Aura settings (saved to your HA account or this screen) and your dashboard YAML stay. Keep customisations in YAML or Settings.

With Marketplace (formerly HACS), update Aura Domu there and refresh the dashboard. For a manual installation replace the module file and update its resource URL to `/local/aura-domu.js?v=0.45.0`. If you installed the header illustrations, copy the assets from the new release into `/config/www/img/`. Do the same with the `font-*` files and `/config/www/fonts/`. Keep the existing dashboard YAML and browser settings.
