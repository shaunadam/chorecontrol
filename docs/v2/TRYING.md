# Trying 2.0 on your Home Assistant

This is an early version. Everything but notifications is here.

Needs Home Assistant 2026.10 or newer.

## Install

1. Make a Home Assistant backup.
2. If 1.x is installed, delete ChoreControl in **Settings > Devices & services**, then uninstall the add-on. 2.0 can't be added while 1.x is still listed, and it doesn't read anything from it.
3. Delete `/config/custom_components/chorecontrol`, then copy this repository's `custom_components/chorecontrol` folder there.
4. Restart Home Assistant. To update from an earlier 2.0, steps 1, 3 and 4 are all you need.
5. **Settings > Devices & services > Add integration > ChoreControl.** Enter your name, your kids' names, and choose the `kids` login as a shared screen.

## Set it up

Open **Chores** in the sidebar. Signed in as yourself, you have four pages:

- **Today**: what needs your answer, then everyone's day. Click a chore to mark it done, skip it, or give it to another kid.
- **Chores**: **New chore** has ideas to start from, and shows the real dates before you save. Edit, pause or delete any chore.
- **Rewards**: what the points are for.
- **Family**: names, colours, logins, points and their history, days off, and which logins are shared screens. Each kid starts at zero. Use **Points** to enter what they already have.

If you only see **Chores** and **Rewards**, your login isn't linked to a parent. Fix that with the gear in **Settings > Devices & services > ChoreControl**.

## Try it

1. Make a chore and a reward.
2. Sign in as `kids` and open **Chores**. Each kid has a column. Mark something done.
3. As yourself, open **Chores** on your phone. It's waiting under **Chores to check**. Approve it, and say thank you. The wall changes at once.
4. On the wall, open **Rewards** to save for something, or ask for it.

When a parent marks a chore done, it's approved straight away. Chores marked done on the wall, or by a kid, wait for you.

Most messages have an **Undo** button. The **Undo** action, with nothing filled in, takes back the last thing you did.

## The wall

Open `/chorecontrol` on your Home Assistant address, signed in as `kids` with "Keep me logged in" ticked. For more room, hide the sidebar in that login's profile. The **Chores** page then has its own menu button.

It starts each new day by itself, returns to the chores after a minute and a half on Rewards, and says so when it loses touch with Home Assistant. It reconnects, and loads new versions, without help.

One limit: if the browser *opens* the page while Home Assistant is still starting, for example after a power cut, Home Assistant answers "404: Not Found" and the page stays there until it's reloaded. If that happens to you, start the browser at Home Assistant's own address and choose Chores from there.

## Start again

Remove the integration and delete `/config/chorecontrol.db`. If you leave the file, adding the integration again picks up where you left off.
