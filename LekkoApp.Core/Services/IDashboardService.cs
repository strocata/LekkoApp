using LekkoApp.Core.Services.Models;

namespace LekkoApp.Core.Services;

public interface IDashboardService
{
    /// <param name="utcOffset">The user's offset from UTC (e.g. +02:00), so "today" is their today.</param>
    Task<DashboardData> GetForUserAsync(string userId, TimeSpan utcOffset, CancellationToken ct = default);
}
