using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Tily.Core.Forge;

internal static class ForgeJson
{
    public static IReadOnlyList<MergeRequestModel> ParseArray(string json, string host, Func<JsonElement, MergeRequestModel> read)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            if (document.RootElement.ValueKind != JsonValueKind.Array)
            {
                throw new ForgeException(ForgeErrors.Unreadable(host));
            }

            return document.RootElement.EnumerateArray().Select(read).OrderByDescending(item => item.UpdatedAt).ToList();
        }
        catch (JsonException)
        {
            throw new ForgeException(ForgeErrors.Unreadable(host));
        }
        catch (InvalidOperationException)
        {
            throw new ForgeException(ForgeErrors.Unreadable(host));
        }
    }

    public const int PageSize = 100;
    public const int MaxPages = 5;

    private static readonly JsonSerializerOptions BodyOptions = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    public static string Serialize(JsonObject body) => body.ToJsonString(BodyOptions);

    public static JsonArray Strings(IEnumerable<string> values) => new([.. values.Select(value => JsonValue.Create(value))]);

    public static JsonArray Numbers(IEnumerable<int> values) => new([.. values.Select(value => JsonValue.Create(value))]);

    public static string PageQuery(int page) => $"per_page={PageSize}&page={page.ToString(CultureInfo.InvariantCulture)}";

    public static IReadOnlyList<T> ReadPages<T>(ForgeRemoteModel remote, Func<int, ForgeOutputModel> fetch, Func<JsonElement, T?> read)
        where T : class
    {
        var items = new List<T>();
        for (var page = 1; page <= MaxPages; page++)
        {
            var output = fetch(page);
            if (!output.Succeeded)
            {
                throw new ForgeException(ForgeErrors.Describe(remote, output));
            }

            var count = ReadObject(output.Output, remote.Host, root =>
            {
                if (root.ValueKind != JsonValueKind.Array)
                {
                    throw new ForgeException(ForgeErrors.Unreadable(remote.Host));
                }

                items.AddRange(root.EnumerateArray().Select(read).OfType<T>());
                return root.GetArrayLength();
            });
            if (count < PageSize)
            {
                break;
            }
        }

        return items;
    }

    public static T ReadObject<T>(string json, string host, Func<JsonElement, T> read)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            return read(document.RootElement);
        }
        catch (JsonException)
        {
            throw new ForgeException(ForgeErrors.Unreadable(host));
        }
        catch (InvalidOperationException)
        {
            throw new ForgeException(ForgeErrors.Unreadable(host));
        }
    }

    public static string Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() ?? string.Empty : string.Empty;

    public static bool Flag(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.True;

    public static int Number(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var number) ? number : 0;

    public static DateTimeOffset Date(JsonElement element, string name) =>
        DateTimeOffset.TryParse(Text(element, name), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var date) ? date : DateTimeOffset.MinValue;

    public static IEnumerable<JsonElement> Items(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Array ? value.EnumerateArray() : [];

    public static ForgeUserModel User(JsonElement element, string loginProperty)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return new ForgeUserModel(string.Empty, string.Empty);
        }

        var login = Text(element, loginProperty);
        var name = Text(element, "name");
        return new ForgeUserModel(login, name.Length == 0 ? login : name);
    }
}
