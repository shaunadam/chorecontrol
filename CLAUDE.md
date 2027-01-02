# ChoreControl

A chore management system for families, integrated with Home Assistant.

## Quick Reference

### Stack
- **Backend**: Flask 2.3+, SQLAlchemy ORM, SQLite
- **Frontend**: Jinja2 templates, Tailwind CSS, vanilla JS
- **Integration**: Home Assistant custom component
- **Background Jobs**: APScheduler

### Commands
```bash
# Run tests
PYTHONPATH=chorecontrol python3 -m pytest chorecontrol/tests/ -v

# Run specific test file
PYTHONPATH=chorecontrol python3 -m pytest chorecontrol/tests/test_instances.py -v

# Database migrations
PYTHONPATH=chorecontrol FLASK_APP=app.py flask db migrate -m "description"
PYTHONPATH=chorecontrol FLASK_APP=app.py flask db upgrade

# Run development server
PYTHONPATH=chorecontrol FLASK_APP=app.py flask run
```

### ChoreControl 2.0 (in progress)
Plan: `docs/v2/PLAN.md`. The core is plain Python in `custom_components/chorecontrol/core/`
and must never import Home Assistant. Every rule lives there; screens, entities and jobs
only call `core.Service`.
```bash
# Core tests (needs only pytest; add -n auto with pytest-xdist)
python3 -m pytest tests_core
# Integration tests: they start a real Home Assistant (Python 3.14)
pip install homeassistant -r requirements-test.txt && pip install $(python tests/needs.py)
playwright install chromium
python3 -m pytest tests -n auto
```
The screens are TypeScript + Lit in `frontend/`, built into
`custom_components/chorecontrol/frontend/`. The built files are committed, so build after every
change (CI checks). `tests/test_screens.py` drives them in a browser inside Home Assistant; set
`SCREENSHOTS=<folder>` to keep pictures.
```bash
cd frontend && npm ci && npm run check && npm run build
```
`card.ts` is a separate small bundle, the dashboard card. Notifications are `phones.py` (sending and
buttons) with their words in `core/notices.py`.

The Home Assistant side is thin: `hub.py` runs the core and refreshes everything, and
`actions.py` (by name), `websocket.py` (for our screens) and the entities all go through it.

### Pre-commit Hooks
This project uses ruff, black, mypy, and bandit. Run before committing:
```bash
pre-commit run --all-files
```

## Architecture

```
chorecontrol/
├── app.py              # Flask factory, middleware
├── models.py           # SQLAlchemy models (8 tables)
├── auth.py             # @ha_auth_required, @parent_required decorators
├── routes/
│   ├── ui.py           # Web UI routes
│   ├── instances.py    # Chore instance workflow API
│   ├── chores.py       # Chore CRUD API
│   ├── rewards.py      # Reward marketplace API
│   └── ...
├── services/           # Business logic layer (being introduced)
├── utils/
│   ├── instance_generator.py  # Generates ChoreInstances from Chores
│   ├── recurrence.py          # Recurrence pattern calculations
│   └── webhooks.py            # Event firing
├── jobs/               # APScheduler background tasks
└── templates/          # Jinja2 HTML templates
```

### Data Model (Key Tables)
- `User` - Parents, kids, claim_only users (role-based)
- `Chore` - Template with recurrence pattern, points value
- `ChoreInstance` - Individual occurrence with status workflow
- `Reward` - Redeemable items with points cost
- `RewardClaim` - Redemption record with approval workflow
- `PointsHistory` - Audit log of all point transactions

### Instance Status Flow
```
assigned → claimed → approved
              ↓
           rejected → assigned (re-claimable)
```

## Patterns & Conventions

### Route Organization
- API routes return JSON, prefix with `/api/`
- UI routes render templates, no prefix
- Use `@ha_auth_required` for auth, `@parent_required` for admin-only

### Webhooks
Fire events for external integrations:
```python
from utils.webhooks import fire_webhook
fire_webhook('chore_instance_claimed', instance)
```

### One-Time vs Recurring Chores
- `recurrence_type='none'` = one-time (single instance)
- `recurrence_type='simple'|'complex'` = recurring (multiple instances)
- `due_date=None` = "anytime" chores (no specific deadline)

## Skills
See `.claude/skills/` for workflow-specific guidance:
- `commit.md` - Committing with pre-commit hooks
- `test.md` - Running and writing tests
- `review.md` - PR review checklist
- `migrate.md` - Database migrations

## Testing
- Tests in `chorecontrol/tests/`
- Use fixtures from `conftest.py` (app, client, sample_user, etc.)
- Run full suite before pushing
