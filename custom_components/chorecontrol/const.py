"""Constants."""

from homeassistant.const import Platform

DOMAIN = "chorecontrol"
DATABASE = "chorecontrol.db"
FAMILY = "family"  # the device that holds everything that isn't one kid's

# In the entry's data only until the first start, which creates these people.
CONF_PARENT = "parent"
CONF_LOGIN = "login"
CONF_KIDS = "kids"
CONF_SCREENS = "screens"

PLATFORMS = [
    Platform.BINARY_SENSOR,
    Platform.CALENDAR,
    Platform.EVENT,
    Platform.SENSOR,
    Platform.TODO,
]
