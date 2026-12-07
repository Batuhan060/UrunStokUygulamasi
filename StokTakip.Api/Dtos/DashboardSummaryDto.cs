namespace StokTakip.Api.Dtos;

public sealed record DashboardSummaryDto(
    int ProductCount,
    long TotalQuantity,
    int CriticalProductCount,
    decimal TotalStockValue);
