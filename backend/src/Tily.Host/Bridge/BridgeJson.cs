using System.Text.Json;
using System.Text.Json.Serialization.Metadata;
using Tily.Core.Session;

namespace Tily.Host.Bridge;

public static class BridgeJson
{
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
            BrowserJsonContext.Default)
    };

    public static readonly SettingsJsonContext Settings = new(PayloadOptions());

    public static readonly GitJsonContext Git = new(PayloadOptions());

    internal static readonly BrowserJsonContext Browser = new(PayloadOptions());

    public static string Serialize(IBridgeMessage message) => JsonSerializer.Serialize(message, Options.GetTypeInfo(message.GetType()));

    private static JsonSerializerOptions PayloadOptions() => new(SessionRepository.JsonOptions) { WriteIndented = false };
}
