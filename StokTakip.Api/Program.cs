using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;
using StokTakip.Api.Data;
using System.Text.Json.Serialization;
var builder = WebApplication.CreateBuilder(args);

var dbPassword = builder.Configuration["Database:Password"]
    ?? throw new InvalidOperationException("Database:Password ayarı bulunamadı.");

var connectionString = new MySqlConnectionStringBuilder
{
    Server = builder.Configuration["Database:Server"] ?? "127.0.0.1",
    Port = builder.Configuration.GetValue<uint>("Database:Port", 3306),
    Database = builder.Configuration["Database:Name"] ?? "stok_takip",
    UserID = builder.Configuration["Database:User"] ?? "stok_dev",
    Password = dbPassword
}.ConnectionString;

var izinliAdresler = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new string[0];

builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<InventoryDbContext>(
    options => options.UseMySQL(connectionString));
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(izinliAdresler)
              .AllowAnyHeader()
              .AllowAnyMethod());
});                                                                   

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.MapOpenApi();
}


app.UseHttpsRedirection();

app.UseCors("Frontend");

app.UseAuthorization();

app.MapControllers();

app.Run();
