using System.ComponentModel.DataAnnotations;
using LekkoApp.Models.Enums;

namespace LekkoApp.API.DTOs.Requests;

public record UpdateProjectRequest(
    [Required, MaxLength(50)] string Name,
    [MaxLength(300)] string? Description,
    DateTime StartDate,
    DateTime EndDate,
    ProjectStatus Status
);
