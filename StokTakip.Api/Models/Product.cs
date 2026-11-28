namespace StokTakip.Api.Models;

public class Product
{
    public int Id { get; set; }

    public string ProductCode { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public int CategoryId { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public int CriticalStockLevel { get; set; }

    public bool IsActive { get; set; } = true;

    public Category? Category { get; set; }

    public ICollection<StockMovement> StockMovements { get; set; }
        = new List<StockMovement>();
}