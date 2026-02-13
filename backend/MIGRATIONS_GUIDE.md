# Database Migration Guide - Alembic

This guide covers how to set up and manage database migrations using Alembic.

## Quick Start

### Initial Setup (One-time)

```bash
# Navigate to backend directory
cd backend

# Activate virtual environment
source venv/bin/activate  # macOS/Linux
# or
venv\Scripts\activate  # Windows

# Install alembic (should be in requirements.txt)
pip install alembic

# Initialize alembic
alembic init migrations
```

### Create migration configuration

Edit `migrations/env.py`:

```python
from app.database import Base
from app.models import *

target_metadata = Base.metadata
```

Then your `alembic.ini`:

```ini
sqlalchemy.url = mysql+pymysql://user:password@localhost/scrumflow
```

## Common Tasks

### Generate Initial Migration

```bash
# Auto-generate migration from models
alembic revision --autogenerate -m "Initial migration"

# This creates a new file in migrations/versions/
```

### Apply Migrations

```bash
# Apply all pending migrations
alembic upgrade head

# Apply specific number of migrations
alembic upgrade +2

# Apply to specific revision
alembic upgrade abc123def456
```

### Rollback Migrations

```bash
# Rollback last migration
alembic downgrade -1

# Rollback all migrations
alembic downgrade base

# Rollback to specific revision
alembic downgrade abc123def456
```

### View Migration History

```bash
# Show current revision
alembic current

# Show revision history
alembic history

# Show upgrade path
alembic history --verbose
```

## Migration Workflow

### 1. Modify Models

```python
# app/models.py
class User(Base):
    __tablename__ = "user"
    id = Column(Integer, primary_key=True)
    full_name = Column(String(255))
    new_field = Column(String(100))  # New field
```

### 2. Generate Migration

```bash
alembic revision --autogenerate -m "Add new_field to user table"
```

### 3. Review Generated Migration

```bash
# Check migrations/versions/abc123_add_new_field.py
# Make sure the migration looks correct
```

### 4. Apply Migration

```bash
alembic upgrade head
```

## Advanced Usage

### Create Migration Manually

```bash
# Create empty migration
alembic revision -m "Manual migration description"

# Edit the created file in migrations/versions/
```

### Branching

```bash
# For parallel development branches
alembic branch --rev-id abc123
```

### Downgrade & Upgrade

```bash
# Show what will be applied
alembic upgrade head --sql

# Dry run
alembic upgrade --sql head > migration_preview.sql

# Actually apply
alembic upgrade head
```

## Example Migration File

```python
# migrations/versions/001_initial_migration.py

from alembic import op
import sqlalchemy as sa


revision = 'abc123'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'user',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('full_name', sa.String(255), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('email')
    )


def downgrade():
    op.drop_table('user')
```

## Troubleshooting

### Migration Conflicts

```bash
# View conflicting heads
alembic heads

# Merge branches
alembic merge -m "Merge two branches"
```

### Environmental Issues

```bash
# Stamp current revision without running migration
alembic stamp head

# Useful if database already has structure
```

### Reset Database

```bash
# WARNING: Deletes all data!
alembic downgrade base

# Re-apply all migrations
alembic upgrade head
```

## Production Deployment

```bash
# Before deploying new code
# 1. Create and test migration
alembic revision --autogenerate -m "Add feature"

# 2. Test migration
alembic upgrade head

# 3. Commit to git
git add alembic/versions/
git commit -m "Add migration for new feature"

# 4. Deploy to production
# 5. Run migrations
alembic upgrade head

# 6. Deploy new application code
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Database Migration
on: [push, pull_request]

jobs:
  migrate:
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_DATABASE: scrumflow
          MYSQL_USER: scrumflow_user
          MYSQL_PASSWORD: password
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-python@v2
      - run: pip install -r requirements.txt
      - run: alembic upgrade head
```

## Best Practices

1. **Always review generated migrations** - Alembic can make mistakes
2. **Test migrations locally first** - Before deploying to production
3. **Keep migrations small** - One logical change per migration
4. **Write down migrations** - Document why changes were made
5. **Never edit old migrations** - Create new ones instead
6. **Test rollbacks** - Ensure downgrade() works correctly
7. **Backup database** - Before applying migrations in production
8. **Use version control** - Commit migration files to git

## Useful Commands Reference

```bash
# Initialize alembic
alembic init migrations

# Create migration (auto-generate)
alembic revision --autogenerate -m "Description"

# Create migration (manual)
alembic revision -m "Description"

# Apply all migrations
alembic upgrade head

# Apply specific number
alembic upgrade +2

# Rollback last
alembic downgrade -1

# Rollback to base
alembic downgrade base

# Show current version
alembic current

# Show history
alembic history --verbose

# Show heads
alembic heads

# Merge branches
alembic merge

# View upgrade SQL
alembic upgrade head --sql

# Stamp version (mark as applied without running)
alembic stamp head
```

## Resources

- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [Migration Best Practices](https://alembic.sqlalchemy.org/en/latest/guide.html)

---

For more information, see [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
