using LekkoApp.API.DTOs.Responses;
using LekkoApp.Data;
using LekkoApp.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskStatus = LekkoApp.Models.Enums.TaskStatus;

namespace LekkoApp.API.Controllers;

public class TimerLogController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public TimerLogController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    // Tasks/sessions are looked up only among the caller's own records;
    // anything else is reported as "not found" so foreign ids are not revealed.
    private string? CurrentUserId => _userManager.GetUserId(User);

    private Task<PomodoroTask?> FindOwnTaskAsync(Guid taskId) =>
        _context.PomodoroTasks.FirstOrDefaultAsync(t => t.Id == taskId && t.UserId == CurrentUserId);

    /// <summary>
    /// The caller's sessions that started at or after <paramref name="from"/> (UTC), newest first.
    /// The client passes its own local midnight so "today" matches the user's time zone.
    /// </summary>
    [HttpGet("sessions")]
    public async Task<ActionResult<IEnumerable<TimerSessionResponse>>> GetSessions([FromQuery] DateTime? from)
    {
        var since = from?.ToUniversalTime() ?? DateTime.UtcNow.Date;

        var sessions = await _context.Pomodoros.IgnoreQueryFilters() // history includes deleted tasks
            .Where(s => s.Task!.UserId == CurrentUserId && s.StartedAt >= since)
            .OrderByDescending(s => s.StartedAt)
            .Take(100)
            .Select(s => new TimerSessionResponse(
                s.Id, s.TaskId, s.Task!.Title,
                s.Type.HasValue ? s.Type.Value.ToString() : null,
                s.Status.ToString(),
                DateTime.SpecifyKind(s.StartedAt, DateTimeKind.Utc),
                s.EndedAt.HasValue ? DateTime.SpecifyKind(s.EndedAt.Value, DateTimeKind.Utc) : null,
                s.InterruptReason))
            .ToListAsync();

        return Ok(sessions);
    }

    [HttpPost("start")]
    public async Task<IActionResult> StartSession([FromBody] TimerSessionStartDto dto)
    {
        var task = await FindOwnTaskAsync(dto.TaskId);
        if (task == null) return NotFound("Task not found");
        if (task.Status == TaskStatus.Completed) return BadRequest("Task already completed");

        // A user runs one timer at a time. Sessions left open (tab closed, browser crashed)
        // would otherwise block new ones forever, so close them as interrupted.
        var now = DateTime.UtcNow;
        var openSessions = await _context.Pomodoros.IgnoreQueryFilters()
            .Where(s => s.EndedAt == null && s.Task!.UserId == CurrentUserId)
            .ToListAsync();
        foreach (var open in openSessions)
        {
            open.EndedAt = now;
            open.Status = PomodoroSessionStatus.Interrupted;
            open.InterruptReason ??= "superseded";
        }

        var session = new PomodoroSession
        {
            Id = Guid.NewGuid(),
            TaskId = dto.TaskId,
            Type = dto.PomodoroType,
            Status = PomodoroSessionStatus.Active,
            StartedAt = now
        };

        _context.Pomodoros.Add(session);
        await _context.SaveChangesAsync();

        return Ok(new { sessionId = session.Id });
    }

    [HttpPost("complete")]
    public async Task<IActionResult> CompleteSession([FromBody] TimerSessionFinishDto dto)
    {
        var session = await _context.Pomodoros.IgnoreQueryFilters() // task may be deleted mid-session
            .Include(s => s.Task)
            .FirstOrDefaultAsync(s => s.Id == dto.SessionId && s.Task!.UserId == CurrentUserId);

        if (session == null) return NotFound("Session not found");
        if (session.EndedAt != null) return BadRequest("Session already finished");

        session.EndedAt = DateTime.UtcNow;
        session.Status = PomodoroSessionStatus.Completed;

        if (session.Type == PomodoroType.Work && session.Task != null)
            session.Task.CompletedPomodoros++;

        await _context.SaveChangesAsync();
        return Ok();
    }

    [HttpPost("interrupt")]
    public async Task<IActionResult> InterruptSession([FromBody] TimerSessionInterruptDto dto)
    {
        var session = await _context.Pomodoros.IgnoreQueryFilters()
            .FirstOrDefaultAsync(s => s.Id == dto.SessionId && s.Task!.UserId == CurrentUserId);
        if (session == null) return NotFound("Session not found");
        if (session.EndedAt != null) return BadRequest("Session already finished");

        session.EndedAt = DateTime.UtcNow;
        session.Status = PomodoroSessionStatus.Interrupted;
        session.InterruptReason = dto.Reason;

        await _context.SaveChangesAsync();
        return Ok();
    }

    [HttpPost("log-iteration")]
    public async Task<IActionResult> LogIteration([FromBody] TimerLogDto dto)
    {
        var task = await FindOwnTaskAsync(dto.TaskId);
        if (task == null) return NotFound("Task not found");

        if (task.Status == TaskStatus.Completed)
        {
            return Ok(new
            {
                completed = true,
                completedPomodoros = task.CompletedPomodoros,
                estimatedPomodoros = task.EstimatedPomodoros
            });
        }

        if (dto.TimerType == "pomodoro-timer")
            task.CompletedPomodoros++;

        var completed = false;
        if (task.CompletedPomodoros >= task.EstimatedPomodoros)
        {
            task.Status = TaskStatus.Completed;
            completed = true;
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            completed,
            status = task.Status.ToString(),
            completedPomodoros = task.CompletedPomodoros,
            estimatedPomodoros = task.EstimatedPomodoros
        });
    }
}