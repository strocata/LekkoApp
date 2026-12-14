using LekkoApp.Models.Enums;

namespace LekkoApp.API.DTOs.Responses;

public record ProjectResponse(
    Guid Id,
    string Name,
    string? Description,
    DateTime StartDate,
    DateTime EndDate,
    bool IsActive,
    ProjectStatus Status,
    DateTime CreatedAt,
    ProjectStats Stats
);

/// <summary>Progress of a project, from its (non-deleted) tasks.</summary>
public record ProjectStats(
    int TaskCount,
    int CompletedTaskCount,
    int EstimatedPomodoros,
    int CompletedPomodoros
)
{
    public static readonly ProjectStats Empty = new(0, 0, 0, 0);
}
