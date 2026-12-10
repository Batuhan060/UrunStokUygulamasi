using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Data;
using StokTakip.Api.Dtos;

namespace StokTakip.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
public sealed class DashboardController : ControllerBase
{
    private readonly InventoryDbContext _db;

    public DashboardController(InventoryDbContext db)
    {
        _db = db;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(CancellationToken cancellationToken)
    {
        var products = await _db.Products
            .AsNoTracking()
            .Where(product => product.IsActive)
            .Select(product => new { product.Quantity, product.UnitPrice, product.CriticalStockLevel })
            .ToListAsync(cancellationToken);

        var summary = new DashboardSummaryDto(
            products.Count,
            products.Sum(product => (long)product.Quantity),
            products.Count(product => product.Quantity <= product.CriticalStockLevel),
            products.Sum(product => product.Quantity * product.UnitPrice));

        return Ok(summary);
    }
}
