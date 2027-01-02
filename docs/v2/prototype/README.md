# ChoreControl 2.0 prototype

One HTML file with sample data. Nothing here talks to Home Assistant, and nothing in it is production code.

## Try it on the wall

1. Copy `index.html` to `config/www/chorecontrol-prototype.html` in Home Assistant. If you had to create the `www` folder, restart Home Assistant.
2. Point a webpage dashboard at `/local/chorecontrol-prototype.html`.

Anything in `www` can be opened without signing in, so don't put real information in the prototype.

Changes are saved in that browser only. The wall and your phone each have their own copy; in 2.0 they will share one. **Reset** restores the sample data, and **Next day** moves the clock forward.

## What to look for

- Can a kid find and finish a chore without being told how?
- Is the text readable from where they stand, and are the buttons easy to hit with the mouse?
- Do the words make sense: *Can do early*, *Up for grabs*, *Together*, *Almost there*?
- Can you create each of your real chores, and do the dates shown look right?
