using LekkoApp.API.DTOs.Responses;
using LekkoApp.Core.Services;
using LekkoApp.Core.Services.Models;
using LekkoApp.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LekkoApp.API.Controllers;

public class DashboardController : BaseApiController
{
    private readonly IDashboardService _dashboardService;
    private readonly UserManager<ApplicationUser> _userManager;

    public DashboardController(IDashboardService dashboardService,
        UserManager<ApplicationUser> userManager)
    {
        _dashboardService = dashboardService;
        _userManager = userManager;
    }

    /// <param name="utcOffsetMinutes">The client's offset from UTC, e.g. 120 for UTC+2.
    /// Used so "today" and the daily chart follow the user's calendar.</param>
    [HttpGet]
    public async Task<ActionResult<DashboardData>> Get([FromQuery] int utcOffsetMinutes, CancellationToken ct)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        // Real offsets range from UTC-12 to UTC+14.
        var offset = TimeSpan.FromMinutes(Math.Clamp(utcOffsetMinutes, -12 * 60, 14 * 60));

        var data = await _dashboardService.GetForUserAsync(user.Id, offset, ct);
        return Ok(data);
    }
}