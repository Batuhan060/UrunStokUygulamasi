using StokTakip.Api.Models;

namespace StokTakip.Api.Dtos;

public sealed record StockMovementResponseDto(
    int Id,
    int ProductId,
    StockMovementType Type,
    int Quantity,
    DateTime MovementDateUtc,
    string? Note);