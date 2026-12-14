namespace LekkoApp.Core.Services.Models;

/// <summary>
/// Pomodoro numbers count completed focus sessions only (not breaks, not interrupted ones).
/// "Today" / "this week" follow the user's local calendar.
/// </summary>
public record DashboardTotals(
    int TotalProjects,
    int TotalTasks,
    int CompletedTasks,
    int InProgressTasks,
    int OverdueTasks,
    int PomodorosToday,
    int PomodorosThisWeek,
    double AvgPomodorosPerDay,
    int FocusMinutesToday);
