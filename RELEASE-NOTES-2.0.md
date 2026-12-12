# Drone DB 2.0

Drone Tune Book is now **Drone DB**: a home for your FPV drones, their tunes, logs and backups.

## New
- **Hangar and logbook**: every drone has its own page with a timeline of tune changes, blackbox logs, FC backups, part swaps, notes and repairs, with photos.
- **Every Betaflight from 4.0 to 2026.12**, each with its own settings, names, defaults and ranges, checked against the Betaflight simulator. New versions can be added from GitHub with *Update list*, without reinstalling.
- **FC backups**: paste or load a `diff all`; download it, load its tune, compare two backups line by line.
- **Upgrade Betaflight**: what is renamed, gone, new or reset when moving to another version (including the D Min → D Max swap of 2025.12), plus the CLI for the new version.
- **Compare** two tunes, tune versions, backups or drones.
- **QR label** with the tune or the drone details, saved as an image.
- **Brand menus** for motors, props, FC/ESC, frame, receiver, battery and video; brands you type are remembered.
- **Pro mode**: one hangar per client, work history and a work report.
- Autosave, tune versions, collapsible cards, settings menu.

## Install
- **Mac**: unzip, move *Drone DB* to Applications. The app is not signed: the first time right-click → *Open*, or run `xattr -cr "/Applications/Drone DB.app"` in Terminal.
- **Windows**: unzip and run `Drone DB.exe` (SmartScreen: *More info → Run anyway*).
- **Linux**: extract and run `./"Drone DB"`.

Your drones saved with 1.x carry over: the desktop app keeps using the same data folder.

Free software under GPL-3.0-or-later.
