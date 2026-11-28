using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;
using StokTakip.Api.Data;

var builder = WebApplication.CreateBuilder(args);

var dbPassword = builder.Configuration["Database:Password"]
    ?? throw new InvalidOperationException("Database:Password ayarı bulunamadı.");

var connectionString = new MySqlConnectionStringBuilder
{
    Server = "127.0.0.1",
    Port = 3306,
    Database = "stok_takip",
    UserID = "stok_dev",
    Password = dbPassword
}.ConnectionString;

builder.Services.AddControllers();
builder.Services.AddDbContext<InventoryDbContext>(
    options => options.UseMySQL(connectionString));

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
