# ASCEND V2

An adaptive home workout application. This initial scaffold contains no workout or account features.

## Project layout

- `backend/` uses Java 21, Maven and Spring Boot. Under `src/main/java/com/ascend`, controllers handle HTTP, services hold business rules and repositories access PostgreSQL. Entities describe persisted data and DTOs describe HTTP payloads validated with Bean Validation. Each layer starts with package documentation only.
- `frontend/app/` uses Expo SDK 58, React Native and JavaScript. Expo Router renders the index route through the root layout. Stage 01 includes appearance settings, a three-tab pager and profile navigation.

## PostgreSQL

Install PostgreSQL 17 directly using the installer or OS package manager, including the psql client. Start the PostgreSQL service. Open SQL Shell (psql) as the postgres administrator or run `sudo -u postgres psql` on Linux. Run these commands once, choosing a local password at the prompt.

```sql
CREATE ROLE ascend_app LOGIN;
\password ascend_app
CREATE DATABASE ascend OWNER ascend_app;
CREATE DATABASE ascend_test OWNER ascend_app;
```

Set these environment variables in the backend process and test runner. For Bash or zsh use the following commands in your terminal.

```sh
export DB_USERNAME=ascend_app
read -rs DB_PASSWORD
export DB_PASSWORD
```

Enter the password when the terminal waits after the second command. Keep credentials out of Git and the mobile app. For a different host or port, override the JDBC URLs using `DB_URL` (default `jdbc:postgresql://localhost:5432/ascend`) and `TEST_DB_URL` (default `jdbc:postgresql://localhost:5432/ascend_test`). Use a dedicated test database because tests run migrations.

## Backend in IntelliJ IDEA

1. Install JDK 21 and Maven 3.9. Check that `mvn -v` reports Java 21.
2. Open `backend/pom.xml` as a Maven project. Select JDK 21 for the project and Maven runner, then reload Maven.
3. Under **Run → Edit Configurations**, add the database variables above to the local application and JUnit configurations. Run `AscendApplication` or use the terminal commands below from the repository root.

```sh
cd backend
mvn clean verify
mvn spring-boot:run
```

The build runs integration tests against PostgreSQL and packages an executable JAR in `target/`. Flyway applies SQL files from `src/main/resources/db/migration/` before Hibernate validates the schema. V1 initializes migration history only. Add future changes as new migrations such as `V2__description.sql`.

Spring Security uses its development defaults. A browser may show a login page. From a second terminal, `curl -i -H 'Accept: application/json' http://localhost:8080/` should return HTTP 401. No API endpoints are defined.

## Frontend in VS Code

Install Node.js 24 LTS with npm. Open `frontend/` in VS Code and run in its integrated terminal:

```sh
npm ci
npm start
```

Scan the QR code with a matching SDK 58 version of Expo Go or launch a compatible Android emulator (press A) or iOS simulator (press I on macOS). Stage 01 works independently of the backend.

Run `npm run build` to export Android and iOS JavaScript bundles and assets to `dist/`. Native binaries require separate platform toolchains. Run `npm test` for the Stage 01 navigation and theme tests. The npm override keeps React DOM, pulled in by Router dependencies, aligned with Expo's React version.
