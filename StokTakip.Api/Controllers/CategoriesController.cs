using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StokTakip.Api.Data;
using StokTakip.Api.Dtos;
using StokTakip.Api.Models;

namespace StokTakip.Api.Controllers;

[ApiController]
[Route("api/categories")]
public sealed class CategoriesController : ControllerBase
{
    private readonly InventoryDbContext _db;

    public CategoriesController(InventoryDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
    {
        var categories = await _db.Categories
            .AsNoTracking()
            .Where(category => category.IsActive)
            .OrderBy(category => category.Name)
            .Select(category => new CategoryResponseDto(
                category.Id,
                category.Name))
            .ToListAsync(cancellationToken);

        return Ok(categories);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int id,
        CancellationToken cancellationToken)
    {
        var category = await _db.Categories
            .AsNoTracking()
            .Where(category => category.Id == id && category.IsActive)
            .Select(category => new CategoryResponseDto(
                category.Id,
                category.Name))
            .FirstOrDefaultAsync(cancellationToken);

        if (category is null)
        {
            return NotFound();
        }

        return Ok(category);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        CategoryCreateRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();

        var alreadyExists = await _db.Categories
            .AnyAsync(category => category.Name == name, cancellationToken);

        if (alreadyExists)
        {
            return Conflict(new { message = "Bu kategori zaten kayıtlı." });
        }

        var category = new Category { Name = name };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync(cancellationToken);

        var response = new CategoryResponseDto(category.Id, category.Name);

        return CreatedAtAction(
            nameof(GetById),
            new { id = category.Id },
            response);
    }
}