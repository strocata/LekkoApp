# LekkoApp - Productivity Management Application

![.NET](https://img.shields.io/badge/.NET-8.0-purple)
![React](https://img.shields.io/badge/React-19-61dafb)
![License](https://img.shields.io/badge/license-MIT-blue)
![Status](https://img.shields.io/badge/status-active-success)

A ToDo list application with an integrated Pomodoro timer. An ASP.NET Core Web API with Entity Framework Core and SQL Server serves a React frontend (Vite). The original ASP.NET Core MVC app is still in the solution and uses the same database.

## 🖼️ Screenshots

![Dashboard](docs/screenshots/dashboard.png)

| Tasks | Pomodoro timer |
|---|---|
| ![Tasks](docs/screenshots/tasks.png) | ![Pomodoro timer](docs/screenshots/timer.png) |

| Projects | Project page |
|---|---|
| ![Projects](docs/screenshots/projects.png) | ![Project page](docs/screenshots/project.png) |

| Tags | Sign in |
|---|---|
| ![Tags](docs/screenshots/tags.png) | ![Sign in](docs/screenshots/login.png) |

The app has a light and a dark theme (toggle in the top bar). Screenshots use demo data.

## 🌟 Features

### Task Management
- ✅ Create, edit, and delete tasks
- 📊 Priority levels (Low, Medium, High)
- 🎯 Status tracking (Not Started, In Progress, On Hold, Completed, Cancelled)
- 📅 Due dates with overdue highlighting
- 🔄 Recurring tasks (Daily, Weekly, Monthly): completing one creates the next occurrence
- 🏷️ Tags with colors, a tag filter, and a task count per tag
- 📦 Projects with progress tracking
- 🗑️ Soft delete: deleted tasks disappear from the app, but their finished pomodoros still count in statistics

### Pomodoro Timer
- ⏱️ Focus (25 min), short break (5 min), and long break (15 min, every 4th break)
- 📈 Focus sessions are logged against a task, and finished ones add to the task's pomodoro count
- 🔁 The timer keeps running while you switch screens and survives a page reload
- 📜 Today's log of completed and interrupted sessions

### Dashboard & Analytics
- 📈 Pomodoros today, tasks completed, tasks in progress, focus minutes
- 📊 Pomodoro activity for the last 7 days (in your local time zone)
- 🎯 Task distribution by status
- ⚠️ Overdue tasks and an "up next" list

### Security
- 🔐 ASP.NET Core Identity authentication (cookie shared by the API and the MVC app)
- 🛡️ Password policy: 8+ characters, upper and lower case, digit, symbol
- 🔒 Account lockout after 5 failed attempts (15 minutes)
- 👤 Per-user data isolation: every query is scoped to the signed-in user, and ids of other users' data are rejected
- 🍪 HttpOnly auth cookie, `Secure` outside Development

## 🧱 Architecture

| Project | What it is |
|---|---|
| `LekkoApp.Core` | Domain models, `ApplicationDbContext`, EF Core migrations, repositories, services |
| `LekkoApp.API` | REST API (`/api/...`) used by the React frontend, with Swagger in Development |
| `lekkoapp-frontend` | React 19 + Vite single-page app |
| `LekkoApp.MVC` | The original server-rendered app (Razor views, Identity UI, registration) |
| `LekkoApp.Tests` | xUnit tests (EF Core InMemory, Moq, FluentAssertions) |

The API and the MVC app share the database and the Data Protection keys, so one sign-in cookie (`.LekkoApp.Auth`) works for both.

## 🚀 Getting Started

### Prerequisites

- [.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js](https://nodejs.org/) 20+ (for the frontend)
- SQL Server 2019+. On macOS or Linux, run it in Docker (see below).
- The EF Core CLI: `dotnet tool install --global dotnet-ef`

### 1. Clone the repository

```bash
git clone https://github.com/strocata/LekkoApp.git
cd LekkoApp
```

### 2. Start SQL Server (Docker)

```bash
docker run -d --name lekko-sql \
  -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD='<YourStrong!Passw0rd>' \
  -p 1433:1433 -v lekko-sql-data:/var/opt/mssql \
  mcr.microsoft.com/mssql/server:2022-latest
```

The `-v` volume keeps the database when the container is removed.

### 3. Configure the connection string

The API and the MVC app each have their own user secrets, so set them for both. Never put credentials in `appsettings.json`.

```bash
CONN='Server=localhost,1433;Database=LekkoAppDb;User Id=sa;Password=<YourStrong!Passw0rd>;TrustServerCertificate=True;MultipleActiveResultSets=true'

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "$CONN" --project LekkoApp.API
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "$CONN" --project LekkoApp.MVC
```

Optional: share the sign-in cookie between the API and the MVC app by pointing both at the same key folder.

```bash
dotnet user-secrets set "DataProtection:KeysPath" "$HOME/.lekko/dp-keys" --project LekkoApp.API
dotnet user-secrets set "DataProtection:KeysPath" "$HOME/.lekko/dp-keys" --project LekkoApp.MVC
```

### 4. Create the database

```bash
dotnet ef database update --project LekkoApp.Core --startup-project LekkoApp.MVC --context ApplicationDbContext
```

The MVC app also applies pending migrations by itself when it starts in Development.

### 5. Run the API

```bash
dotnet run --project LekkoApp.API --launch-profile http
```

The API listens on `http://localhost:5002`. Swagger is at `http://localhost:5002/swagger`.

### 6. Run the frontend

```bash
cd lekkoapp-frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In development, Vite forwards `/api/*` to `http://localhost:5002`, so the browser sees a single origin.

### 7. Create an account

The React app has no sign-up page yet. Register in the MVC app: run `dotnet run --project LekkoApp.MVC --launch-profile http`, open `http://localhost:5001/Identity/Account/Register`, and confirm the email with the link shown after registration. Then sign in to the React app with the same account.

## 📁 Project Structure

```
LekkoApp/
├── LekkoApp.Core/
│   ├── Data/                 # ApplicationDbContext, ApplicationUser
│   ├── Models/               # PomodoroTask, Project, PomodoroSession, Tag, Enums/
│   ├── Repositories/         # TaskRepository, ProjectRepository
│   ├── Services/             # DashboardService
│   └── Migrations/           # EF Core migrations
├── LekkoApp.API/
│   ├── Controllers/          # Auth, Tasks, Projects, Tags, TimerLog, Dashboard
│   ├── DTOs/                 # Request/response records
│   └── Program.cs
├── LekkoApp.MVC/
│   ├── Controllers/          # Razor MVC controllers
│   ├── Views/                # Razor views
│   ├── Areas/Identity/       # Identity UI (register, login)
│   └── Program.cs
├── LekkoApp.Tests/
│   └── Repositories/         # TaskRepository tests
└── lekkoapp-frontend/
    ├── src/
    │   ├── screens/          # Dashboard, Tasks, Projects, ProjectDetail, Tags, Timer, Login
    │   ├── components/       # Sidebar, TaskTable, TaskForm, Select, DatePicker, ...
    │   ├── timer/            # App-wide timer state (React context)
    │   ├── tasks/            # useTasks hook
    │   ├── api.js            # All calls to the API
    │   └── styles.css
    └── vite.config.js        # Dev proxy for /api
```

## 🔌 API Overview

All endpoints except login require the auth cookie. Enums are sent and returned as names, e.g. `"InProgress"`.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Sign in, sign out, current user |
| `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/{id}` | Tasks (with `tagIds` and `projectId`) |
| `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/{id}` | Projects with progress stats |
| `GET/POST /api/tags`, `PUT/DELETE /api/tags/{id}` | Tags with task counts |
| `POST /api/timerlog/start`, `/complete`, `/interrupt`, `GET /api/timerlog/sessions` | Pomodoro sessions |
| `GET /api/dashboard?utcOffsetMinutes=` | Dashboard statistics |

## 🗄️ Database Schema

### Core Tables

- **PomodoroTasks** - Tasks with status, priority, due date, recurrence, pomodoro counts, `IsDeleted`
- **Projects** - Project grouping for tasks
- **Pomodoros** - Timer sessions (start, end, status, interrupt reason)
- **Tags** - User-defined tags with a color
- **PomodoroTaskTag** - Task ↔ tag links
- **AspNetUsers** - User accounts (Identity)

### Relationships

- User → Tasks, Projects, Tags (one-to-many)
- Project → Tasks (one-to-many, optional)
- Task → Pomodoro sessions (one-to-many)
- Task ↔ Tags (many-to-many)
- Task → Subtasks (self-referencing; in the data model, not yet in the UI)

## 🛠️ Development

### Running Tests

```bash
dotnet test LekkoApp.Tests
```

### Frontend checks

```bash
cd lekkoapp-frontend
npm run lint
npm run build
```

### Creating Migrations

```bash
dotnet ef migrations add MigrationName --project LekkoApp.Core --startup-project LekkoApp.MVC --context ApplicationDbContext
dotnet ef database update --project LekkoApp.Core --startup-project LekkoApp.MVC --context ApplicationDbContext
```

### Building for Production

```bash
dotnet publish LekkoApp.API -c Release -o ./publish/api
cd lekkoapp-frontend && npm run build   # static files in lekkoapp-frontend/dist
```

In production the frontend and the API are on different origins unless you serve them together. List the frontend's origin in `AllowedOrigins` in the API settings; the CORS policy allows credentials for those origins.

## 🔧 Configuration

| Setting | Where | Notes |
|---|---|---|
| `ConnectionStrings:DefaultConnection` | user secrets / environment | Required by the API and the MVC app |
| `DataProtection:KeysPath` | user secrets / environment | Same folder for the API and the MVC app to share the sign-in cookie (default `./dp-keys`) |
| `AllowedOrigins` | `LekkoApp.API/appsettings.json` | Frontend origins allowed by CORS (default `http://localhost:5173`) |

### Environment Variables (Production)

```bash
export ConnectionStrings__DefaultConnection="Server=prod-server;..."
export DataProtection__KeysPath="/var/lekko/dp-keys"
export ASPNETCORE_ENVIRONMENT=Production
```

## 🔐 Security Checklist for Production

- [ ] Keep credentials out of the repository (user secrets locally, a secret store in production)
- [ ] Enable HTTPS with a valid certificate
- [ ] Set `AllowedHosts` and `AllowedOrigins` to your real domains
- [ ] Store Data Protection keys somewhere persistent and private
- [ ] Set up database backups
- [ ] Configure rate limiting on `/api/auth/login`

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Coding Standards

- Follow [C# Coding Conventions](https://docs.microsoft.com/en-us/dotnet/csharp/fundamentals/coding-style/coding-conventions)
- Write unit tests for new features
- Run `dotnet test`, `npm run lint` and `npm run build` before opening a PR

## 🖼️ Screenshots (classic MVC UI)

![LekkoApp1](LekkoApp.MVC/wwwroot/LekkoApp1.png)
![LekkoApp2](LekkoApp.MVC/wwwroot/LekkoApp2.png)
![LekkoApp3](LekkoApp.MVC/wwwroot/LekkoApp3.png)
![LekkoApp4](LekkoApp.MVC/wwwroot/LekkoApp4.png)
![LekkoApp5](LekkoApp.MVC/wwwroot/LekkoApp5.png)
![LekkoApp6](LekkoApp.MVC/wwwroot/LekkoApp6.png)

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **strocata** - *Initial work* - [GitHub](https://github.com/strocata)

## 🙏 Acknowledgments

- [ASP.NET Core](https://docs.microsoft.com/aspnet/core/) - Web framework
- [Entity Framework Core](https://docs.microsoft.com/ef/core/) - ORM
- [React](https://react.dev/) and [Vite](https://vite.dev/) - Frontend
- [Tabler](https://tabler.io/) - UI components in the MVC app

## 📞 Support

For support, email taranovskypasha@icloud.com or open an issue in the repository.

## 🗺️ Roadmap

### Done
- [x] REST API for integrations
- [x] React frontend
- [x] Dark mode
- [x] Tags on tasks, tag filter

### Next
- [ ] Sign-up page in the React app
- [ ] Search and notifications in the top bar
- [ ] Calendar view
- [ ] Subtasks in the UI
- [ ] Email notifications for due dates
- [ ] Task export/import (CSV, JSON)
- [ ] Mobile responsive improvements
- [ ] Real-time updates with SignalR
- [ ] Team collaboration features

## 📚 Additional Resources

- [ASP.NET Core Documentation](https://docs.microsoft.com/aspnet/core/)
- [Entity Framework Core Documentation](https://docs.microsoft.com/ef/core/)
- [React Documentation](https://react.dev/)
- [Pomodoro Technique](https://en.wikipedia.org/wiki/Pomodoro_Technique)

---

Made with ❤️ by strocata
