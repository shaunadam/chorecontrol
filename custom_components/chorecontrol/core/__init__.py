"""ChoreControl 2.0 core: every rule, in plain Python.

Nothing in this package may import Home Assistant. Screens, actions, entities and
jobs call `Service`; none of them decide rules themselves.
"""

from .errors import Conflict, CoreError, Invalid, NotAllowed, NotFound
from .model import SYSTEM, Actor, Member
from .names import ByName
from .schedule import Schedule
from .service import Service
from .store import Store

__all__ = [
    "SYSTEM",
    "Actor",
    "ByName",
    "Conflict",
    "CoreError",
    "Invalid",
    "Member",
    "NotAllowed",
    "NotFound",
    "Schedule",
    "Service",
    "Store",
]
