using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Data;
using StokTakip.Api.Dtos;
using StokTakip.Api.Models;

namespace StokTakip.Api.Controllers;

[ApiController]
[Route("api/products")]
public sealed class ProductsController : ControllerBase
{
    private readonly InventoryDbContext _db;

    public ProductsController(InventoryDbContext db)
    {
        _db = db;
    }

    // FR-017 ve FR-018: İsteğe bağlı arama ve kategori filtresi
    // Örnek: GET /api/products?search=kahve&categoryId=1
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        CancellationToken cancellationToken)
    {
        var query = _db.Products
            .AsNoTracking()
            .Where(product => product.IsActive);

        // FR-017: Ürün adına veya koduna göre arama
        if (!string.IsNullOrWhiteSpace(search))
        {
            var aranan = search.Trim();
            query = query.Where(product =>
                product.Name.Contains(aranan) ||
                product.ProductCode.Contains(aranan));
        }

        // FR-018: Kategoriye göre filtreleme
        if (categoryId.HasValue)
        {
            query = query.Where(product => product.CategoryId == categoryId.Value);
        }

        var products = await query
            .OrderBy(product => product.Name)
            .Select(product => new ProductResponseDto(
                product.Id,
                product.ProductCode,
                product.Name,
                product.CategoryId,
                product.Category!.Name,
                product.Quantity,
                product.UnitPrice,
                product.CriticalStockLevel,
                product.IsActive))
            .ToListAsync(cancellationToken);

        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Where(product => product.Id == id && product.IsActive)
            .Select(product => new ProductResponseDto(
                product.Id,
                product.ProductCode,
                product.Name,
                product.CategoryId,
                product.Category!.Name,
                product.Quantity,
                product.UnitPrice,
                product.CriticalStockLevel,
                product.IsActive))
            .FirstOrDefaultAsync(cancellationToken);

        return product is null ? NotFound() : Ok(product);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        ProductUpsertRequest request,
        CancellationToken cancellationToken)
    {
        var productCode = request.ProductCode.Trim();

        if (await _db.Products.AnyAsync(
                product => product.ProductCode == productCode,
                cancellationToken))
        {
            return Conflict(new { message = "Bu ürün kodu zaten kayıtlı." });
        }

        var category = await _db.Categories
            .FirstOrDefaultAsync(
                item => item.Id == request.CategoryId && item.IsActive,
                cancellationToken);

        if (category is null)
        {
            return BadRequest(new { message = "Geçerli bir kategori seçmelisin." });
        }

        var product = new Product
        {
            ProductCode = productCode,
            Name = request.Name.Trim(),
            CategoryId = category.Id,
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            CriticalStockLevel = request.CriticalStockLevel,
            IsActive = true
        };
         if (product.Quantity > 0)
        {
            product.StockMovements.Add(new StockMovement
            {
                Type = StockMovementType.Inbound,
                Quantity = product.Quantity,
                Note = "Açılış stoku"
            });
        }

        _db.Products.Add(product);
        await _db.SaveChangesAsync(cancellationToken);

        var response = new ProductResponseDto(
            product.Id,
            product.ProductCode,
            product.Name,
            product.CategoryId,
            category.Name,
            product.Quantity,
            product.UnitPrice,
            product.CriticalStockLevel,
            product.IsActive);

        return CreatedAtAction(
            nameof(GetById),
            new { id = product.Id },
            response);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        ProductUpsertRequest request,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .FirstOrDefaultAsync(
                item => item.Id == id && item.IsActive,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        var productCode = request.ProductCode.Trim();

        if (await _db.Products.AnyAsync(
                item => item.Id != id && item.ProductCode == productCode,
                cancellationToken))
        {
            return Conflict(new { message = "Bu ürün kodu başka bir üründe kullanılıyor." });
        }

        var category = await _db.Categories
            .FirstOrDefaultAsync(
                item => item.Id == request.CategoryId && item.IsActive,
                cancellationToken);

        if (category is null)
        {
            return BadRequest(new { message = "Geçerli bir kategori seçmelisin." });
        }

        product.ProductCode = productCode;
        product.Name = request.Name.Trim();
        product.CategoryId = category.Id;
        
        product.UnitPrice = request.UnitPrice;
        product.CriticalStockLevel = request.CriticalStockLevel;

        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Deactivate(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .FirstOrDefaultAsync(
                item => item.Id == id && item.IsActive,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        product.IsActive = false;
        await _db.SaveChangesAsync(cancellationToken);

        return NoContent();
    }
}