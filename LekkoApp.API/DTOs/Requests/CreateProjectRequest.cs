using System.ComponentModel.DataAnnotations;
using LekkoApp.Models.Enums;

namespace LekkoApp.API.DTOs.Requests;

// Limits match the Project entity (Name 50, Description 300) so bad input is a 400, not a DB error.
public record CreateProjectRequest(
    [Required, MaxLength(50)] string Name,
    DateTime StartDate,
    DateTime EndDate,
    ProjectStatus Status,
    List<Guid>? SelectedTaskIds,
    [MaxLength(300)] string? Description
);
