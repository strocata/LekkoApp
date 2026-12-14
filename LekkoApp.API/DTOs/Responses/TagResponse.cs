namespace LekkoApp.API.DTOs.Responses;

/// <summary>A tag with the number of (non-deleted) tasks that use it.</summary>
public record TagResponse(Guid Id, string Name, string Color, int TaskCount);

/// <summary>A tag as shown on a task.</summary>
public record TaskTagResponse(Guid Id, string Name, string Color);
