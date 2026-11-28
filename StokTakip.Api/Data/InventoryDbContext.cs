using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Models;

namespace StokTakip.Api.Data;

public class InventoryDbContext : DbContext
{
    public InventoryDbContext(
    DbContextOptions<InventoryDbContext> options) : base(options)
{
}

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Product> Products => Set<Product>();

    public DbSet<StockMovement> StockMovements => Set<StockMovement>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Category>(entity =>
        {
            entity.ToTable("categories");

            entity.HasKey(category => category.Id);

            entity.Property(category => category.Name)
                .HasMaxLength(100)
                .IsRequired();

            entity.HasIndex(category => category.Name)
                .IsUnique();

            entity.Property(category => category.IsActive)
                .HasDefaultValue(true);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("products", table =>
            {
                table.HasCheckConstraint(
                    "CK_products_quantity_nonnegative",
                    "Quantity >= 0");

                table.HasCheckConstraint(
                    "CK_products_price_nonnegative",
                    "UnitPrice >= 0");

                table.HasCheckConstraint(
                    "CK_products_critical_level_nonnegative",
                    "CriticalStockLevel >= 0");
            });

            entity.HasKey(product => product.Id);

            entity.Property(product => product.ProductCode)
                .HasMaxLength(50)
                .IsRequired();

            entity.HasIndex(product => product.ProductCode)
                .IsUnique();

            entity.Property(product => product.Name)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(product => product.UnitPrice)
                .HasPrecision(18, 2);

            entity.Property(product => product.IsActive)
                .HasDefaultValue(true);

            entity.HasOne(product => product.Category)
                .WithMany(category => category.Products)
                .HasForeignKey(product => product.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StockMovement>(entity =>
        {
            entity.ToTable("stock_movements", table =>
            {
                table.HasCheckConstraint(
                    "CK_stock_movements_quantity_positive",
                    "Quantity > 0");
            });

            entity.HasKey(movement => movement.Id);

            entity.Property(movement => movement.Type)
                .HasConversion<string>()
                .HasMaxLength(10)
                .IsRequired();

            entity.Property(movement => movement.Note)
                .HasMaxLength(500);

            entity.HasOne(movement => movement.Product)
                .WithMany(product => product.StockMovements)
                .HasForeignKey(movement => movement.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(movement =>
                new { movement.ProductId, movement.MovementDateUtc });
        });
    }
}