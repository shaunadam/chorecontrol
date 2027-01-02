"""Errors the core raises. Messages are written for the person using the app."""


class CoreError(Exception):
    """Base class. `code` is stable, for callers and translations."""

    code = "error"


class NotAllowed(CoreError):
    """This person may not do this."""

    code = "not_allowed"


class NotFound(CoreError):
    """The thing doesn't exist, or no longer does."""

    code = "not_found"


class Conflict(CoreError):
    """It was possible, but something has changed."""

    code = "conflict"


class Invalid(CoreError):
    """The values don't make sense."""

    code = "invalid"
