# Ledgerly GSTIN API prototype

The frontend uses **TypeScript** and Vite (Node.js tooling). The backend uses **Java and Spring Boot**. Five separate workspaces call five separate Spring REST endpoints; a mock Spring service currently returns 10 illustrative taxpayer records.

## Quick demo (no npm or Java required)

Install Node.js on the computer, extract the ZIP, and double-click `run-demo.bat`. It starts a small local preview server and opens `http://localhost:5173`. The demo reads the sample records from `backend/src/main/resources/mock-data/gst-api-responses.json` and supports the five interactive API workspaces.

Keep the terminal window open while presenting. Close it to stop the demo. This preview launcher uses Node.js only; the project’s actual backend remains Spring Boot.

## Full development setup

- Node.js 20.19+ and npm
- Java 17+
- Maven 3.6.3+

These versions meet the current [Vite](https://vite.dev/guide/) and [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html).

## Run locally

Start the Spring Boot API in one terminal:

```powershell
cd backend
mvn spring-boot:run
```

In another terminal, install and start the TypeScript frontend:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Vite proxies `/api` requests to Spring Boot on port 8080. Choose a GSTIN from **Load a demo GSTIN** to run the selected workspace against its mock API response.

To make a deployable Spring Boot jar, build the frontend first and then package the backend:

```powershell
npm run build
cd backend
mvn package
java -jar target/gstin-workspace.jar
```

Vite writes the built frontend into Spring Boot's `src/main/resources/static` folder so the jar can serve the UI and API from one origin.

## Project layout

- `src/main.ts` — TypeScript navigation, forms, loading states, and response rendering
- `src/api.ts`, `src/types.ts` — typed frontend API client and response shapes
- `styles.css`, `states.css` — shared presentation
- `backend/pom.xml` — Spring Boot Maven project
- `backend/src/main/java/.../api/GstApiController.java` — app REST endpoints
- `backend/src/main/java/.../service/GstService.java` — service boundary for later GST/GSP integration
- `backend/src/main/java/.../service/MockGstService.java` — mock adapter that reads the fixture and maps it to the API response shapes
- `backend/src/main/resources/mock-data/gst-api-responses.json` — editable demo taxpayer metadata, return periods, and PAN-linked GSTIN response fixtures
- `backend/src/main/resources/application.properties` — mock profile and server port

## Backend route mapping

The browser calls these Spring endpoints. The eventual `GstService` implementation can map them to the GST API endpoints below. GST portal credentials and encryption belong on the backend.

| Workspace | Spring endpoint | Parameters | GST API endpoint | Action | Encryption |
| --- | --- | --- | --- | --- | --- |
| Taxpayer search | `GET /api/gstin/search` | `gstin` | `/commonapi/v1.3/search` | `TP` | No |
| Verification details | `GET /api/gstin/verification/additional` | `gstin` | `/commonapi/v1.0/tpaddtlstatus` | `TP` | No |
| PAN to GSTIN | `GET /api/gstin/pan-search` | `pan` | `/commonapi/v1.0/fip/searchbypan` | `TPPAN` | No |
| GSTIN status | `GET /api/gstin/verification/status` | `gstin` | `/commonapi/v1.0/tpstatus` | `TP` | No |
| Returns tracker | `GET /api/gstin/returns` | `gstin`, `fy`, `type` | `/commonapi/v1.0/returns` | `RETTRACK` | Yes; backend responsibility |

The action value is accepted by the Spring controller as a parameter. For real integration, implement a production `GstService` adapter that handles upstream authentication, request/response mapping, retries and the returns encryption flow. `MockGstService` is enabled by the default `mock` Spring profile; it can then be replaced without changing the frontend workspaces.

## Demo data

Names, addresses, return records and most identifiers are made-up UI fixtures. The GSTIN/PAN example from the supplied reference is retained as a fixture. Edit `backend/src/main/resources/mock-data/gst-api-responses.json` to change the demo responses. The prototype does not perform live taxpayer verification.
