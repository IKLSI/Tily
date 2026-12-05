using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace Tily.Core.Mcp;

[JsonSerializable(typeof(McpPipeRequestModel))]
[JsonSerializable(typeof(McpPipeResponseModel))]
[JsonSerializable(typeof(JsonElement))]
[JsonSerializable(typeof(JsonNode))]
internal sealed partial class McpJsonContext : JsonSerializerContext;

public sealed record McpPipeRequestModel(string Tool, string? Pane, JsonElement? Arguments)
{
    [JsonIgnore]
    public int? PeerProcessId { get; init; }
}

public sealed record McpPipeResponseModel(JsonElement? Result, string? Error)
{
    public static McpPipeResponseModel Failure(string message) => new(null, message);

    public static McpPipeResponseModel Success(JsonElement result) => new(result, null);
}

public static class McpPipe
{
    public const string NotInTily = "Les outils Tily ne fonctionnent que dans un terminal Tily : lancez Claude Code depuis un pane de Tily.";
    public const string NotRunning = "Tily ne répond pas : l’instance qui a ouvert ce terminal est fermée, ou le serveur MCP est désactivé dans Paramètres (section « Serveur MCP »).";
    public const string Unreadable = "Requête MCP illisible.";
    public const string NoAnswer = "Tily a fermé la connexion sans répondre.";
    public const string UnreadableAnswer = "Réponse de Tily illisible.";

    public static readonly Encoding Utf8 = new UTF8Encoding(false);

    private static readonly McpJsonContext Context = new(new JsonSerializerOptions
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    });

    public static JsonSerializerOptions JsonOptions => Context.Options;

    public static byte[] Line(McpPipeRequestModel value) => Utf8.GetBytes(JsonSerializer.Serialize(value, Context.McpPipeRequestModel) + "\n");

    public static byte[] Line(McpPipeResponseModel value) => Utf8.GetBytes(JsonSerializer.Serialize(value, Context.McpPipeResponseModel) + "\n");

    public static string Text(JsonElement value) => JsonSerializer.Serialize(value, Context.JsonElement);

    public static JsonElement ToElement(JsonNode? value) => JsonSerializer.SerializeToElement(value, Context.JsonNode);

    public static McpPipeRequestModel? ParseRequest(string? line) => Parse(line, Context.McpPipeRequestModel);

    public static McpPipeResponseModel? ParseResponse(string? line) => Parse(line, Context.McpPipeResponseModel);

    private static T? Parse<T>(string? line, JsonTypeInfo<T> typeInfo) where T : class
    {
        if (string.IsNullOrWhiteSpace(line))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize(line, typeInfo);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
