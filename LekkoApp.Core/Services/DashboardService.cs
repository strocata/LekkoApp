using LekkoApp.Core.Services.Models;
using LekkoApp.Data;
using LekkoApp.Models;
using Microsoft.EntityFrameworkCore;
using TaskStatus = LekkoApp.Models.Enums.TaskStatus;


namespace LekkoApp.Core.Services;

public sealed class DashboardService : IDashboardService
{
    private const int DaysInChart = 7;

    private readonly ApplicationDbContext _context;

    public DashboardService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardData> GetForUserAsync(string userId, TimeSpan utcOffset, CancellationToken ct = default)
    {
        var nowUtc = DateTime.UtcNow;

        // The user's calendar day, expressed as UTC boundaries for querying.
        var localToday = DateOnly.FromDateTime(nowUtc + utcOffset);
        var todayStartUtc = localToday.ToDateTime(TimeOnly.MinValue) - utcOffset;
        var weekStartUtc = todayStartUtc.AddDays(-(DaysInChart - 1));

        var userTasks = _context.PomodoroTasks
            .AsNoTracking()
            .Where(t => t.UserId == userId && !t.IsDeleted);

        // A "pomodoro" = a finished focus session. Breaks and interrupted sessions don't count.
        var weekSessions = await _context.Pomodoros.IgnoreQueryFilters() // count sessions of deleted tasks too
            .AsNoTracking()
            .Where(p => p.Task!.UserId == userId
                        && p.Status == PomodoroSessionStatus.Completed
                        && (p.Type == null || p.Type == PomodoroType.Work)
                        && p.StartedAt >= weekStartUtc)
            .Select(p => new { p.StartedAt, p.EndedAt })
            .ToListAsync(ct);

        var today = weekSessions.Where(s => s.StartedAt >= todayStartUtc).ToList();
        var focusMinutesToday = (int)Math.Round(today
            .Where(s => s.EndedAt.HasValue)
            .Sum(s => (s.EndedAt!.Value - s.StartedAt).TotalMinutes));

        var pomodorosByDay = Enumerable.Range(0, DaysInChart)
            .Select(i => localToday.AddDays(i - (DaysInChart - 1)))
            .Select(day => new DailyCount(day,
                weekSessions.Count(s => DateOnly.FromDateTime(s.StartedAt + utcOffset) == day)))
            .ToList();

        var totals = new DashboardTotals(
            TotalProjects: await _context.Projects.CountAsync(p => p.User!.Id == userId, ct),
            TotalTasks: await userTasks.CountAsync(ct),
            CompletedTasks: await userTasks.CountAsync(t => t.Status == TaskStatus.Completed, ct),
            InProgressTasks: await userTasks.CountAsync(t => t.Status == TaskStatus.InProgress, ct),
            OverdueTasks: await Overdue(userTasks, nowUtc).CountAsync(ct),
            PomodorosToday: today.Count,
            PomodorosThisWeek: weekSessions.Count,
            AvgPomodorosPerDay: Math.Round(weekSessions.Count / (double)DaysInChart, 1),
            FocusMinutesToday: focusMinutesToday);

        var tasksByStatus = await ComputeTasksByStatusAsync(userTasks, ct);

        var overdueTasks = await LoadTaskListAsync(
            Overdue(userTasks, nowUtc).OrderBy(t => t.DueDate), limit: 5, ct);

        // Up next: open work, in-progress first, then nearest due date (no date last), then priority.
        var upNext = await LoadTaskListAsync(
            userTasks
                .Where(t => t.Status == TaskStatus.InProgress || t.Status == TaskStatus.NotStarted)
                .OrderBy(t => t.Status == TaskStatus.InProgress ? 0 : 1)
                .ThenBy(t => t.DueDate == null)
                .ThenBy(t => t.DueDate)
                .ThenByDescending(t => t.Priority),
            limit: 5, ct);

        return new DashboardData(totals, tasksByStatus, pomodorosByDay, overdueTasks, upNext);
    }

    private static IQueryable<PomodoroTask> Overdue(IQueryable<PomodoroTask> tasks, DateTime nowUtc) =>
        tasks.Where(t => t.DueDate < nowUtc
                         && t.Status != TaskStatus.Completed
                         && t.Status != TaskStatus.Cancelled);

    private static async Task<List<StatusCount>> ComputeTasksByStatusAsync(
        IQueryable<PomodoroTask> userTasks,
        CancellationToken ct)
    {
        var raw = await userTasks
            .GroupBy(t => t.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        return raw.Select(x => new StatusCount(x.Status, x.Count)).ToList();
    }

    private static async Task<List<TaskSummary>> LoadTaskListAsync(
        IQueryable<PomodoroTask> query,
        int limit,
        CancellationToken ct)
    {
        return await query
            .Take(limit)
            .Select(t => new TaskSummary(
                t.Id, t.TaskNumber, t.Title, t.Description,
                t.Status, t.Priority, t.DueDate, t.ProjectId,
                t.EstimatedPomodoros, t.CompletedPomodoros))
            .ToListAsync(ct);
    }
}
