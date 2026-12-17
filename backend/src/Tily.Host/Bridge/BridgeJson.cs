using System.Text.Json;
using System.Text.Json.Serialization.Metadata;
using Tily.Core.Session;

namespace Tily.Host.Bridge;

public static class BridgeJson
{
    private const string TypePropertyName = "type";

    public static readonly JsonSerializerOptions Options = new(SessionRepository.JsonOptions)
    {
        WriteIndented = false,
        TypeInfoResolver = JsonTypeInfoResolver.Combine(
            BridgeJsonContext.Default,
            TerminalJsonContext.Default,
            FileJsonContext.Default,
            ProjectSearchJsonContext.Default,
            SettingsJsonContext.Default,
            AgentJsonContext.Default,
            UpdateJsonContext.Default,
            GitJsonContext.Default,
            ForgeJsonContext.Default,
            WorktreeJsonContext.Default,
            CloneJsonContext.Default,
            BrowserJsonContext.Default).WithAddedModifier(WriteTypeFirst)
    };

    public static readonly SettingsJsonContext Settings = new(PayloadOptions());

    public static readonly GitJsonContext Git = new(PayloadOptions());

    internal static readonly BrowserJsonContext Browser = new(PayloadOptions());

    public static string Serialize(IBridgeMessage message) => JsonSerializer.Serialize(message, Options.GetTypeInfo(message.GetType()));

    private static void WriteTypeFirst(JsonTypeInfo typeInfo)
    {
        if (!typeof(IBridgeMessage).IsAssignableFrom(typeInfo.Type))
        {
            return;
        }

        foreach (var property in typeInfo.Properties)
        {
            if (property.Name == TypePropertyName)
            {
                property.Order = int.MinValue;
            }
        }
    }

    private static JsonSerializerOptions PayloadOptions() => new(SessionRepository.JsonOptions) { WriteIndented = false };
}
