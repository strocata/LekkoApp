using LekkoApp.API.DTOs.Requests;
using LekkoApp.API.DTOs.Responses;
using LekkoApp.Data;
using LekkoApp.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LekkoApp.API.Controllers;

public class TagsController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public TagsController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TagResponse>>> Get()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        // TaskCount goes through the task navigation, so the soft-delete filter applies:
        // deleted tasks are not counted.
        var tags = await _context.Tags
            .Where(t => t.UserId == user.Id)
            .OrderBy(t => t.Name)
            .Select(t => new TagResponse(t.Id, t.Name, t.Color, t.PomodoroTasks!.Count()))
            .ToListAsync();

        return Ok(tags);
    }

    [HttpPost]
    public async Task<ActionResult<TagResponse>> Create([FromBody] CreateTagRequest request)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var name = request.Name.Trim();
        if (await NameTakenAsync(user.Id, name, exceptId: null))
            return Conflict(new { error = $"You already have a tag called \"{name}\"" });

        var tag = new Tag
        {
            Id = Guid.NewGuid(),
            Name = name,
            Color = request.Color,
            UserId = user.Id
        };

        _context.Tags.Add(tag);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new TagResponse(tag.Id, tag.Name, tag.Color, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TagResponse>> Update(Guid id, [FromBody] UpdateTagRequest request)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Id == id && t.UserId == user.Id);
        if (tag == null) return NotFound();

        var name = request.Name.Trim();
        if (await NameTakenAsync(user.Id, name, exceptId: id))
            return Conflict(new { error = $"You already have a tag called \"{name}\"" });

        tag.Name = name;
        tag.Color = request.Color;
        await _context.SaveChangesAsync();

        var count = await _context.Tags.Where(t => t.Id == id).Select(t => t.PomodoroTasks!.Count()).SingleAsync();
        return Ok(new TagResponse(tag.Id, tag.Name, tag.Color, count));
    }

    /// <summary>Deletes the tag; it is removed from its tasks (the tasks themselves stay).</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();

        var tag = await _context.Tags
            .FirstOrDefaultAsync(t => t.Id == id && t.UserId == user.Id);

        if (tag == null) return NotFound();

        // Task-tag links are removed by the database (ON DELETE CASCADE on the join table).
        _context.Tags.Remove(tag);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // Names are unique per user, ignoring case ("Bug" and "bug" are the same tag).
    private Task<bool> NameTakenAsync(string userId, string name, Guid? exceptId)
    {
        var lower = name.ToLower();
        return _context.Tags.AnyAsync(t => t.UserId == userId && t.Name.ToLower() == lower && t.Id != exceptId);
    }
}
