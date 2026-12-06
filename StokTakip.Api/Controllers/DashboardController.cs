using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Data;
using StokTakip.Api.Dtos;

namespace StokTakip.Api.Controllers;

// Adres: GET /api/dashboard/summary
[ApiController]
[Route("api/dashboard")]
public sealed class DashboardController : ControllerBase
{
    private readonly InventoryDbContext _db;

    public DashboardController(InventoryDbContext db)
    {
        _db = db;
    }

    // FR-024: Ürün çeşidi, toplam stok adedi, kritik ürün sayısı
    // FR-025: Toplam stok değeri (adet x birim fiyat)
    // Yalnızca aktif ürünler hesaba katılır.
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(CancellationToken cancellationToken)
    {
        var activeProducts = _db.Products
            .AsNoTracking()
            .Where(product => product.IsActive);

        var productCount = await activeProducts
            .CountAsync(cancellationToken);

        // long: çok sayıda ürünün toplamı int sınırını aşmasın diye
        var totalQuantity = await activeProducts
            .SumAsync(product => (long)product.Quantity, cancellationToken);

        // FR-020 ile aynı kural: stok, kritik seviyeye eşit veya altındaysa kritik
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
