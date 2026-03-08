# PostgreSQL 설정 가이드

StorytellingMap 프로젝트에서 PostgreSQL을 스토리지 백엔드로 사용하기 위한 OS별 설치, 초기화, 콜드 스타트 가이드.

---

## 목차

1. [OS별 PostgreSQL 설치](#os별-postgresql-설치)
2. [데이터베이스 초기화](#데이터베이스-초기화)
3. [콜드 스타트 (서버 시작)](#콜드-스타트)
4. [프로젝트 연동 설정](#프로젝트-연동-설정)
5. [마이그레이션](#마이그레이션)
6. [트러블슈팅](#트러블슈팅)

---

## OS별 PostgreSQL 설치

### macOS (Homebrew)

```bash
# 설치
brew install postgresql@17

# PATH 추가 (zsh 기준)
# Apple Silicon (M1/M2/M3):
echo 'export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"' >> ~/.zshrc
# Intel Mac:
# echo 'export PATH="/usr/local/opt/postgresql@17/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc

# 설치 확인
psql --version

# 서비스 시작 (자동 시작 등록)
brew services start postgresql@17

# 서비스 상태 확인
brew services list
```

**콜드 스타트 (재부팅 후):**
```bash
# 자동 시작이 등록된 경우 → 자동으로 실행됨
# 수동으로 시작해야 하는 경우:
brew services start postgresql@17
```

### Ubuntu / Debian

```bash
# 저장소 추가 (최신 버전)
sudo apt-get install -y curl ca-certificates
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc
sudo sh -c 'echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'

# 설치
sudo apt-get update
sudo apt-get install -y postgresql-17

# 설치 확인
psql --version

# 서비스 상태 확인
sudo systemctl status postgresql

# 서비스 시작
sudo systemctl start postgresql

# 자동 시작 등록
sudo systemctl enable postgresql
```

**콜드 스타트 (재부팅 후):**
```bash
# systemctl enable 등록 시 → 자동으로 실행됨
# 수동으로 시작:
sudo systemctl start postgresql

# 상태 확인:
sudo systemctl status postgresql
```

### Fedora / RHEL / CentOS

```bash
# 저장소 추가
sudo dnf install -y https://download.postgresql.org/pub/repos/yum/reporpms/F-$(rpm -E %fedora)-x86_64/pgdg-fedora-repo-latest.noarch.rpm

# 설치
sudo dnf install -y postgresql17-server postgresql17

# 데이터 디렉터리 초기화
sudo /usr/pgsql-17/bin/postgresql-17-setup initdb

# 설치 확인
/usr/pgsql-17/bin/psql --version

# 서비스 시작 및 자동 시작 등록
sudo systemctl start postgresql-17
sudo systemctl enable postgresql-17
```

**콜드 스타트 (재부팅 후):**
```bash
# systemctl enable 등록 시 → 자동으로 실행됨
# 수동으로 시작:
sudo systemctl start postgresql-17

# 상태 확인:
sudo systemctl status postgresql-17
```

### Windows

**Option A: 공식 인스톨러**
1. https://www.postgresql.org/download/windows/ 에서 다운로드
2. 설치 마법사 실행, 비밀번호 설정
3. 설치 완료 시 서비스 자동 등록됨

**Option B: Chocolatey**
```powershell
choco install postgresql17
```

**Option C: winget**
```powershell
winget install PostgreSQL.PostgreSQL.17
```

**콜드 스타트 (재부팅 후):**
```powershell
# Windows 서비스로 등록되어 자동 시작됨
# 수동으로 관리:
net start postgresql-x64-17
net stop postgresql-x64-17

# 또는 서비스 관리자(services.msc)에서 "postgresql-x64-17" 확인
```

### Windows (WSL)

WSL(Windows Subsystem for Linux)에서는 위의 Ubuntu/Debian 가이드를 따릅니다.
단, WSL은 기본적으로 `systemctl`을 지원하지 않으므로 수동으로 시작해야 합니다:

```bash
# 서비스 시작 (systemd가 없는 WSL)
sudo pg_ctlcluster 17 main start

# 또는 systemd 활성화된 WSL (Windows 11):
sudo systemctl start postgresql
```

### Docker (권장: 빠른 시작)

```bash
# PostgreSQL 컨테이너 실행
docker run -d \
  --name storytelling-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=storytelling_map \
  -p 5432:5432 \
  -v storytelling_pgdata:/var/lib/postgresql/data \
  postgres:17-alpine

# 상태 확인
docker ps

# 로그 확인
docker logs storytelling-postgres
```

**콜드 스타트 (재부팅 후):**
```bash
# 컨테이너 재시작
docker start storytelling-postgres

# Docker Compose 사용 시
docker compose up -d
```

**docker-compose.yml 예시 (프로젝트 루트에 생성):**
```yaml
services:
  postgres:
    image: postgres:17-alpine
    container_name: storytelling-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: storytelling_map
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

---

## 데이터베이스 초기화

PostgreSQL 설치 후 프로젝트용 데이터베이스와 사용자를 생성합니다.

> **Docker 사용 시**: 컨테이너 실행 시 `POSTGRES_DB=storytelling_map`으로 자동 생성되므로 이 단계를 건너뛸 수 있습니다.

### Step 1: psql 접속

```bash
# Linux:
sudo -u postgres psql

# macOS / Windows:
psql -U postgres
```

### Step 2: 데이터베이스 생성 (psql 프롬프트 안에서 실행)

```sql
-- 데이터베이스 생성
CREATE DATABASE storytelling_map;

-- (선택) 전용 사용자 생성
CREATE USER storytelling WITH PASSWORD 'your_password';

-- 권한 부여 (PostgreSQL 15+ 에서는 schema 권한도 필요)
GRANT ALL PRIVILEGES ON DATABASE storytelling_map TO storytelling;
\connect storytelling_map
GRANT ALL ON SCHEMA public TO storytelling;

-- psql 종료
\q
```

### Step 3: 접속 확인

```bash
psql -U storytelling -d storytelling_map -h localhost -c "SELECT 1;"
```

---

## 콜드 스타트

"콜드 스타트"란 서버를 재부팅하거나 PostgreSQL 서비스가 중지된 상태에서 다시 시작하는 것을 의미합니다.

### 사전 요구사항

- Node.js 20+ 설치됨
- pnpm 설치됨 (`npm install -g pnpm`)
- 프로젝트 의존성 설치됨 (`pnpm install`)

### 콜드 스타트 체크리스트

```bash
# 1. PostgreSQL 서비스 상태 확인
#    macOS:
brew services list | grep postgresql
#    Linux:
sudo systemctl status postgresql
#    Docker:
docker ps -a | grep storytelling-postgres

# 2. 서비스 시작 (중지된 경우)
#    macOS:
brew services start postgresql@17
#    Linux:
sudo systemctl start postgresql
#    Docker:
docker start storytelling-postgres

# 3. 접속 확인
pg_isready -h localhost -p 5432

# 4. 앱 시작
cd storytelling-map
pnpm dev
```

### 빠른 시작 스크립트

프로젝트 루트에 `scripts/cold-start.sh`로 저장하여 사용할 수 있습니다:

```bash
#!/bin/bash
# scripts/cold-start.sh
# 사용법: chmod +x scripts/cold-start.sh && ./scripts/cold-start.sh

echo "=== StorytellingMap 콜드 스타트 ==="

# PostgreSQL 접속 확인
if pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
  echo "✓ PostgreSQL 연결 정상"
else
  echo "✗ PostgreSQL 연결 실패 — 서비스를 시작하세요"
  echo "  macOS: brew services start postgresql@17"
  echo "  Linux: sudo systemctl start postgresql"
  echo "  Docker: docker start storytelling-postgres"
  exit 1
fi

echo "✓ 앱을 시작합니다..."
pnpm dev
```

---

## 프로젝트 연동 설정

### 환경변수 설정

`.env` 파일을 프로젝트 루트에 생성합니다 (`.env.example` 참고):

```bash
cp .env.example .env
# .env 파일을 열어 실제 접속 정보를 입력하세요
```

> **주의:** `.env` 파일은 `.gitignore`에 등록되어 있어 git에 커밋되지 않습니다. 실제 비밀번호를 안전하게 입력하세요.

**Option 1: CONNECTION URL (권장)**
```env
STORAGE_ADAPTER=postgres
DATABASE_URL=postgres://postgres:your_password@localhost:5432/storytelling_map
```

**Option 2: 개별 변수**
```env
STORAGE_ADAPTER=postgres
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=storytelling_map
PG_USERNAME=postgres
PG_PASSWORD=your_password
PG_SSL=false
```

### 어댑터 팩토리 사용

`src/storage/createAdapter.ts`의 `createAdapter()` 함수가 `STORAGE_ADAPTER` 환경변수를 읽어 적절한 어댑터를 반환합니다:

| `STORAGE_ADAPTER` 값 | 어댑터 |
|---|---|
| `local` (기본값) | `LocalStorageAdapter` (브라우저 localStorage) |
| `postgres` | `PostgresStorageAdapter` (PostgreSQL) |

```typescript
import { createAdapter } from '@/storage/createAdapter'

const adapter = await createAdapter()
// STORAGE_ADAPTER=postgres → PostgresStorageAdapter
// STORAGE_ADAPTER=local (또는 미설정) → LocalStorageAdapter
```

---

## 마이그레이션

`PostgresStorageAdapter` 생성 시 `createAdapter()` 함수가 자동으로 마이그레이션을 실행합니다.

### 스키마

```sql
CREATE TABLE IF NOT EXISTS feed_items (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL DEFAULT '',
  excerpt    TEXT NOT NULL DEFAULT '',
  content    TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feed_items_created_at ON feed_items (created_at DESC);
```

### 마이그레이션 추적

`schema_migrations` 테이블이 자동 생성되어 적용된 마이그레이션 버전을 추적합니다:

```sql
SELECT * FROM schema_migrations;
-- version | name                    | applied_at
-- 1       | 001_create_feed_items   | 2024-01-01 00:00:00+00
```

### 새 마이그레이션 추가 방법

`src/storage/runMigrations.ts`의 `MIGRATIONS` 배열에 항목을 추가합니다:

```typescript
{
  version: 2,
  name: '002_add_tags',
  sql: `ALTER TABLE feed_items ADD COLUMN tags TEXT[] DEFAULT '{}';`,
}
```

앱 재시작 시 자동 적용됩니다.

---

## 트러블슈팅

### 연결 거부 (Connection refused)

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**원인:** PostgreSQL 서비스가 실행되지 않음

**해결:**
```bash
# macOS
brew services start postgresql@17

# Linux
sudo systemctl start postgresql

# Docker
docker start storytelling-postgres
```

### 인증 실패 (Authentication failed)

```
Error: password authentication failed for user "postgres"
```

**해결:**
1. `.env`의 비밀번호가 올바른지 확인
2. 비밀번호 재설정 (psql에서):
   ```sql
   ALTER USER postgres WITH PASSWORD 'new_password';
   ```
3. 인증 방법 확인 (`pg_hba.conf`):
   ```bash
   sudo -u postgres psql -c "SHOW hba_file;"
   ```
   > **주의:** `pg_hba.conf`에서 `trust`로 변경하면 비밀번호 없이 접속 가능하지만, 보안에 취약합니다. 개발 환경에서만 사용하세요.

### 역할/사용자 존재하지 않음

```
Error: role "storytelling" does not exist
```

**해결:**
```bash
sudo -u postgres psql -c "CREATE USER storytelling WITH PASSWORD 'your_password';"
```

### 데이터베이스 존재하지 않음

```
Error: database "storytelling_map" does not exist
```

**해결:**
```bash
sudo -u postgres createdb storytelling_map
```

### 스키마 권한 오류 (PostgreSQL 15+)

```
Error: permission denied for schema public
```

**해결:**
```bash
sudo -u postgres psql -d storytelling_map -c "GRANT ALL ON SCHEMA public TO storytelling;"
```

### 포트 충돌

```
Error: port 5432 already in use
```

**해결:**
```bash
# 어떤 프로세스가 사용 중인지 확인
lsof -i :5432  # macOS/Linux
netstat -ano | findstr 5432  # Windows

# 다른 포트 사용: .env에서 PG_PORT 변경
PG_PORT=5433
```

### 마이그레이션 실패 복구

마이그레이션이 중간에 실패한 경우:

```sql
-- 적용된 마이그레이션 확인
SELECT * FROM schema_migrations ORDER BY version;

-- 실패한 마이그레이션을 수동으로 정리 후 재시도
-- (필요 시 테이블 삭제 후 앱 재시작)
DROP TABLE IF EXISTS feed_items;
DELETE FROM schema_migrations WHERE version = 1;
```

### Docker 볼륨 초기화 (데이터 리셋)

```bash
docker stop storytelling-postgres
docker rm storytelling-postgres
docker volume rm storytelling_pgdata
# 다시 컨테이너 실행
```
