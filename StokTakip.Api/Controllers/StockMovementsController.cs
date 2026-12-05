using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Data;
using StokTakip.Api.Dtos;
using StokTakip.Api.Models;

namespace StokTakip.Api.Controllers;

// Adresler: /api/products/5/movements
[ApiController]
[Route("api/products/{productId:int}/movements")]
public sealed class StockMovementsController : ControllerBase
{
    private readonly InventoryDbContext _db;

    public StockMovementsController(InventoryDbContext db)
    {
        _db = db;
    }

    // FR-022: Ürünün hareket geçmişi (en yeni en üstte).
    // Pasif ürünlerin geçmişi de görüntülenebilir (FR-029).
    [HttpGet]
    public async Task<IActionResult> GetAll(
        int productId,
        CancellationToken cancellationToken)
    {
        var productExists = await _db.Products
            .AnyAsync(product => product.Id == productId, cancellationToken);

        if (!productExists)
        {
            return NotFound();
        }

        var movements = await _db.StockMovements
            .AsNoTracking()
            .Where(movement => movement.ProductId == productId)
            .OrderByDescending(movement => movement.MovementDateUtc)
            .ThenByDescending(movement => movement.Id)
            .Select(movement => new StockMovementResponseDto(
                movement.Id,
                movement.ProductId,
                movement.Type,
                movement.Quantity,
                movement.MovementDateUtc,
                movement.Note))
            .ToListAsync(cancellationToken);

        return Ok(movements);
    }

    // FR-021, FR-023, FR-028: Stok girişi veya çıkışı
    [HttpPost]
    public async Task<IActionResult> Create(
        int productId,
        StockMovementRequest request,
        CancellationToken cancellationToken)
    {
        // FR-028: Stok güncellemesi ve hareket kaydı tek transaction içinde
        await using var transaction =
            await _db.Database.BeginTransactionAsync(cancellationToken);

        var product = await _db.Products
            .FirstOrDefaultAsync(
                item => item.Id == productId && item.IsActive,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        // FR-023: Mevcut stoktan fazla çıkış yapılamaz
        if (request.Type == StockMovementType.Outbound &&
            request.Quantity > product.Quantity)
        {
            return BadRequest(new
            {
                message = $"Yetersiz stok. Mevcut stok: {product.Quantity}."
            });
        }

        if (request.Type == StockMovementType.Inbound)
        {
            product.Quantity += request.Quantity;
        }
        else
        {
            product.Quantity -= request.Quantity;
        }

        var movement = new StockMovement
        {
            ProductId = product.Id,
            Type = request.Type,
            Quantity = request.Quantity,
            Note = string.IsNullOrWhiteSpace(request.Note)
                ? null
                : request.Note.Trim()
        };

        _db.StockMovements.Add(movement);

        await _db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var response = new StockMovementResponseDto(
            movement.Id,
            movement.ProductId,
            movement.Type,
            movement.Quantity,
            movement.MovementDateUtc,
            movement.Note);

        return Created(
            $"/api/products/{productId}/movements",
            new { movement = response, newQuantity = product.Quantity });
    }
}