namespace StokTakip.Api.Dtos;

// FR-024 ve FR-025: Özet ekranında gösterilen toplamlar
public sealed record DashboardSummaryDto(
    int ProductCount,
    long TotalQuantity,
    int CriticalProductCount,
    decimal TotalStockValue);
