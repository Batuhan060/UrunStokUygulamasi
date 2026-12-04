namespace StokTakip.Api.Dtos;

public sealed record ProductResponseDto(
    int Id,
    string ProductCode,
    string Name,
    int CategoryId,
    string CategoryName,
    int Quantity,
    decimal UnitPrice,
    int CriticalStockLevel,
    bool IsActive);