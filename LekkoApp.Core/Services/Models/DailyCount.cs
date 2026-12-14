namespace LekkoApp.Core.Services.Models;

/// <summary>Completed focus sessions on one day, in the user's local calendar.</summary>
public record DailyCount(DateOnly Date, int Count);
