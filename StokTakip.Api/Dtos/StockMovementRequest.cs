using System.ComponentModel.DataAnnotations;
using StokTakip.Api.Models;

namespace StokTakip.Api.Dtos;

public sealed class StockMovementRequest
{
    // "Inbound" (giriş) veya "Outbound" (çıkış) olmalı
    [EnumDataType(typeof(StockMovementType))]
    public StockMovementType Type { get; set; }

    // Miktar her zaman pozitiftir; yönü Type belirler
    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }
}