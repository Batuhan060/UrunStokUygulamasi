namespace StokTakip.Api.Models;

public class StockMovement
{
    public int Id { get; set; }

    public int ProductId { get; set; }

    public StockMovementType Type { get; set; }

    public int Quantity { get; set; }

    public DateTime MovementDateUtc { get; set; } = DateTime.UtcNow;

    public string? Note { get; set; }

    public Product? Product { get; set; }
}