namespace LekkoApp.API.DTOs.Responses;

public record TimerSessionResponse(
    Guid Id,
    Guid TaskId,
    string TaskTitle,
    string? Type,
    string Status,
    DateTime StartedAt,
    DateTime? EndedAt,
    string? InterruptReason
);
