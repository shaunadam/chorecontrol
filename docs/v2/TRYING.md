# Trying 2.0 on your Home Assistant

This is an early version. Setup, points, approvals, to-do lists, sensors and actions work.
ChoreControl's own screens (the wall, and Today for parents) come in phase 3.

Needs Home Assistant 2026.10 or newer.

## Install

1. Make a Home Assistant backup.
2. If 1.x is installed, delete ChoreControl in **Settings > Devices & services**, then uninstall the add-on. 2.0 can't be added while 1.x is still listed, and it doesn't read anything from it.
3. Delete `/config/custom_components/chorecontrol`, then copy this repository's `custom_components/chorecontrol` folder there.
4. Restart Home Assistant.
5. **Settings > Devices & services > Add integration > ChoreControl.** Enter your name, your kids' names, and choose the `kids` login as a shared screen.

Each kid starts at zero. Enter their current points with the **Adjust points** action, or give a starting balance when adding a kid later.

## Try it

In **Developer tools > Actions**, search for ChoreControl:

1. **Create a chore**: a name and points are enough. It repeats every day for every kid unless you say otherwise.
2. Sign in as `kids`, open **To-do lists**, pick a kid, and tick it.
3. Back as yourself, run **Approve chores** with nothing filled in. The kid's points go up.
4. **Create a reward**, then **Ask for a reward** and **Approve rewards**.
5. **Undo** with nothing filled in takes back the last thing you did.

As `kids`, try approving something. It should be refused.

Shared chores are in the "Up for grabs" list. Ticking one there only works for a kid with their own login. On the shared login, use the **Mark done** action and say who did it. The wall screen will ask.

## Change the family

**Settings > Devices & services > ChoreControl**, then the gear. Add or remove people, link logins, and choose shared screens.

## Start again

Remove the integration and delete `/config/chorecontrol.db`. If you leave the file, adding the integration again picks up where you left off.
