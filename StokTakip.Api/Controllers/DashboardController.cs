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
        var activeProducts = _db.Products
            .AsNoTracking()
            .Where(product => product.IsActive);

        var productCount = await activeProducts
            .CountAsync(cancellationToken);

        var totalQuantity = await activeProducts
            .SumAsync(product => (long)product.Quantity, cancellationToken);

        var criticalProductCount = await activeProducts
            .CountAsync(
                product => product.Quantity <= product.CriticalStockLevel,
                cancellationToken);

        var totalStockValue = await activeProducts
            .SumAsync(
                product => product.Quantity * product.UnitPrice,
                cancellationToken);

        return Ok(new DashboardSummaryDto(
            productCount,
            totalQuantity,
            criticalProductCount,
            totalStockValue));
    }
}
