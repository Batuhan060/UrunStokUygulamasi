using System.ComponentModel.DataAnnotations;

namespace StokTakip.Api.Dtos;

public sealed class CategoryCreateRequest
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;
}