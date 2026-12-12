# Drone DB

Betaflight PID, rates and filter sheets for your drones. Set the values, take a screenshot and send it, so whoever applies them can't get them wrong. Load a blackbox log or a CLI diff to show **before → after**, keep a sheet for each drone and export a CLI diff.

Made by **IMFPV**.

## Download

Get the app for Mac, Windows or Linux from the **[Releases](../../releases)** page.

- **Mac**: unzip, move *Drone Tune Book* to Applications. The app is not signed: the first time, right-click it and choose *Open*, or run `xattr -cr "/Applications/Drone Tune Book.app"` in Terminal.
- **Windows**: unzip and run `Drone Tune Book.exe`. SmartScreen may warn about an unknown publisher: *More info → Run anyway*.
- **Linux**: extract and run `./"Drone Tune Book"`.

## What it does

- Every Betaflight version from 4.0 to the latest: each one shows its own settings, names, defaults and ranges, and the simplified tuning sliders (4.3 and later) are computed exactly like that firmware.
- A hangar of your drones with a logbook for each one: tune changes, imported logs, part swaps, notes and repairs.
- One-click screenshot of the current tab or of all tabs.
- Import the setup from a blackbox log header or a CLI `diff`: changed values show the old value and the old slider position.
- Drone details (frame, electronics, receiver, motor size and KV, weight, props, battery, video, notes, photo) saved on your computer.
- Export a Betaflight-style CLI diff (`.txt`) or copy the CLI commands.

## Build from source

Web page (single HTML file):

```
cd web
python3 build.py        # writes web/index.html
```

Desktop app (Electron):

```
cd desktop
npm install
python3 mkapp.py        # copies web/index.html into desktop/app with local fonts
npx electron-packager . "Drone Tune Book" --platform=darwin --arch=arm64 --icon=icon --out=out
# other targets: --platform=darwin --arch=x64 | --platform=win32 --arch=x64 | --platform=linux --arch=x64
```

## Betaflight versions

Each supported version is a data file in [`versions/`](versions/), generated from the firmware itself: the script builds the Betaflight simulator (SITL), reads every CLI setting with its default, range and allowed values, fills the few the simulator doesn't compile from the source code, and checks the slider math against the firmware. The desktop app downloads new version files from this repository by itself.

To add a new Betaflight release:

```
tools/betaflight-versions/add-version.sh 2027.6.1
```

## License

Drone Tune Book is free software under the **GNU General Public License v3.0 or later**: see [LICENSE](LICENSE).

Credits:

- **Betaflight** firmware: the simplified tuning slider formulas, default values and ranges are derived from its source code (GPL-3.0-or-later).
- **Betaflight Configurator**: field labels and translations come from its language files (GPL-3.0).
- **Inter** font by the Inter Project Authors, SIL Open Font License 1.1 (`desktop/app/fonts/OFL-Inter.txt`).
- Desktop app built with **Electron** (MIT).

Drone Tune Book is an independent tool. It is not affiliated with, endorsed by or supported by the Betaflight project; the Betaflight name is only used to say which firmware versions it works with. The IMFPV name and logo belong to IMFPV and are not covered by the GPL.

Always check the values on your own drone before flying. Use at your own risk.
