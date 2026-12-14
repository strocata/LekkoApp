using LekkoApp.API.DTOs.Requests;
using LekkoApp.API.DTOs.Responses;
using LekkoApp.Data;
using LekkoApp.Models;
using LekkoApp.Repositories;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskStatus = LekkoApp.Models.Enums.TaskStatus;

namespace LekkoApp.API.Controllers;

public class ProjectsController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IProjectRepository _projectRepository;

    public ProjectsController(
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        IProjectRepository projectRepository)
    {
        _context = context;
        _userManager = userManager;
        _projectRepository = projectRepository;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProjectResponse>>> Get()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var projects = (await _projectRepository.GetProjectsByUserAsync(user))
            .OrderByDescending(p => p.CreatedAt)
            .ToList();
        var stats = await LoadStatsAsync(user.Id);

        return Ok(projects.Select(p => MapToResponse(p, stats.GetValueOrDefault(p.Id, ProjectStats.Empty))));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProjectResponse>> GetById(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var project = await _projectRepository.GetProjectByIdForUserAsync(id, user.Id);
        if (project == null) return NotFound();

        var stats = await LoadStatsAsync(user.Id, id);
        return Ok(MapToResponse(project, stats.GetValueOrDefault(id, ProjectStats.Empty)));
    }

    [HttpGet("{id:guid}/tasks")]
    public async Task<ActionResult<IEnumerable<TaskSummaryResponse>>> GetTasks(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var project = await _projectRepository.GetProjectByIdForUserAsync(id, user.Id);
        if (project == null) return NotFound();

        var tasks = await _projectRepository.GetProjectTasksByIdAsync(id);
        return Ok(tasks
            .Where(t => t != null)
            .Select(t => new TaskSummaryResponse(
                t!.Id, t.Title, t.Description,
                t.Status.ToString(), t.Priority.ToString(),
                t.DueDate, t.ProjectId)));
    }

    [HttpPost]
    public async Task<ActionResult<ProjectResponse>> Create([FromBody] CreateProjectRequest request)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        if (request.EndDate < request.StartDate)
            return BadRequest(new { error = "End date cannot be before start date" });

        var project = new Project
        {
            Name = request.Name,
            Description = request.Description,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Status = request.Status,
            User = null
        };

        await _projectRepository.CreateAsync(project, user);

        if (request.SelectedTaskIds is { Count: > 0 })
        {
            var tasksToUpdate = await _context.PomodoroTasks
                .Where(t => t.UserId == user.Id && request.SelectedTaskIds.Contains(t.Id))
                .ToListAsync();

            foreach (var task in tasksToUpdate)
                task.ProjectId = project.Id;

            await _context.SaveChangesAsync();
        }

        var stats = await LoadStatsAsync(user.Id, project.Id);
        return CreatedAtAction(nameof(GetById), new { id = project.Id },
            MapToResponse(project, stats.GetValueOrDefault(project.Id, ProjectStats.Empty)));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProjectResponse>> Update(Guid id, [FromBody] UpdateProjectRequest request)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        if (request.EndDate < request.StartDate)
            return BadRequest(new { error = "End date cannot be before start date" });

        // Tracked entity: changes below are saved by SaveChangesAsync.
        var project = await _projectRepository.GetProjectByIdForUserAsync(id, user.Id);
        if (project == null) return NotFound();

        project.Name = request.Name;
        project.Description = request.Description;
        project.StartDate = request.StartDate;
        project.EndDate = request.EndDate;
        project.Status = request.Status;
        await _context.SaveChangesAsync();

        var stats = await LoadStatsAsync(user.Id, id);
        return Ok(MapToResponse(project, stats.GetValueOrDefault(id, ProjectStats.Empty)));
    }

    /// <summary>Deletes the project. Its tasks are kept and simply no longer belong to a project.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var project = await _projectRepository.GetProjectByIdForUserAsync(id, user.Id);
        if (project == null) return NotFound();

        // The task -> project foreign key has no ON DELETE rule, so detach the tasks first.
        // IgnoreQueryFilters: soft-deleted tasks still point at the project and must be detached too.
        var tasks = await _context.PomodoroTasks
            .IgnoreQueryFilters()
            .Where(t => t.ProjectId == id)
            .ToListAsync();
        foreach (var task in tasks)
            task.ProjectId = null;

        _context.Projects.Remove(project);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // One grouped query for the progress of all (or one) of the user's projects.
    private async Task<Dictionary<Guid, ProjectStats>> LoadStatsAsync(string userId, Guid? projectId = null)
    {
        var tasks = _context.PomodoroTasks
            .AsNoTracking()
            .Where(t => t.UserId == userId && !t.IsDeleted && t.ProjectId != null);
        if (projectId.HasValue)
            tasks = tasks.Where(t => t.ProjectId == projectId);

        return await tasks
            .GroupBy(t => t.ProjectId!.Value)
            .Select(g => new
            {
                ProjectId = g.Key,
                Stats = new ProjectStats(
                    g.Count(),
                    g.Count(t => t.Status == TaskStatus.Completed),
                    g.Sum(t => t.EstimatedPomodoros),
                    g.Sum(t => t.CompletedPomodoros))
            })
            .ToDictionaryAsync(x => x.ProjectId, x => x.Stats);
    }

    private static ProjectResponse MapToResponse(Project p, ProjectStats stats) => new(
        p.Id, p.Name, p.Description, p.StartDate, p.EndDate,
        p.IsActive, p.Status, p.CreatedAt, stats
    );
}
