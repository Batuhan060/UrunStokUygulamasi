using System.ComponentModel.DataAnnotations;

namespace StokTakip.Api.Dtos;

public sealed class ProductUpsertRequest
{
    [Required]
    [StringLength(50)]
    public string ProductCode { get; set; } = string.Empty;

    [Required]
    [StringLength(150)]
    public string Name { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Range(0, int.MaxValue)]
    public int Quantity { get; set; }

   [Range(typeof(decimal), "0", "9999999999999999")]
public decimal UnitPrice { get; set; }

    [Range(0, int.MaxValue)]
    public int CriticalStockLevel { get; set; }
}