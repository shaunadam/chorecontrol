# Automations to copy

Each of these is tested. Paste one into **Settings > Automations > Create automation > Edit in YAML**, then change the names: `emma` is a kid's name, and the lights, switches and speakers are yours.

What you can use:

- **Per kid:** `binary_sensor.emma_all_done`, `sensor.emma_points`, `sensor.emma_due_today`, `sensor.emma_overdue`, `sensor.emma_waiting_for_approval`, and a to-do list, `todo.emma_chores`.
- **Family:** `sensor.chorecontrol_chores_to_check`, `sensor.chorecontrol_rewards_to_ok`, and `event.chorecontrol_activity`, which fires for everything anyone does.
- **Actions:** everything starting with `chorecontrol.` in Developer Tools. An automation has a parent's rights.

## Turn the TV on when someone finishes for the day

```yaml
alias: TV when Emma is done
triggers:
  - trigger: state
    entity_id: binary_sensor.emma_all_done
    from: "off"
    to: "on"
actions:
  - action: switch.turn_on
    target:
      entity_id: switch.playroom_tv
```

## Say it out loud when everyone is done

```yaml
alias: Everyone is done
triggers:
  - trigger: state
    entity_id:
      - binary_sensor.emma_all_done
      - binary_sensor.jack_all_done
    from: "off"
    to: "on"
conditions:
  - condition: state
    entity_id:
      - binary_sensor.emma_all_done
      - binary_sensor.jack_all_done
    state: "on"
actions:
  - action: tts.speak
    target:
      entity_id: tts.home
    data:
      media_player_entity_id: media_player.kitchen
      message: All the chores are done. Thank you, everyone!
```

## Celebrate when a reward is approved

```yaml
alias: Reward lights
triggers:
  - trigger: state
    entity_id: event.chorecontrol_activity
conditions:
  - condition: state
    entity_id: event.chorecontrol_activity
    attribute: event_type
    state: reward_approved
actions:
  - action: light.turn_on
    target:
      entity_id: light.kitchen
    data:
      flash: long
```

## Make a chore when the washing machine finishes

```yaml
alias: Empty the washing machine
triggers:
  - trigger: state
    entity_id: sensor.washing_machine
    to: finished
actions:
  - action: chorecontrol.create_chore
    data:
      name: Empty the washing machine
      points: 5
      who: anyone
      when: once
      late: 2
```

## Give points for something Home Assistant can see

```yaml
alias: Points for an early night
triggers:
  - trigger: state
    entity_id: binary_sensor.emma_tablet_charging
    to: "on"
conditions:
  - condition: time
    after: "19:00:00"
    before: "20:30:00"
actions:
  - action: chorecontrol.adjust_points
    data:
      kid: Emma
      points: 2
      reason: Tablet away on time
```
