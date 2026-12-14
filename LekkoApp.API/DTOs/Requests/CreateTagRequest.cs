using System.ComponentModel.DataAnnotations;

namespace LekkoApp.API.DTOs.Requests;

public record CreateTagRequest(
    [Required, MaxLength(50)] string Name,
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Color must look like #4f74b3")] string Color = "#206bc4"
);

public record UpdateTagRequest(
    [Required, MaxLength(50)] string Name,
    [Required, RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "Color must look like #4f74b3")] string Color
);
